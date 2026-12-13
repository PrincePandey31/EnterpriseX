import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';
export const metadata:Metadata={title:'EnterpriseX | ERP Workspace',description:'Integrated enterprise operations dashboard'};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body><Providers>{children}</Providers></body></html>}
