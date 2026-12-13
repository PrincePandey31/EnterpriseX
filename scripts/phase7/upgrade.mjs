import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const replace=(s,before,after)=>{if(s.includes(after))return s;if(!s.includes(before))throw Error('Unexpected source; merge Phase 7 changes manually: '+before.slice(0,90));return s.replace(before,after);};
const app='apps/backend/src/app.js',provider='apps/backend/src/modules/ai/provider.js';
let a=read(app),b=read(provider);
a=replace(a,"import {promptVersion} from './modules/ai/core.js';","import {promptVersion} from './modules/ai/core.js';\nimport {answerWithFallback} from './modules/ops/ai-ops.js';");
a=replace(a,'await provider(question,rows,config.ai,controller.signal)','await answerWithFallback(provider,question,rows,config.ai,controller.signal)');
a=replace(a,"provider:config.ai.provider,outcome:'success',durationMs:Date.now()-started","provider:result.provider||config.ai.provider,outcome:'success',durationMs:Date.now()-started,fallback:result.fallback===true,...(result.usage||{})");
a=replace(a,"{promptVersion,outcome:controller.signal.aborted?'cancelled':'failure'}","{promptVersion,provider:config.ai.provider,outcome:controller.signal.aborted?'cancelled':'failure',durationMs:Date.now()-started}");
b=replace(b,"import {mockAnswer,validateAnswer,prompt} from './core.js';","import {mockAnswer,validateAnswer,prompt} from './core.js';\nimport {usageMetadata} from '../ops/ai-ops.js';");
b=replace(b,"provider:'openai-compatible'};","provider:'openai-compatible',usage:usageMetadata(body.usage)};");
const pkg=JSON.parse(read('package.json'));if(pkg.name!=='enterprisex'||!['0.6.0','0.7.0'].includes(pkg.version))throw Error('Phase 6 required');pkg.version='0.7.0';Object.assign(pkg.scripts,{'test:phase7':'node --test scripts/phase7/phase7.test.mjs','ops:backup':'node scripts/phase7/backup.mjs backup','ops:restore-check':'node scripts/phase7/backup.mjs verify','ops:status':'node scripts/phase7/status.mjs'});if(!pkg.scripts['test:unit:all'].includes('test:phase7'))pkg.scripts['test:unit:all']+=' && npm run test:phase7';
const lock=JSON.parse(read('package-lock.json'));lock.version=pkg.version;if(lock.packages?.[''])lock.packages[''].version=pkg.version;
// Preserve the installed dependency tree and all previous user changes.
for(const [path,content] of [[app,a],[provider,b],['package.json',JSON.stringify(pkg,null,2)+'\n'],['package-lock.json',JSON.stringify(lock,null,2)+'\n']])writeFileSync(path,content,'utf8');
console.log('Phase 7 integration complete; dependency versions preserved.');
