import {config} from '../src/config.js';
import {connect,transaction} from '../src/modules/data/db.js';
import {jobKey} from '../src/modules/workflow/worker-core.js';
const [org_id,id,reason]=process.argv.slice(2);jobKey({org_id:org_id||'',id:id||'',attempts:0});
if(!reason||!/^[A-Za-z0-9 _.-]{5,120}$/.test(reason))throw new Error('Provide a non-sensitive recovery reason, 5-120 characters');
const pool=connect(config.databaseUrl);
try{await transaction(pool,async db=>{
 const result=await db.query("UPDATE workflow_outbox SET status='PENDING',attempts=0,next_at=now() WHERE org_id=$1 AND id=$2 AND status='FAILED' RETURNING id",[org_id,id]);
 if(!result.rowCount)throw new Error('FAILED_OUTBOX_NOT_FOUND');
 await db.query("INSERT INTO workflow_worker_events(org_id,outbox_id,action,attempts,reason) VALUES($1,$2,'REQUEUED',0,$3)",[org_id,id,reason]);
 });console.log('Failed sandbox event requeued');}finally{await pool.end();}
