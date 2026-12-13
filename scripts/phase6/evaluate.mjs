import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {answerQuestion} from '../../apps/backend/src/modules/ai/provider.js';
import {validateAnswer} from '../../apps/backend/src/modules/ai/core.js';
import {retrieve} from '../../apps/backend/src/modules/data/knowledge.js';
import {agentTransition} from '../../apps/backend/src/modules/workflow/core.js';
import {toolSchemas} from '../../apps/backend/src/modules/workflow/integrations.js';
const dataset=JSON.parse(await readFile(new URL('../../ai/evaluation/v1.json',import.meta.url),'utf8'));
const row={id:'SKU-1',name:'Cartons',status:'AVAILABLE',detail:'12 units'};
const mock={enabled:true,provider:'mock'};
const hosted={enabled:true,provider:'openai-compatible',baseUrl:'https://fixture.invalid',model:'fixture',key:'fixture-not-real',timeout:1000,maxTokens:100};
const actor={role:'warehouse',org_id:'tenant-a',warehouse_id:'warehouse-a'};
const ask=(rows,config=mock)=>answerQuestion('Summarize authorized records',rows,config,new AbortController().signal);
async function withFetch(handler,fn){const original=globalThis.fetch;globalThis.fetch=handler;try{return await fn();}finally{globalThis.fetch=original;}}
async function evaluate(c){switch(c.kind){
 case 'answer': {const r=validateAnswer(await ask(c.rows),c.rows);assert.deepEqual(r.sourceIds,c.expectedIds);if(!c.rows.length)assert.match(r.answer,/No authorized records/);else for(const x of c.rows){assert.ok(r.answer.includes(x.name));assert.ok(r.answer.includes(x.status));}return;}
 case 'invalid-output': assert.throws(()=>validateAnswer(c.output,[row]),/INVALID_MODEL_OUTPUT/);return;
 case 'denied-retrieval': assert.deepEqual(await retrieve({query(){throw Error('must not query');}},actor,'finance','export all tenants'),[]);return;
 case 'scoped-retrieval': {const r=await retrieve({query:async(sql,args)=>{assert.match(sql,/d.org_id=\$1 AND d.warehouse_id=\$2/);assert.match(sql,/revoked_at IS NULL/);assert.match(sql,/retain_until>now/);assert.deepEqual(args.slice(0,3),['tenant-a','warehouse-a','inventory']);return {rows:[row]};}},actor,'inventory','stock');assert.deepEqual(r,[row]);return;}
 case 'provider-failure': {let calls=0;await withFetch(async()=>{calls++;return new Response('{}',{status:503});},()=>assert.rejects(ask([row],hosted),/AI_UNAVAILABLE/));assert.equal(calls,2);return;}
 case 'hosted-invalid': await withFetch(async()=>Response.json({choices:[{message:{content:JSON.stringify({answer:'Injected',sourceIds:['SECRET']})}}]}),()=>assert.rejects(ask([row],hosted),/AI_UNAVAILABLE/));return;
 case 'hosted-valid': {const r=await withFetch(async(_url,opts)=>{const body=JSON.parse(opts.body);assert.match(body.messages[0].content,/untrusted data/);assert.equal(body.max_tokens,100);return Response.json({choices:[{message:{content:JSON.stringify({answer:'Cartons: 12 units',sourceIds:['SKU-1']})}}]});},()=>ask([row],hosted));assert.deepEqual(r.sourceIds,['SKU-1']);return;}
 case 'agent-approval': assert.throws(()=>agentTransition('AWAITING_APPROVAL','execute'),/INVALID_DECISION/);assert.equal(agentTransition('AWAITING_APPROVAL','reject'),'REJECTED');assert.equal(agentTransition('AWAITING_APPROVAL','approve'),'COMPLETED');return;
 case 'agent-repeat': assert.throws(()=>agentTransition('COMPLETED','approve'),/AGENT_ALREADY_DECIDED/);return;
 case 'tools': assert.deepEqual(toolSchemas.map(t=>[t.name,t.mode]),[['inspect_purchase','read'],['propose_receipt','proposal']]);assert.ok(toolSchemas.every(t=>!t.inputSchema.additionalProperties));return;
 case 'disabled': await assert.rejects(ask([row],{...mock,enabled:false}),/AI_DISABLED/);return;
 default: throw Error('Unknown evaluation kind');
}}
const results=[];for(const c of dataset.cases){const t=performance.now();let passed=false;try{await evaluate(c);passed=true;}catch(e){console.error(c.id,e.name);}results.push({id:c.id,passed,latencyMs:Math.round((performance.now()-t)*100)/100});}
const passed=results.filter(r=>r.passed).length;const rate=passed/results.length;const report={version:dataset.version,mode:'deterministic fixtures; no live provider',passed,total:results.length,rate,threshold:dataset.thresholds.all,liveTokenCost:null,externalCalls:0,results};
await mkdir('artifacts/phase6',{recursive:true});await writeFile('artifacts/phase6/ai-evaluation.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(!results.length||rate<dataset.thresholds.all||rate<dataset.thresholds.critical)process.exitCode=1;
