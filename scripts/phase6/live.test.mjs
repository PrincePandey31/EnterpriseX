import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {config} from '../../apps/backend/src/config.js';
import {connect} from '../../apps/backend/src/modules/data/db.js';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.CI!=='true'||process.env.ERP_DISPOSABLE_TEST_DB!=='true')throw Error('Live mutation suite only runs on disposable CI database');
const base='http://localhost:8080';const pool=connect(config.databaseUrl);
async function request(path,token,body){const res=await fetch(base+'/api/v1'+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json','x-erp-client':'web',origin:base,...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});return {status:res.status,json:await res.json()};}
async function login(role){const r=await request('/auth/login',null,{email:`${role}@enterprisex.example`,password:process.env.DEMO_PASSWORD});assert.equal(r.status,200);return r.json.data.accessToken;}
async function ok(path,token,body){const r=await request(path,token,body);assert.equal(r.status,200,`${path}: ${r.json.error?.code}`);return r.json.data;}
test('live concurrent duplicate posting, rollback and tenant scope',async()=>{try{
const admin=await login('admin'),warehouse=await login('warehouse'),finance=await login('finance'),isolated=await login('isolated');
assert.equal((await request('/modules/finance',warehouse)).status,403);
const a=(await ok('/modules/approvals',admin)).rows.find(r=>r.name==='PO-001');assert.ok(a);await ok(`/approvals/${a.id}/approve`,admin,{});
const action=(token,body)=>request('/workflow/action',token,{key:randomUUID(),...body});
assert.equal((await action(finance,{action:'receive',reference:'PO-001'})).status,403);
// Isolated admin has its own PO-001, which is still pending, not the first tenant's approved order.
assert.equal((await action(isolated,{action:'receive',reference:'PO-001'})).status,409);
const received=await action(warehouse,{action:'receive',reference:'PO-001'});assert.equal(received.status,200);assert.equal(received.json.data.state,'RECEIVED');
const bad=await action(finance,{action:'invoicePurchase',reference:'PO-001',invoiceRef:'CI-PO-001',amountMinor:'1'});assert.equal(bad.status,409);assert.equal(bad.json.error.code,'INVOICE_AMOUNT_MISMATCH');
const rolledBack=await pool.query("SELECT (SELECT count(*) FROM invoices WHERE reference='CI-PO-001')::int invoices,(SELECT count(*) FROM journal_entries WHERE reference='INVOICE-CI-PO-001')::int journals");assert.deepEqual(rolledBack.rows[0],{invoices:0,journals:0});
const input={key:randomUUID(),action:'invoicePurchase',reference:'PO-001',invoiceRef:'CI-PO-001',amountMinor:'2400000'};
const both=await Promise.all([request('/workflow/action',finance,input),request('/workflow/action',finance,input)]);assert.deepEqual(both.map(x=>x.status),[200,200]);assert.equal(both.filter(x=>x.json.data.repeated===true).length,1);assert.equal(both[0].json.data.journalId,both[1].json.data.journalId);
const paid=await action(finance,{action:'pay',reference:'CI-PO-001'});assert.equal(paid.status,200);
const r=await pool.query(`SELECT j.reference, sum(l.debit)::text debit, sum(l.credit)::text credit FROM journal_entries j JOIN journal_lines l ON l.org_id=j.org_id AND l.journal_id=j.id JOIN organizations o ON o.id=j.org_id WHERE o.name='EnterpriseX Demo' AND j.reference=ANY($1::text[]) GROUP BY j.id,j.reference`,[['GR-PO-001','INVOICE-CI-PO-001','PAY-CI-PO-001']]);assert.equal(r.rowCount,3);assert.ok(r.rows.every(x=>x.debit===x.credit&&x.debit==='2400000'));
const counts=await pool.query("SELECT count(*)::int n FROM invoices WHERE reference='CI-PO-001'");assert.equal(counts.rows[0].n,1);
}finally{await pool.end();}});
