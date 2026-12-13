import {createApp} from './app.js';
import {config} from './config.js';
import {connect} from './modules/data/db.js';
const pool=connect(config.databaseUrl);pool.on('error',()=>console.error('Database connection lost'));
if(process.env.NODE_ENV==='production'&&!config.secureCookies)throw new Error('Production requires HTTPS cookies');
const server=createApp(config,{pool}).listen(config.port,config.host,()=>console.log(`EnterpriseX API: http://${config.host}:${config.port}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{await pool.end();process.exit(0);}));
