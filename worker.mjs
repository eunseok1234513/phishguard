import {lookup} from './server/lookup.mjs';
export async function handle(req, env, check=lookup) {
 const url=new URL(req.url);
 const reply=(status,code,headers={})=>Response.json(typeof status==='string'?{status}:status,{status:code,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'" ,...headers}});
 if(url.pathname!=='/api/check'||url.search) return reply('invalid',404);
 if(req.method!=='POST') return reply('invalid',405,{Allow:'POST'});
 const h=req.headers;
 if(url.protocol!=='https:'||h.get('origin')!==url.origin||(h.has('sec-fetch-site')&&h.get('sec-fetch-site')!=='same-origin')) return reply('invalid',403);
 if(h.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') return reply('invalid',415);
 if(Number(h.get('content-length'))>16384) return reply('invalid',413);
 let body;
 try{
   const reader=req.body.getReader(), bytes=new Uint8Array(16384);
   let n=0;
   while(true){
     const {value,done}=await reader.read();
     if(done) break;
     if(n+value.length>bytes.length){reader.cancel().catch(()=>{});return reply('invalid',413);}
     bytes.set(value,n); n+=value.length;
   }
   body=JSON.parse(new TextDecoder().decode(bytes.subarray(0,n)));
 }catch{return reply('invalid',400);}
 if(body?.consent!==true||typeof body.url!=='string'||body.url.length>2048||Object.keys(body).length!==2) return reply('invalid',400);
 // Cloudflare supplies the client address. Keep it out of Redis and app logs.
 const ip=h.get('CF-Connecting-IP');
 if(!ip || !env.CHECK_LIMIT?.limit){
   console.warn('PG_CHECK RATE_CONFIG');
   return reply('unavailable',503);
 }
 try{
   const decision=await env.CHECK_LIMIT.limit({key:'pg042:'+ip});
   if(decision?.success===false) return reply('rate-limited',429,{'Retry-After':'60'});
   if(decision?.success!==true) throw new Error();
 }catch{
   console.warn('PG_CHECK RATE_ERROR');
   return reply('unavailable',503);
 }
 try{
   const answer=await check(body.url,{env});
   return reply(answer,({invalid:400,limited:429,unavailable:503})[answer.status]||200);
 }catch{return reply('unavailable',503);}
}
export default {fetch(request,env){return handle(request,env)}};
