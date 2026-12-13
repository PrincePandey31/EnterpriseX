import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {config} from '../src/config.js';
import {connect} from '../src/modules/data/db.js';
const pool=connect(config.databaseUrl);
try{
 const scope=(await pool.query("SELECT m.org_id,m.branch_id FROM memberships m JOIN users u ON u.id=m.user_id JOIN organizations o ON o.id=m.org_id WHERE u.email='admin@enterprisex.example' AND o.name='EnterpriseX Demo' AND m.role='admin' LIMIT 1")).rows[0];
 assert.ok(scope,'Seed synthetic demo data before running this test');
 const id=randomUUID();
 await pool.query("INSERT INTO workflow_outbox(org_id,id,branch_id,source_key,kind,payload) VALUES($1,$2,$3,$4,'EMAIL_MOCK',$5)",[scope.org_id,id,scope.branch_id,'phase5-smoke-'+id,JSON.stringify({reference:'PHASE5-SMOKE',simulation:true})]);
 const deadline=Date.now()+35000;
 let row;
 while(Date.now()<deadline){
  row=(await pool.query('SELECT status,attempts FROM workflow_outbox WHERE org_id=$1 AND id=$2',[scope.org_id,id])).rows[0];
  if(row?.status==='DELIVERED'||row?.status==='FAILED')break;
  await sleep(1000);
 }
 assert.equal(row?.status,'DELIVERED','Worker did not deliver sandbox event; inspect worker logs');assert.equal(row.attempts,1);
 await sleep(4000);
 const events=(await pool.query('SELECT action,attempts FROM workflow_worker_events WHERE org_id=$1 AND outbox_id=$2',[scope.org_id,id])).rows;
 assert.deepEqual(events,[{action:'DELIVERED',attempts:1}]);
 console.log(JSON.stringify({test:'redis_outbox_delivery',status:'PASS',eventId:id,attempts:row.attempts,auditEvents:events.length,simulation:true}));
 // Retain the labeled synthetic event as evidence; no financial records are changed.
}finally{await pool.end();}
