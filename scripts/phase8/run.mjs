import {spawnSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {assertTemporary} from './common.mjs';
const mode=process.argv[2];if(!['audit','drill'].includes(mode))throw Error('Use audit or drill');
const args=['compose','--env-file','.env.phase2','-f','compose.yml','-f','compose.phase7.yml'];
function run(extra,options={}){const r=spawnSync('docker',[...args,...extra],{encoding:'utf8',timeout:300000,maxBuffer:4*1024*1024,...options});if(r.error)throw Error('Docker command failed: '+extra[0]+' ('+r.error.code+')');return r;}
function must(extra){const r=run(extra,{stdio:'inherit'});if(r.status!==0)throw Error('Docker operation failed: '+extra[0]);}
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const input=read('integrity.mjs')+'\n'+read('common.mjs')+'\n'+read(mode+'-entry.mjs');
let created=false,report=null,cleanup='NOT_REQUIRED';const db=assertTemporary('erp_drill_'+randomBytes(8).toString('hex'));
try{
 if(mode==='drill'){
  must(['exec','-T','postgres','createdb','-U','enterprisex',db]);created=true;cleanup='PENDING';
 }
 const extra=['exec','-T',...(mode==='drill'?['-e','ERP_DRILL_DB='+db]:[]),'api','node','--input-type=module'];
 const result=run(extra,{input});
 const lines=(result.stdout||'').split(/\r?\n/);const marker=lines.findLast(l=>l.startsWith('ERP_REPORT '));
 if(marker)report=JSON.parse(marker.slice(11));
 else report={status:'NOT_CONFIRMED',reason:'Container did not return a report; inspect API and database status.'};
 // Avoid copying raw provider errors or connection strings into the evidence report.
 if(result.status!==0&&report.status==='PASS')report.status='FAIL';
 if(result.status!==0&&!marker)console.error('Container execution failed; check service logs locally.');
} catch(e){report={status:'NOT_CONFIRMED',reason:e.message};}
finally{
 if(created){try{must(['exec','-T','postgres','dropdb','-U','enterprisex',db]);cleanup='PASS';}catch{cleanup='FAIL';console.error('Temporary database cleanup failed: '+db);}}
 if(!report)report={status:'NOT_CONFIRMED'};
 report={...report,mode,recordedAt:new Date().toISOString(),temporaryDatabaseCleanup:cleanup};if(cleanup==='FAIL')report.status='FAIL';
 mkdirSync('artifacts/phase8',{recursive:true});const file=`artifacts/phase8/${mode}-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;writeFileSync(file,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));console.log('Evidence: '+file);if(report.status!=='PASS')process.exitCode=1;
}
