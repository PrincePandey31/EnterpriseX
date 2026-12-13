export async function processing(path,body,{timeout=28000}={}){
 const base=process.env.PROCESSING_URL||'http://127.0.0.1:8015';
 const token=process.env.PROCESSING_TOKEN;if(!token)throw new Error('PROCESSING_NOT_CONFIGURED');
 const res=await fetch(`${base}${path}`,{method:'POST',headers:{'Content-Type':'application/json','X-Service-Token':token},body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)});
 if(res.status===422)throw new Error('INVALID_PROCESSING_INPUT');if(!res.ok)throw new Error('PROCESSING_UNAVAILABLE');return res.json();
}
