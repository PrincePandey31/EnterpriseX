import {nextRetry} from './core.js';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function jobKey(row){
 if(!uuid.test(row.org_id)||!uuid.test(row.id)||!Number.isInteger(row.attempts)||row.attempts<0||row.attempts>2)throw new Error('INVALID_JOB');
 return `${row.org_id}-${row.id}-${row.attempts}`;
}
export function decideDelivery(row,job,simulateFailure,now=Date.now()){
 jobKey(job);
 if(!row||row.org_id!==job.org_id||row.id!==job.id||row.status!=='PENDING'||row.attempts!==job.attempts||new Date(row.next_at).getTime()>now)return null;
 if(!['EMAIL_MOCK','VENDOR_MOCK'].includes(row.kind))throw new Error('INVALID_INTEGRATION');
 const attempts=row.attempts+1;
 return {attempts,status:nextRetry(attempts,simulateFailure),delay:2**attempts};
}
export async function deliver(db,job,simulateFailure=false){
 jobKey(job);
 const row=(await db.query('SELECT org_id,id,kind,status,attempts,next_at FROM workflow_outbox WHERE org_id=$1 AND id=$2 FOR UPDATE',[job.org_id,job.id])).rows[0];
 const next=decideDelivery(row,job,simulateFailure);
 if(!next)return {status:'SKIPPED'};
 // These integrations are simulations: the status and event commit atomically, with no external side effect.
 await db.query("UPDATE workflow_outbox SET status=$3,attempts=$4,next_at=now()+($5::integer*interval '1 second') WHERE org_id=$1 AND id=$2",[job.org_id,job.id,next.status,next.attempts,next.delay]);
 await db.query('INSERT INTO workflow_worker_events(org_id,outbox_id,action,attempts,reason) VALUES($1,$2,$3,$4,$5)',[job.org_id,job.id,next.status,next.attempts,simulateFailure?'sandbox_failure':'sandbox_delivery']);
 return next;
}
