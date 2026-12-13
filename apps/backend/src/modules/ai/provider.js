import {mockAnswer,validateAnswer,prompt} from './core.js';
import {usageMetadata} from '../ops/ai-ops.js';
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
export async function answerQuestion(question,rows,config,signal) {
 if (!config.enabled) throw new Error('AI_DISABLED');
 if (config.provider==='mock') return {...mockAnswer(rows),provider:'mock'};
 if (config.provider!=='openai-compatible'||!config.key||!config.model) throw new Error('AI_NOT_CONFIGURED');
 const url=new URL(config.baseUrl);
 if (url.protocol!=='https:') throw new Error('AI_NOT_CONFIGURED');
 for (let attempt=0;attempt<2;attempt++) {
  try {
   const combined=AbortSignal.any([signal,AbortSignal.timeout(config.timeout)]);
   const res=await fetch(config.baseUrl.replace(/\/$/,'')+'/chat/completions', {method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${config.key}`},signal:combined,body:JSON.stringify({model:config.model,messages:[{role:'system',content:prompt},{role:'user',content:JSON.stringify({question,records:rows})}],max_tokens:config.maxTokens,response_format:{type:'json_object'}})});
   if (!res.ok) { if (attempt===0 && (res.status===429||res.status>=500)) { await sleep(300); continue; } throw new Error('AI_UNAVAILABLE'); }
   const body=await res.json();
   return {...validateAnswer(JSON.parse(body.choices[0].message.content),rows),provider:'openai-compatible',usage:usageMetadata(body.usage)};
  } catch(e) { if(signal.aborted) throw new Error('AI_CANCELLED'); if(attempt===0 && (e.name==='TimeoutError'||e instanceof TypeError)){await sleep(300);continue;} throw new Error('AI_UNAVAILABLE'); }
 }
 throw new Error('AI_UNAVAILABLE');
}
