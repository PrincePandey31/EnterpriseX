import dotenv from 'dotenv';
import {fileURLToPath} from 'node:url';
dotenv.config({path:fileURLToPath(new URL('../.env',import.meta.url))});
const bounded=(raw,fallback,min,max)=>{const n=Number(raw);return Number.isInteger(n)&&n>=min&&n<=max?n:fallback;};
export const config={port:bounded(process.env.PORT,5000,1,65535),host:process.env.HOST||'127.0.0.1',databaseUrl:process.env.DATABASE_URL,jwtSecret:process.env.JWT_SECRET,webOrigin:process.env.WEB_ORIGIN||'http://localhost:3000',secureCookies:process.env.SECURE_COOKIES==='true',ai:{enabled:process.env.AI_ENABLED!=='false',provider:process.env.AI_PROVIDER||'mock',baseUrl:process.env.AI_BASE_URL||'https://generativelanguage.googleapis.com/v1beta/openai',model:process.env.AI_MODEL||'',key:process.env.AI_API_KEY||'',timeout:bounded(process.env.AI_TIMEOUT_MS,10000,1000,30000),maxTokens:bounded(process.env.AI_MAX_TOKENS,500,100,1000)}};
