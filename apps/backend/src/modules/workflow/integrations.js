import {reject,requireRole} from './core.js';
export const toolSchemas=Object.freeze([
 {name:'inspect_purchase',description:'Read authorized purchase orders; no writes',inputSchema:{type:'object',properties:{reference:{type:'string',pattern:'^[A-Za-z0-9_-]{1,60}$'}},required:['reference'],additionalProperties:false},scope:'warehouse or admin',mode:'read'},
 {name:'propose_receipt',description:'Create a checkpoint for human confirmation; does not receive goods',inputSchema:{type:'object',properties:{reference:{type:'string',pattern:'^[A-Za-z0-9_-]{1,60}$'},key:{type:'string',format:'uuid'}},required:['reference','key'],additionalProperties:false},scope:'warehouse or admin',mode:'proposal'}
]);
export function previewAccountingCsv(text){
 const rows=text.trim().split(/\r?\n/);if(rows.shift()!=='reference,amount_minor')reject('INVALID_CSV_HEADER',400);
 if(!rows.length||rows.length>100)reject('INVALID_CSV_SIZE',400);const seen=new Set();
 return rows.map(line=>{const m=/^([A-Za-z0-9_-]{1,60}),([1-9][0-9]{0,14})$/.exec(line);if(!m||seen.has(m[1]))reject('INVALID_CSV_ROW',400);seen.add(m[1]);return {reference:m[1],amountMinor:m[2]};});
}
export async function accountingExport(db,a){requireRole(a,['finance']);const {rows}=await db.query(`SELECT j.reference,j.posting_date::text AS posting_date,a.code,l.debit::text,l.credit::text FROM journal_entries j JOIN journal_lines l ON l.org_id=j.org_id AND l.journal_id=j.id JOIN accounts a ON a.org_id=l.org_id AND a.id=l.account_id WHERE j.org_id=$1 AND j.status='POSTED'${a.role==='admin'?'':' AND j.branch_id=$2'} ORDER BY j.posting_date,j.reference,a.code LIMIT 1000`,a.role==='admin'?[a.org_id]:[a.org_id,a.branch_id]);const safe=x=>{let s=String(x);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};return ['reference,posting_date,account,debit_minor,credit_minor',...rows.map(r=>[r.reference,r.posting_date,r.code,r.debit,r.credit].map(safe).join(','))].join('\n')+'\n';}
export async function integrations(db,a){requireRole(a,['finance','procurement']);const params=a.role==='admin'?[a.org_id]:[a.org_id,a.branch_id];const {rows}=await db.query('SELECT id,kind,status,attempts,source_key,next_at FROM workflow_outbox WHERE org_id=$1'+(a.role==='admin'?'':' AND branch_id=$2')+' ORDER BY created_at DESC LIMIT 100',params);return {outbox:rows,simulation:true};}
