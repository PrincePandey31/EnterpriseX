import {createApp} from './app.js';
import {config} from './config.js';
if (!config.demo) { console.error('Phase 1 is local demo only. Set DEMO_MODE=true outside production.'); process.exit(1); }
const server=createApp(config).listen(config.port,config.host,()=>console.log(`EnterpriseX API: http://${config.host}:${config.port}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
