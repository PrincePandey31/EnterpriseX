import assert from 'node:assert/strict';
import {randomUUID as uid,randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {config} from './apps/backend/src/config.js';
import {connect,transaction} from './apps/backend/src/modules/data/db.js';
import {approve} from './apps/backend/src/modules/data/approval.js';
import {execute,propose,decide} from './apps/backend/src/modules/workflow/service.js';
import {deliver} from './apps/backend/src/modules/workflow/worker-core.js';
import {answerWithFallback} from './apps/backend/src/modules/ops/ai-ops.js';
import {validateAnswer} from './apps/backend/src/modules/ai/core.js';
const target=assertTemporary(process.env.ERP_DRILL_DB||'');
const url=replaceDatabase(config.databaseUrl,target);
const env={...process.env,DATABASE_URL:url,NODE_ENV:'development',DEMO_PASSWORD:randomBytes(24).toString('hex'),AI_PROVIDER:'mock',HOSTED_RETRIEVAL:'false'};
for(const file of ['migrate','seed']){const r=spawnSync(process.execPath,[`apps/backend/db/${file}.js`],{env,stdio:'inherit',timeout:120000});if(r.status!==0)throw Error('Temporary database setup failed: '+file);}
const pool=connect(url), results=[];
const one=async(sql,args=[]) => (await pool.query(sql,args)).rows[0];
const actor=role=>one('SELECT m.* FROM memberships m JOIN users u ON u.id=m.user_id WHERE u.email=$1',[role+'@enterprisex.example']);
const record=async(name,fn)=>{const start=Date.now();try{await fn();results.push({name,status:'PASS',durationMs:Date.now()-start});}catch(e){results.push({name,status:'FAIL',durationMs:Date.now()-start,errorType:e.name,code:typeof e.code==='string'?e.code:undefined});console.error('Drill failed: '+name+' ('+e.name+')');}};
try{
 assert.equal((await one('SELECT current_database() AS name')).name,target);
 const admin=await actor('admin'),finance=await actor('finance'),warehouse=await actor('warehouse'),other=await actor('isolated'),org=admin.org_id;
 const po=await one("SELECT id FROM purchase_orders WHERE org_id=$1 AND reference='PO-001'",[org]);
 const approval=await one('SELECT id FROM approvals WHERE org_id=$1 AND purchase_order_id=$2',[org,po.id]);
 const act=(a,action,reference,extra={})=>execute(pool,a,{key:uid(),action,reference,...extra},uid());
 await record('Clean synthetic baseline',async()=>assert.equal((await audit(pool)).status,'PASS'));
 await record('Reject unbalanced journal and recover transaction',async()=>{
  const period=await one('SELECT id FROM financial_periods WHERE org_id=$1 LIMIT 1',[org]);const account=await one('SELECT id FROM accounts WHERE org_id=$1 LIMIT 1',[org]);const journal=uid();
  await assert.rejects(transaction(pool,async db=>{await db.query("INSERT INTO journal_entries(org_id,id,period_id,branch_id,reference,posting_date) VALUES($1,$2,$3,$4,'DRILL-UNBALANCED',CURRENT_DATE)",[org,journal,period.id,admin.branch_id]);await db.query('INSERT INTO journal_lines(org_id,id,journal_id,account_id,debit,credit) VALUES($1,$2,$3,$4,100,0)',[org,uid(),journal,account.id]);await db.query("UPDATE journal_entries SET status='POSTED' WHERE org_id=$1 AND id=$2",[org,journal]);}),/Unbalanced journal/);
  assert.equal((await one('SELECT count(*)::int n FROM journal_entries WHERE org_id=$1 AND id=$2',[org,journal])).n,0);
 });
 await record('Detect injected stock and order inconsistency then roll back',async()=>{
  const db=await pool.connect();try{await db.query('BEGIN');const product=await db.query('SELECT id FROM products WHERE org_id=$1 LIMIT 1',[org]);await db.query("INSERT INTO stock_movements(org_id,id,warehouse_id,product_id,quantity_delta,unit_minor,value_delta_minor,source_key) VALUES($1,$2,$3,$4,-100000,100,-10000000,$5)",[org,uid(),admin.warehouse_id,product.rows[0].id,'drill:'+uid()]);await db.query("UPDATE purchase_orders SET status='RECEIVED' WHERE org_id=$1 AND id=$2",[org,po.id]);const found=await audit(db);assert.ok(found.counts.negativeStockGroups>0);assert.ok(found.counts.receiptStateMismatch>0);}finally{await db.query('ROLLBACK');db.release();}assert.equal((await audit(pool)).status,'PASS');
 });
 await record('Closed financial period rolls back receipt and stock then retry',async()=>{
  assert.equal((await approve(pool,admin,approval.id,uid())).status,200);
  await pool.query("UPDATE financial_periods SET status='CLOSED' WHERE org_id=$1",[org]);try{await assert.rejects(act(warehouse,'receive','PO-001'),/PERIOD_CLOSED/);assert.equal((await one('SELECT count(*)::int n FROM goods_receipts WHERE org_id=$1 AND order_id=$2',[org,po.id])).n,0);assert.equal((await one("SELECT count(*)::int n FROM stock_movements WHERE org_id=$1 AND source_key LIKE $2",[org,'receipt:'+po.id+':%'])).n,0);assert.equal((await one('SELECT status FROM purchase_orders WHERE org_id=$1 AND id=$2',[org,po.id])).status,'APPROVED');}finally{await pool.query("UPDATE financial_periods SET status='OPEN' WHERE org_id=$1",[org]);}
  assert.equal((await act(warehouse,'receive','PO-001')).state,'RECEIVED');
 });
 await record('Invoice mismatch and concurrent duplicate protection',async()=>{
  const ref='DRILL-INV-001';await assert.rejects(act(finance,'invoicePurchase','PO-001',{invoiceRef:ref,amountMinor:'1'}),/INVOICE_AMOUNT_MISMATCH/);assert.equal((await one('SELECT count(*)::int n FROM invoices WHERE org_id=$1 AND reference=$2',[org,ref])).n,0);
  const input={key:uid(),action:'invoicePurchase',reference:'PO-001',invoiceRef:ref,amountMinor:'2400000'};const r=await Promise.all([execute(pool,finance,input,uid()),execute(pool,finance,input,uid())]);assert.equal(r.filter(x=>x.repeated===true).length,1);assert.equal(r[0].journalId,r[1].journalId);await assert.rejects(act(finance,'invoicePurchase','PO-001',{invoiceRef:ref,amountMinor:'2400000'}),/INVOICE_ALREADY_EXISTS/);assert.equal((await one('SELECT count(*)::int n FROM invoices WHERE org_id=$1 AND reference=$2',[org,ref])).n,1);assert.equal((await act(finance,'pay',ref)).state,'PAID');await assert.rejects(act(finance,'pay',ref),/INVOICE_NOT_POSTED/);
 });
 await record('Order-to-cash and cost reconciliation',async()=>{assert.equal((await act(warehouse,'fulfillSale','SO-001')).state,'FULFILLED');assert.equal((await act(finance,'invoiceSale','SO-001',{invoiceRef:'INV-001',amountMinor:'7200000'})).state,'POSTED');assert.equal((await act(finance,'pay','INV-001')).state,'PAID');assert.equal((await audit(pool)).status,'PASS');});
 await record('Agent rejection and cross-tenant containment',async()=>{const second=await one("SELECT a.id FROM approvals a JOIN purchase_orders p ON p.org_id=a.org_id AND p.id=a.purchase_order_id WHERE p.org_id=$1 AND p.reference='PO-002'",[org]);assert.equal((await approve(pool,admin,second.id,uid())).status,200);const run=await propose(pool,warehouse,'PO-002',uid(),uid());assert.equal(run.state,'AWAITING_APPROVAL');await assert.rejects(decide(pool,other,run.id,'approve',uid()),/NOT_FOUND/);assert.equal((await decide(pool,warehouse,run.id,'reject',uid())).state,'REJECTED');assert.equal((await decide(pool,warehouse,run.id,'approve',uid())).repeated,true);assert.equal((await one("SELECT status FROM purchase_orders WHERE org_id=$1 AND reference='PO-002'",[org])).status,'APPROVED');});
 await record('Sandbox integration bounded failure and controlled recovery',async()=>{const row=await one('SELECT org_id,id,attempts FROM workflow_outbox WHERE org_id=$1 AND source_key=$2',[org,'receipt:'+po.id]);for(let i=0;i<3;i++){await pool.query("UPDATE workflow_outbox SET next_at=now()-interval '1 second' WHERE org_id=$1 AND id=$2",[org,row.id]);const r=await transaction(pool,db=>deliver(db,{...row,attempts:i},true));assert.equal(r.status,i===2?'FAILED':'PENDING');}await pool.query("UPDATE workflow_outbox SET status='PENDING',attempts=0,next_at=now()-interval '1 second' WHERE org_id=$1 AND id=$2",[org,row.id]);await pool.query("INSERT INTO workflow_worker_events(org_id,outbox_id,action,attempts,reason) VALUES($1,$2,'REQUEUED',0,'isolated_drill')",[org,row.id]);assert.equal((await transaction(pool,db=>deliver(db,{...row,attempts:0},false))).status,'DELIVERED');assert.equal((await transaction(pool,db=>deliver(db,{...row,attempts:0},false))).status,'SKIPPED');});
 await record('Simulated AI outage, fallback and unsafe citation containment',async()=>{const rows=[{id:'demo',name:'Synthetic order',status:'APPROVED',detail:'fixture'}];const unavailable=async()=>{throw Error('AI_UNAVAILABLE')};const signal=new AbortController().signal;const cfg={enabled:true,provider:'openai-compatible'};const r=await answerWithFallback(unavailable,'Summarize',rows,cfg,signal,true);assert.equal(r.fallback,true);assert.deepEqual(r.sourceIds,['demo']);await assert.rejects(answerWithFallback(unavailable,'Summarize',rows,{...cfg,enabled:false},signal,true),/AI_UNAVAILABLE/);assert.throws(()=>validateAnswer({answer:'invented',sourceIds:['unknown']},rows),/INVALID_MODEL_OUTPUT/);assert.equal((await audit(pool)).status,'PASS');});
 await record('Final cross-module integrity',async()=>assert.equal((await audit(pool)).status,'PASS'));
 const report=incidentSummary(results);console.log('ERP_REPORT '+JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;
}finally{await pool.end();}
