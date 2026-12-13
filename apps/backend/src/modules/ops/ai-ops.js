import {mockAnswer} from '../ai/core.js';
export function usageMetadata(usage){
 if(!usage||typeof usage!=='object')return {};
 const result={};
 for(const [source,target] of [['prompt_tokens','promptTokens'],['completion_tokens','completionTokens'],['total_tokens','totalTokens']]){
  const n=usage[source];if(Number.isSafeInteger(n)&&n>=0&&n<=10000000)result[target]=n;
 }
 return result;
}
export async function answerWithFallback(provider,question,rows,config,signal,enabled=process.env.AI_MOCK_FALLBACK==='true'){
 try{return await provider(question,rows,config,signal);}catch(e){
  if(!enabled||!config.enabled||config.provider!=='openai-compatible'||signal.aborted||e?.message!=='AI_UNAVAILABLE')throw e;
  return {...mockAnswer(rows),provider:'mock',fallback:true};
 }
}
