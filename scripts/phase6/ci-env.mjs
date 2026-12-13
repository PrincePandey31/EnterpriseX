import {randomBytes} from 'node:crypto';
import {existsSync,writeFileSync} from 'node:fs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.CI!=='true')throw Error('Only for disposable GitHub-hosted CI');
const paths=['.env.phase2','apps/backend/.env','services/erp-processing/.env'];if(paths.some(existsSync))throw Error('Refusing to overwrite environment files');
const secret=()=>randomBytes(24).toString('hex');const db=secret(),jwt=secret(),token=secret(),password=secret();for(const value of [db,jwt,token,password])console.log(`::add-mask::${value}`);
writeFileSync(paths[0],`ERP_DB_PASSWORD=${db}\nERP_AI_PROVIDER=mock\nERP_EMBED_PROVIDER=mock\nERP_HOSTED_RETRIEVAL=false\n`,{mode:0o600});
writeFileSync(paths[1],`NODE_ENV=development\nDATABASE_URL=postgresql://enterprisex:${db}@127.0.0.1:5546/enterprisex\nJWT_SECRET=${jwt}\nDEMO_PASSWORD=${password}\nWEB_ORIGIN=http://localhost:8080\nPROCESSING_TOKEN=${token}\nAI_ENABLED=true\nAI_PROVIDER=mock\nHOSTED_RETRIEVAL=false\n`,{mode:0o600});
writeFileSync(paths[2],`PROCESSING_TOKEN=${token}\nEMBED_PROVIDER=mock\n`,{mode:0o600});
