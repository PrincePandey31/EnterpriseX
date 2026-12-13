import type { NextConfig } from 'next';
import path from 'node:path';
const config: NextConfig = { ...(process.env.CONTAINER_BUILD==='true' ? {output:'standalone',outputFileTracingRoot:path.resolve(process.cwd(),'../..')} : {}), async rewrites() { const origin=process.env.API_ORIGIN || 'http://127.0.0.1:5000'; return [{source:'/api/v1/:path*',destination:`${origin}/api/v1/:path*`}]; } };
export default config;
