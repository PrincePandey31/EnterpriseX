import {config} from '../../config.js';
import {connect} from '../data/db.js';
const pool=connect(config.databaseUrl);
const thresholds={aiErrorRate:0.1,aiMinSamples:10,aiAverageMs:10000,pendingOutbox:100,failedOutbox:1,tokenBudget:100000};
const count=v=>Number(v||0);
async function probe(url){try{const r=await fetch(url,{signal:AbortSignal.timeout(3500)});return r.ok;}catch{return false;}}
try{
 const [ai,queue,agent,api,processing,worker]=await Promise.all([
 pool.query(`SELECT count(*) FILTER(WHERE action='ai.answer') AS successes,count(*) FILTER(WHERE action='ai.failure' AND metadata->>'outcome' IS DISTINCT FROM 'cancelled') AS failures,count(*) FILTER(WHERE metadata->>'fallback'='true') AS fallbacks,avg(CASE WHEN metadata->>'durationMs' ~ '^[0-9]{1,10}$' THEN (metadata->>'durationMs')::numeric END) AS average_ms,sum(CASE WHEN metadata->>'totalTokens' ~ '^[0-9]{1,8}$' THEN (metadata->>'totalTokens')::numeric END) AS tokens,count(*) FILTER(WHERE metadata ? 'totalTokens') AS usage_samples FROM audit_events WHERE action IN ('ai.answer','ai.failure') AND created_at>now()-interval '24 hours'`),
 pool.query(`SELECT status,count(*) FROM workflow_outbox GROUP BY status`),
 pool.query(`SELECT state,count(*) FROM workflow_agent_runs GROUP BY state`),
 probe('http://127.0.0.1:5000/ready'),probe('http://processing:8015/ready'),probe('http://worker:8016/ready')]);
 const a=ai.rows[0],q=Object.fromEntries(queue.rows.map(r=>[r.status,count(r.count)])),g=Object.fromEntries(agent.rows.map(r=>[r.state,count(r.count)]));
 const samples=count(a.successes)+count(a.failures), errorRate=samples?count(a.failures)/samples:null, averageMs=a.average_ms===null?null:Math.round(Number(a.average_ms)), tokens=a.tokens===null?null:count(a.tokens);
 const alerts=[];if(!api||!processing||!worker)alerts.push('SERVICE_NOT_READY');if(samples>=thresholds.aiMinSamples&&errorRate>thresholds.aiErrorRate)alerts.push('AI_ERROR_RATE');if(averageMs!==null&&averageMs>thresholds.aiAverageMs)alerts.push('AI_LATENCY');if(tokens!==null&&tokens>thresholds.tokenBudget)alerts.push('AI_TOKEN_BUDGET');if((q.PENDING||0)>thresholds.pendingOutbox)alerts.push('OUTBOX_BACKLOG');if((q.FAILED||0)>=thresholds.failedOutbox)alerts.push('OUTBOX_FAILURE');
 console.log(JSON.stringify({window:'24h for AI, current for workflow',health:{api,processing,worker},ai:{samples,successes:count(a.successes),failures:count(a.failures),fallbacks:count(a.fallbacks),errorRate,averageMs,tokens,usageSamples:count(a.usage_samples)},outbox:q,agents:g,thresholds,alerts},null,2));if(alerts.length)process.exitCode=1;
}catch{console.error('Operational status unavailable');process.exitCode=1;}finally{await pool.end();}
