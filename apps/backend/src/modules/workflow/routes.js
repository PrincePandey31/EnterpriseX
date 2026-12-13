import {z} from 'zod';
import {execute,listWorkflow,propose,decide,dispatch,storeDocument} from './service.js';
import {WorkflowError,requireRole,reject} from './core.js';
import {toolSchemas,previewAccountingCsv,accountingExport,integrations} from './integrations.js';
const ref=z.string().regex(/^[A-Za-z0-9_-]{1,60}$/),key=z.string().uuid();
const basic=z.object({key,reference:ref});
const action=z.discriminatedUnion('action',[
 ...['receive','pay','confirmSale','fulfillSale'].map(action=>basic.extend({action:z.literal(action)}).strict()),
 ...['invoicePurchase','invoiceSale'].map(action=>basic.extend({action:z.literal(action),invoiceRef:ref,amountMinor:z.string().regex(/^[1-9][0-9]{0,14}$/)}).strict())
]);
const proposal=z.object({key,reference:ref}).strict(),decision=z.object({decision:z.enum(['approve','reject'])}).strict();
const parse=(schema,value)=>{const p=schema.safeParse(value);if(!p.success)reject('INVALID_INPUT',400);return p.data;};
export function mountWorkflow(app,pool,ok,fail,limit){
 const run=fn=>async(req,res)=>{try{return ok(req,res,await fn(req));}catch(e){if(e instanceof WorkflowError)return fail(req,res,e.status,e.code);if(e.code==='23505')return fail(req,res,409,'DUPLICATE_REFERENCE');throw e;}};
 app.get('/api/v1/workflow',limit,run(req=>listWorkflow(pool,req.actor)));
 app.post('/api/v1/workflow/action',limit,run(req=>execute(pool,req.actor,parse(action,req.body),req.id)));
 app.post('/api/v1/workflow/agent',limit,run(req=>{const p=parse(proposal,req.body);return propose(pool,req.actor,p.reference,p.key,req.id);}));
 app.post('/api/v1/workflow/agent/:id/decision',limit,run(req=>decide(pool,req.actor,parse(key,req.params.id),parse(decision,req.body).decision,req.id)));
 app.get('/api/v1/workflow/tools',limit,run(req=>{requireRole(req.actor,['warehouse']);return toolSchemas;}));
 app.post('/api/v1/workflow/tools/inspect_purchase',limit,run(async req=>{requireRole(req.actor,['warehouse']);const p=parse(z.object({reference:ref}).strict(),req.body);const list=await listWorkflow(pool,req.actor);const order=list.purchase.find(x=>x.reference===p.reference);if(!order)reject('NOT_FOUND',404);return order;}));
 app.post('/api/v1/workflow/tools/propose_receipt',limit,run(req=>{const p=parse(proposal,req.body);return propose(pool,req.actor,p.reference,p.key,req.id);}));
 app.get('/api/v1/integrations',limit,run(req=>integrations(pool,req.actor)));
 app.post('/api/v1/integrations/outbox/:id',limit,run(req=>dispatch(pool,req.actor,parse(key,req.params.id),parse(z.object({simulateFailure:z.boolean()}).strict(),req.body).simulateFailure,req.id)));
 app.post('/api/v1/integrations/documents',limit,run(req=>{const p=parse(z.object({title:z.string().trim().min(1).max(100),content:z.string().trim().min(1).max(8000)}).strict(),req.body);return storeDocument(pool,req.actor,p.title,p.content,req.id);}));
 app.get('/api/v1/integrations/documents',limit,run(async req=>{requireRole(req.actor,['finance','procurement']);return (await pool.query('SELECT id,title,digest,created_at FROM workflow_documents WHERE org_id=$1 AND user_id=$2 AND branch_id=$3 ORDER BY created_at DESC LIMIT 100',[req.actor.org_id,req.actor.user_id,req.actor.branch_id])).rows;}));
 app.get('/api/v1/integrations/documents/:id',limit,run(async req=>{requireRole(req.actor,['finance','procurement']);const row=(await pool.query('SELECT id,title,content,digest FROM workflow_documents WHERE org_id=$1 AND user_id=$2 AND id=$3 AND branch_id=$4',[req.actor.org_id,req.actor.user_id,parse(key,req.params.id),req.actor.branch_id])).rows[0];if(!row)reject('NOT_FOUND',404);return row;}));
 app.get('/api/v1/integrations/vendor-mock',limit,run(req=>{requireRole(req.actor,['procurement']);return {simulation:true,available:true,source:'local vendor fixture',currency:'INR'};}));
 app.post('/api/v1/integrations/accounting/preview',limit,run(req=>{requireRole(req.actor,['finance']);return {rows:previewAccountingCsv(parse(z.object({csv:z.string().min(1).max(8000)}).strict(),req.body).csv),posted:false};}));
 app.get('/api/v1/integrations/accounting/export',limit,run(async req=>({csv:await accountingExport(pool,req.actor),limit:1000})));
}
