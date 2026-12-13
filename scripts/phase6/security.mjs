import {execFileSync} from 'node:child_process';
import {readFileSync,statSync} from 'node:fs';
const tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);const failures=[];
for(const path of tracked){const name=path.split('/').pop();if((/^\.env(?:\.|$)/.test(name)&&!name.endsWith('.example'))||/(^|\/)(node_modules|\.venv|\.phase-backups|\.npm-cache)(\/|$)/.test(path)||/\.(?:pem|p12|pfx|key)$/.test(name)){failures.push([path,'unsafe tracked path']);continue;}
 if(!/\.(?:js|mjs|ts|tsx|json|md|txt|ya?ml|py|ps1|sql|env|example)$/i.test(name))continue;
 try{if(statSync(path).size>5_000_000)continue;const content=readFileSync(path,'utf8');if(/AIza[0-9A-Za-z_-]{35}|AQ\.[0-9A-Za-z_-]{35,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9_]{30,}/.test(content))failures.push([path,'possible credential']);}catch{failures.push([path,'cannot inspect']);}
}
for(const [p,reason] of failures)console.error(`${p}: ${reason}`);console.log(`Tracked-file heuristic scan: ${tracked.length} paths; ${failures.length} findings`);if(failures.length)process.exitCode=1;
