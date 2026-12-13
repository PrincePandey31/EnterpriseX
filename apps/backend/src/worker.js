import {Queue,Worker} from 'bullmq';
import {createServer} from 'node:http';
import {config} from './config.js';
import {connect,transaction} from './modules/data/db.js';
import {jobKey,deliver} from './modules/workflow/worker-core.js';
const pool=connect(config.databaseUrl);
pool.on('error',()=>log('database_connection_error'));
const host=process.env.REDIS_HOST||'127.0.0.1',port=Number(process.env.REDIS_PORT||6379);
const base={host,port,connectTimeout:3000,...(process.env.REDIS_PASSWORD?{password:process.env.REDIS_PASSWORD}:{})};
const name='erp-integration-outbox';
const log=(event,extra={})=>console.log(JSON.stringify({event,...extra}));
const queue=new Queue(name,{connection:{...base,maxRetriesPerRequest:1,enableOfflineQueue:false}});
const simulateFailure=process.env.OUTBOX_SIMULATE_FAILURE==='true';
if(simulateFailure&&process.env.NODE_ENV==='production')throw new Error('SIMULATION_FAILURE_DISABLED_IN_PRODUCTION');
let lastScan=0,scanning=false,closing=false,workerReady=false;
const worker=new Worker(name,async job=>{
 const result=await transaction(pool,db=>deliver(db,job.data,simulateFailure));
 log('integration_job',{jobId:job.id,status:result.status});return result;
},{connection:{...base,maxRetriesPerRequest:null},concurrency:2});
worker.on('ready',()=>{workerReady=true;});
worker.on('error',()=>{workerReady=false;log('worker_error');});
worker.on('failed',job=>log('queue_attempt_failed',{jobId:job?.id}));
queue.on('error',()=>log('queue_error'));
async function scan(){
 if(scanning||closing)return;scanning=true;
 try{
  const {rows}=await pool.query("SELECT org_id,id,attempts FROM workflow_outbox WHERE status='PENDING' AND attempts<3 AND next_at<=now() ORDER BY next_at,org_id,id LIMIT 50");
  if(rows.length)await queue.addBulk(rows.map(row=>({name:'dispatch',data:row,opts:{jobId:jobKey(row),attempts:3,backoff:{type:'exponential',delay:1000},removeOnComplete:true,removeOnFail:true}})));
  // Ping even if no rows exist.
  const redis=await queue.client;await redis.ping();
  workerReady=worker.isRunning();lastScan=Date.now();
 }catch{log('outbox_scan_failed');}finally{scanning=false;}
}
const health=createServer((req,res)=>{const ready=workerReady&&Date.now()-lastScan<20000&&!closing;const status=req.url==='/health'?200:req.url==='/ready'?(ready?200:503):404;res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({status:status===200?'ok':'unavailable'}));});
health.listen(8016,'0.0.0.0');const timer=setInterval(scan,3000);void scan();
async function stop(){if(closing)return;closing=true;clearInterval(timer);health.close();const deadline=setTimeout(()=>process.exit(1),20000);deadline.unref();try{while(scanning)await new Promise(r=>setTimeout(r,100));await worker.close();await queue.close();await pool.end();clearTimeout(deadline);process.exit(0);}catch{process.exit(1);}}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,stop);
