import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID as uid} from 'node:crypto';
import {config} from '../src/config.js';
import {connect} from '../src/modules/data/db.js';
import {execute,propose,decide,listWorkflow,dispatch,storeDocument} from '../src/modules/workflow/service.js';
const pool=connect(config.databaseUrl);
// All writes in this suite use a single connection and nested savepoints; finally rolls everything back.
test('purchase-to-pay, order-to-cash, rollback, agent approval, duplicate safety and scoped integrations',async()=>{
 let db;try{db=await pool.connect();await db.query('BEGIN');const get=async(sql,args)=>(await db.query(sql,args)).rows[0];
 const admin=await get("SELECT m.* FROM memberships m JOIN users u ON u.id=m.user_id WHERE u.email='admin@enterprisex.example'");assert.ok(admin,'Run db:seed first');
 const finance=await get("SELECT m.* FROM memberships m JOIN users u ON u.id=m.user_id WHERE u.email='finance@enterprisex.example'");const warehouse=await get("SELECT m.* FROM memberships m JOIN users u ON u.id=m.user_id WHERE u.email='warehouse@enterprisex.example'");const other=await get("SELECT m.* FROM memberships m JOIN users u ON u.id=m.user_id WHERE u.email='isolated@enterprisex.example'");
 const p=await get('SELECT id FROM products WHERE org_id=$1 ORDER BY sku LIMIT 1',[admin.org_id]);const vendor=await get('SELECT id FROM vendors WHERE org_id=$1 AND branch_id=$2 LIMIT 1',[admin.org_id,admin.branch_id]);const customer=await get('SELECT id FROM customers WHERE org_id=$1 LIMIT 1',[admin.org_id]);assert.ok(p&&vendor&&customer);
 const ref='T-'+uid(),sale='S-'+uid(),inv='I-'+uid(),salesInv='SI-'+uid(),orderId=uid(),salesId=uid(),org=admin.org_id;
 // Dedicated synthetic product avoids consuming existing demo stock.
 const product=uid();await db.query('INSERT INTO products(org_id,id,sku,name) VALUES($1,$2,$3,$4)',[org,product,'TEST-'+product,'Temporary test product']);
 await db.query("INSERT INTO purchase_orders(org_id,id,branch_id,department_id,warehouse_id,vendor_id,reference,total_minor,status) VALUES($1,$2,$3,$4,$5,$6,$7,300,'APPROVED')",[org,orderId,admin.branch_id,admin.department_id,admin.warehouse_id,vendor.id,ref]);
 await db.query('INSERT INTO purchase_lines(org_id,id,order_id,product_id,quantity,unit_minor) VALUES($1,$2,$3,$4,3,100)',[org,uid(),orderId,product]);await db.query("INSERT INTO approvals(org_id,id,purchase_order_id,status,decided_by) VALUES($1,$2,$3,'APPROVED',$4)",[org,uid(),orderId,admin.user_id]);
 await db.query("INSERT INTO sales_orders(org_id,id,branch_id,department_id,customer_id,reference,total_minor,status) VALUES($1,$2,$3,$4,$5,$6,400,'CONFIRMED')",[org,salesId,admin.branch_id,admin.department_id,customer.id,sale]);await db.query('INSERT INTO sales_lines(org_id,id,order_id,product_id,quantity,unit_minor) VALUES($1,$2,$3,$4,2,200)',[org,uid(),salesId,product]);
 const wrapped={connect:async()=>({query:(sql,args)=>db.query(sql==='BEGIN'?'SAVEPOINT workflow_test':sql==='COMMIT'?'RELEASE SAVEPOINT workflow_test':sql==='ROLLBACK'?'ROLLBACK TO SAVEPOINT workflow_test':sql,args),release(){}})};
 const act=(a,action,reference,extra={})=>execute(wrapped,a,{key:uid(),action,reference,...extra},uid());
 await assert.rejects(act(warehouse,'fulfillSale',sale),/INSUFFICIENT_STOCK/);await assert.rejects(act(finance,'receive',ref),/FORBIDDEN/);await assert.rejects(act(other,'receive',ref),/NOT_FOUND/);
 const run=await propose(wrapped,warehouse,ref,uid(),uid());assert.equal(run.state,'AWAITING_APPROVAL');assert.equal((await get('SELECT status FROM purchase_orders WHERE org_id=$1 AND id=$2',[org,orderId])).status,'APPROVED');
 const received=await decide(wrapped,warehouse,run.id,'approve',uid());assert.equal(received.state,'COMPLETED',JSON.stringify(received));assert.equal((await decide(wrapped,warehouse,run.id,'approve',uid())).repeated,true);assert.equal((await get('SELECT count(*)::int AS n FROM goods_receipts WHERE org_id=$1 AND order_id=$2',[org,orderId])).n,1);
 await assert.rejects(act(finance,'invoicePurchase',ref,{invoiceRef:inv,amountMinor:'299'}),/INVOICE_AMOUNT_MISMATCH/);
 const input={key:uid(),action:'invoicePurchase',reference:ref,invoiceRef:inv,amountMinor:'300'};assert.equal((await execute(wrapped,finance,input,uid())).state,'POSTED');assert.equal((await execute(wrapped,finance,input,uid())).repeated,true);await assert.rejects(execute(wrapped,finance,{...input,amountMinor:'301'},uid()),/IDEMPOTENCY_CONFLICT/);
 assert.equal((await act(finance,'pay',inv)).state,'PAID');await assert.rejects(act(finance,'pay',inv),/INVOICE_NOT_POSTED/);
 const fulfilled=await act(warehouse,'fulfillSale',sale);assert.equal(fulfilled.costMinor,'200');assert.equal((await act(finance,'invoiceSale',sale,{invoiceRef:salesInv,amountMinor:'400'})).state,'POSTED');assert.equal((await act(finance,'pay',salesInv)).state,'PAID');
 const stock=await get('SELECT sum(quantity_delta)::int AS q,sum(value_delta_minor)::text AS v FROM stock_movements WHERE org_id=$1 AND product_id=$2',[org,product]);assert.deepEqual(stock,{q:1,v:'100'});
 const balances=await db.query('SELECT j.reference,sum(l.debit)::text AS debit,sum(l.credit)::text AS credit FROM journal_entries j JOIN journal_lines l ON l.org_id=j.org_id AND l.journal_id=j.id WHERE j.org_id=$1 AND j.reference=ANY($2::text[]) GROUP BY j.reference',[org,['GR-'+ref,'INVOICE-'+inv,'PAY-'+inv,'COGS-'+sale,'INVOICE-'+salesInv,'PAY-'+salesInv]]);assert.equal(balances.rowCount,6);assert.ok(balances.rows.every(r=>r.debit===r.credit));
 const job=await get('SELECT id FROM workflow_outbox WHERE org_id=$1 AND source_key=$2',[org,'receipt:'+orderId]);assert.equal((await dispatch(wrapped,finance,job.id,true,uid())).status,'PENDING');await db.query('UPDATE workflow_outbox SET next_at=now()-interval \'1 second\' WHERE org_id=$1 AND id=$2',[org,job.id]);assert.equal((await dispatch(wrapped,finance,job.id,false,uid())).status,'DELIVERED');
 const doc=await storeDocument(wrapped,finance,'Demo test','Synthetic content',uid());assert.equal((await storeDocument(wrapped,finance,'Demo test','Synthetic content',uid())).id,doc.id);assert.ok(!(await listWorkflow(db,other)).purchase.some(r=>r.reference===ref));
 }finally{if(db){await db.query('ROLLBACK');db.release();}await pool.end();}
});
