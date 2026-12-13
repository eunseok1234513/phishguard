import { analyze } from '../analysis.mjs';

const TYPES = ['SOCIAL_ENGINEERING','MALWARE','UNWANTED_SOFTWARE'];
const SCRIPT = "local n=tonumber(redis.call('GET',KEYS[1]) or '0'); if n>=tonumber(ARGV[1]) then return 0 end; redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],172800); return 1";
const result = (status, extra={}) => ({status,...extra});
export async function lookup(input, {env=process.env, fetcher=fetch, now=new Date()}={}) {
  const a=analyze(input);
  if(a.error || a.url.username || a.url.password || /^https?:\/\/[^/?#]*@/i.test(a.value)) return result('invalid');
  if(env.WEB_RISK_ENABLED!=='true' || !env.WEB_RISK_API_KEY || !env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return result('unavailable');
  const limit=Number(env.WEB_RISK_DAILY_LIMIT || '100');
  if(!Number.isInteger(limit)||limit<1||limit>3000) return result('unavailable');
  try {
    const redis=new URL(env.UPSTASH_REDIS_REST_URL);
    if(redis.protocol!=='https:' || redis.username || redis.password) return result('unavailable');
    const budget=await fetcher(redis.href,{method:'POST',headers:{Authorization:'Bearer '+env.UPSTASH_REDIS_REST_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',SCRIPT,1,'phishguard:webrisk:daily:'+now.toISOString().slice(0,10),limit]),signal:AbortSignal.timeout(5000),redirect:'error'});
    if(!budget.ok) return result('unavailable');
    const b=await budget.json();
    if(b.result===0) return result('limited');
    if(b.result!==1) return result('unavailable');
    // Only the fixed Google endpoint is contacted, never the user-supplied URL.
    const endpoint=new URL('https://webrisk.googleapis.com/v1/uris:search');
    const target=new URL(a.url.href); target.hash='';
    endpoint.searchParams.set('uri',target.href);
    for(const type of TYPES) endpoint.searchParams.append('threatTypes',type);
    endpoint.searchParams.set('key',env.WEB_RISK_API_KEY);
    const response=await fetcher(endpoint.href,{signal:AbortSignal.timeout(7000),redirect:'error'});
    if(!response.ok) return result('unavailable');
    const data=await response.json();
    if(!data || typeof data!=='object' || Array.isArray(data)) return result('unavailable');
    if(!data.threat) return Object.keys(data).length===0 ? result('not-listed') : result('unavailable');
    const types=data.threat.threatTypes;
    if(!Array.isArray(types)||!types.length||!types.every(t=>TYPES.includes(t))) return result('unavailable');
    return result('listed',{types});
  } catch { return result('unavailable'); }
}
