export const temporaryPattern=/^erp_drill_[0-9a-f]{16}$/;
export function assertTemporary(name){if(!temporaryPattern.test(name))throw Error('Refusing non-drill database');return name;}
export function replaceDatabase(raw,name){assertTemporary(name);const url=new URL(raw);if(!['postgres:','postgresql:'].includes(url.protocol)||url.pathname!=='/enterprisex'||url.hostname!=='postgres')throw Error('Unexpected Compose database target');url.pathname='/'+name;return url.toString();}
export function incidentSummary(results){return {status:results.length>0&&results.every(x=>x.status==='PASS')?'PASS':'FAIL',passed:results.filter(x=>x.status==='PASS').length,total:results.length,results};}
