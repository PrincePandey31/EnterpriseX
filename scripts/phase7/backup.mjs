import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,statSync,readFileSync,writeFileSync,createReadStream} from 'node:fs';
import {createHash,randomBytes} from 'node:crypto';
import {resolve,basename} from 'node:path';
const args=['compose','--env-file','.env.phase2','-f','compose.yml','-f','compose.phase7.yml'];
function docker(extra,{quiet=false}={}){const r=spawnSync('docker',[...args,...extra],{encoding:'utf8',maxBuffer:1024*1024,stdio:quiet?'pipe':'inherit'});if(r.error||r.status!==0)throw Error('Docker operation failed: '+extra[0]);return (r.stdout||'').trim();}
const exec=(...cmd)=>docker(['exec','-T','postgres',...cmd]);
const query=(db,sql)=>docker(['exec','-T','postgres','psql','-X','-v','ON_ERROR_STOP=1','-U','enterprisex','-d',db,'-Atc',sql],{quiet:true});
async function sha(file){const h=createHash('sha256');for await(const b of createReadStream(file))h.update(b);return h.digest('hex');}
const token=randomBytes(8).toString('hex'), remote='/tmp/enterprisex-'+token+'.dump';
if(!existsSync('.env.phase2'))throw Error('Run from EnterpriseX root');
const action=process.argv[2];
if(action==='backup'){
 const folder=resolve(process.argv[3]||'backups');mkdirSync(folder,{recursive:true});const file=resolve(folder,'enterprisex-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+token+'.dump');
 try{exec('pg_dump','-U','enterprisex','-d','enterprisex','-Fc','--no-owner','--no-privileges','-f',remote);docker(['cp','postgres:'+remote,file]);if(!statSync(file).size)throw Error('Empty backup');writeFileSync(file+'.sha256',(await sha(file))+'\n',{flag:'wx'});console.log('Backup: '+file);console.log('SHA-256 sidecar written. Store securely; contains database records and password hashes.');}finally{try{exec('rm','-f',remote);}catch{}}
}else if(action==='verify'){
 const file=resolve(process.argv[3]||'');if(!process.argv[3]||!existsSync(file+'.sha256')||!statSync(file).isFile())throw Error('Supply a backup file with its .sha256 sidecar');if(await sha(file)!==readFileSync(file+'.sha256','utf8').trim())throw Error('Backup checksum mismatch');
 const db='erp_restore_'+token;let created=false;
 try{docker(['cp',file,'postgres:'+remote]);exec('pg_restore','--list',remote);exec('createdb','-U','enterprisex',db);created=true;exec('pg_restore','-U','enterprisex','-d',db,'--exit-on-error','--no-owner','--no-privileges',remote);
 const migrations=query(db,'SELECT count(*) FROM schema_migrations');const orgs=query(db,'SELECT count(*) FROM organizations');const bad=query(db,`SELECT count(*) FROM (SELECT j.org_id,j.id FROM journal_entries j LEFT JOIN journal_lines l ON l.org_id=j.org_id AND l.journal_id=j.id WHERE j.status='POSTED' GROUP BY j.org_id,j.id HAVING count(l.id)<2 OR COALESCE(sum(l.debit),0)<>COALESCE(sum(l.credit),0) OR COALESCE(sum(l.debit),0)=0) x`);const negative=query(db,`SELECT count(*) FROM (SELECT 1 FROM stock_movements GROUP BY org_id,warehouse_id,product_id HAVING sum(quantity_delta)<0 OR sum(value_delta_minor)<0) x`);const vector=query(db,"SELECT count(*) FROM pg_extension WHERE extname='vector'");
 const report={backup:basename(file),migrations:Number(migrations),organizations:Number(orgs),unbalancedJournals:Number(bad),negativeStockGroups:Number(negative),vectorExtension:vector==='1'};console.log(JSON.stringify(report,null,2));if(Number(migrations)<4||bad!=='0'||negative!=='0'||vector!=='1')throw Error('Restore validation failed');console.log('Restore drill passed; live database untouched.');
 }finally{try{if(created)exec('dropdb','-U','enterprisex',db);}finally{try{exec('rm','-f',remote);}catch{}}}
}else throw Error('Use backup [directory] or verify <backup.dump>');
