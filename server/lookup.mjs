import { analyze } from '../analysis.mjs';

const TYPES = ['SOCIAL_ENGINEERING','MALWARE','UNWANTED_SOFTWARE'];
const SCRIPT = "local n=tonumber(redis.call('GET',KEYS[1]) or '0'); if n>=tonumber(ARGV[1]) then return 0 end; redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],172800); return 1";
const result = (status, extra={}) => ({status,...extra});
export async function lookup(input, {env=process.env, fetcher=fetch, now=new Date()}={}) {
  const a=analyze(input);
  if(a.error || a.url.username || a.url.password || /^https?:\/\/[^/?#]*@/i.test(a.value)) return result('invalid');
  // Only fixed diagnostic codes and numeric status codes go to the Worker console.
  let stage='CONFIG';
  function fail(code, status){
    console.warn('PG_CHECK '+code+(Number.isInteger(status)?'_'+status:''));
    return result('unavailable');
  }
  const read=k=>String(env[k]??'').trim();
  if(read('WEB_RISK_ENABLED')!=='true') return fail('CONFIG_ENABLED');
  const key=read('WEB_RISK_API_KEY'),token=read('UPSTASH_REDIS_REST_TOKEN');
  if(!key || /["'\s]/.test(key)) return fail('CONFIG_KEY');
  if(!token || /["'\s]/.test(token)) return fail('CONFIG_TOKEN');
  const limit=Number(read('WEB_RISK_DAILY_LIMIT') || '100');
  if(!Number.isInteger(limit)||limit<1||limit>3000) return fail('CONFIG_LIMIT');
  try {
    stage='CONFIG_REDIS_URL';
    const redis=new URL(read('UPSTASH_REDIS_REST_URL'));
    if(redis.protocol!=='https:' || redis.username || redis.password || redis.pathname!=='/' || redis.search || redis.hash) return fail(stage);
    stage='REDIS_REQUEST';
    const budget=await fetcher(redis.href,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',SCRIPT,1,'phishguard:webrisk:daily:'+now.toISOString().slice(0,10),limit]),signal:AbortSignal.timeout(5000),redirect:'manual'});
    if(!budget.ok) return fail('REDIS_HTTP',budget.status);
    stage='REDIS_RESPONSE';
    const b=await budget.json();
    if(b.result===0) return result('limited');
    if(b.result!==1) return fail(stage);
    stage='GOOGLE_REQUEST';
    // Only the fixed Google endpoint is contacted, never the user-supplied URL.
    const endpoint=new URL('https://webrisk.googleapis.com/v1/uris:search');
    const target=new URL(a.url.href); target.hash='';
    endpoint.searchParams.set('uri',target.href);
    for(const type of TYPES) endpoint.searchParams.append('threatTypes',type);
    endpoint.searchParams.set('key',key);
    const response=await fetcher(endpoint.href,{signal:AbortSignal.timeout(7000),redirect:'manual'});
    if(!response.ok) return fail('GOOGLE_HTTP',response.status);
    stage='GOOGLE_RESPONSE';
    const data=await response.json();
    if(!data || typeof data!=='object' || Array.isArray(data)) return fail(stage);
    if(!data.threat) return Object.keys(data).length===0 ? result('not-listed') : fail(stage);
    const types=data.threat.threatTypes;
    if(!Array.isArray(types)||!types.length||!types.every(t=>TYPES.includes(t))) return fail(stage);
    return result('listed',{types});
  } catch { return fail(stage); }
}
