import {spawnSync} from 'node:child_process';
const r=spawnSync('docker',['compose','--env-file','.env.phase2','-f','compose.yml','-f','compose.phase7.yml','exec','-T','api','node','apps/backend/src/modules/ops/status.js'],{stdio:'inherit'});process.exitCode=r.status??1;
