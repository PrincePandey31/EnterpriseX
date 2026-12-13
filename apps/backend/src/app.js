import express from 'express';
import helmet from 'helmet';
import {rateLimit} from 'express-rate-limit';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {mkdir,appendFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {roles,modules,allowed,contextFor} from './modules/catalog.js';
import {answerQuestion} from './modules/ai/provider.js';
import {promptVersion} from './modules/ai/core.js';
const dataDir=fileURLToPath(new URL('../.data/',import.meta.url));
async function defaultAudit(event){await mkdir(dataDir,{recursive:true});await appendFile(dataDir+'ai-events.jsonl',JSON.stringify(event)+'\n');}
const askSchema=z.object({module:z.string().max(40),question:z.string().trim().min(3).max(800)}).strict();
const feedbackSchema=z.object({requestId:z.string().uuid(),helpful:z.boolean(),correction:z.string().trim().max(500).optional()}).strict();
export function createApp(config,{audit=defaultAudit,provider=answerQuestion}={}) {
 const app=express();app.disable('x-powered-by');app.use(helmet());
 app.use((req,res,next)=>{req.id=randomUUID();res.set('X-Request-ID',req.id);next();});
 app.use(express.json({limit:'16kb'}));
 const fail=(req,res,status,code)=>res.status(status).json({success:false,error:{code},requestId:req.id});
 const ok=(req,res,data)=>res.json({success:true,data,requestId:req.id});
 app.get('/health',(req,res)=>ok(req,res,{status:'ok'}));
 app.get('/ready',(req,res)=>config.demo?ok(req,res,{status:'ready',mode:'demo',ai:config.ai.enabled}):fail(req,res,503,'DEMO_DISABLED'));
 app.use('/api/v1',(req,res,next)=>{if(!config.demo)return fail(req,res,503,'DEMO_DISABLED');const role=req.get('x-demo-role');if(!role||!Object.hasOwn(roles,role))return fail(req,res,401,'DEMO_ROLE_REQUIRED');req.role=role;next();});
 app.get('/api/v1/modules',(req,res)=>ok(req,res,roles[req.role].map(id=>({id,title:modules[id].title}))));
 app.get('/api/v1/modules/:module',(req,res)=>{const id=req.params.module;if(!Object.hasOwn(modules,id))return fail(req,res,404,'NOT_FOUND');if(!allowed(req.role,id))return fail(req,res,403,'FORBIDDEN');ok(req,res,modules[id]);});
 const aiLimit=rateLimit({windowMs:60000,limit:12,standardHeaders:'draft-8',legacyHeaders:false,handler:(req,res)=>fail(req,res,429,'RATE_LIMIT')});
 app.post('/api/v1/ai/ask',aiLimit,async(req,res)=>{
  const parsed=askSchema.safeParse(req.body);if(!parsed.success)return fail(req,res,400,'INVALID_INPUT');
  const {module,question}=parsed.data;if(!allowed(req.role,module))return fail(req,res,403,'FORBIDDEN');if(!config.ai.enabled)return fail(req,res,503,'AI_DISABLED');
  const rows=contextFor(req.role,module);const controller=new AbortController();const started=Date.now();let outcome='failure';
  res.on('close',()=>{if(!res.writableEnded)controller.abort();});
  res.set({'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});res.flushHeaders();
  const send=value=>{if(!res.destroyed)res.write(JSON.stringify(value)+'\n');};
  send({type:'status',message:'Checking authorized demo records',requestId:req.id});
  try { const result=await provider(question,rows,config.ai,controller.signal);if(controller.signal.aborted)throw new Error('AI_CANCELLED');
   await audit({type:'ai_request',requestId:req.id,role:req.role,module,provider:config.ai.provider,promptVersion,outcome:'success',durationMs:Date.now()-started,at:new Date().toISOString()});outcome='success';
   send({type:'answer',...result,sources:rows.filter(r=>result.sourceIds.includes(r.id)).map(({id,name})=>({id,name})),requestId:req.id});
  }catch(e){outcome=controller.signal.aborted?'cancelled':'failure';try{await audit({type:'ai_request',requestId:req.id,role:req.role,module,provider:config.ai.provider,promptVersion,outcome,durationMs:Date.now()-started,at:new Date().toISOString()});}catch{console.error(JSON.stringify({event:'audit_failed',requestId:req.id}));}send({type:'error',message:'Assistant unavailable. Use the normal dashboard.',requestId:req.id});}finally{if(!res.destroyed)res.end();}
 });
 app.post('/api/v1/ai/feedback',aiLimit,async(req,res)=>{const parsed=feedbackSchema.safeParse(req.body);if(!parsed.success)return fail(req,res,400,'INVALID_INPUT');try{await audit({type:'feedback',requestId:req.id,targetRequestId:parsed.data.requestId,role:req.role,helpful:parsed.data.helpful,correctionProvided:Boolean(parsed.data.correction),at:new Date().toISOString()});ok(req,res,{recorded:true});}catch{return fail(req,res,503,'AUDIT_UNAVAILABLE');}});
 app.use((req,res)=>fail(req,res,404,'NOT_FOUND'));
 app.use((err,req,res,next)=>{if(res.headersSent)return next(err);return fail(req,res,err.type==='entity.too.large'?413:err instanceof SyntaxError?400:500,'REQUEST_FAILED');});
 return app;
}
