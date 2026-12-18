import os from 'node:os';
export function diagnosticStatus({version,enabled,sessions,scanning,scanMetrics,quotas,pricing}) {
  const accounts=quotas?.accounts||[];
  return {version,platform:process.platform,architecture:process.arch,logicalCPUs:os.cpus().length,
    systemMemory:{totalMB:Math.round(os.totalmem()/1048576),freeMB:Math.round(os.freemem()/1048576),freeMeaning:'OS free memory; not Windows Available memory or committed memory'},
    backendMemory:{privateMeaning:'not available from Node; native sampling reports private committed bytes',residentMB:Math.round(process.memoryUsage.rss()/1048576)},
    connection:{enabled,attachedPages:sessions.size},scan:{running:scanning,...scanMetrics},
    quota:{accounts:accounts.length,ready:accounts.filter(a=>a.status==='ready').length,errors:accounts.filter(a=>a.status==='error').length,selected:!!quotas?.activeId},
    prices:{status:pricing?.status||'unknown',checkedAt:pricing?.checkedAt||null},
    scope:'No chat text, usage amounts, model IDs, account names, addresses, keys or source paths. Renderer/GPU overhead is not measured by backend CPU.'};
}
