import {lookup} from '../server/lookup.mjs';
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST') {res.setHeader('Allow','POST');return res.status(405).json({status:'invalid'});}
  const origin=req.headers.origin;
  const host=req.headers.host;
  if(typeof origin!=='string'||typeof host!=='string'||origin!=='https://'+host || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')) return res.status(403).json({status:'invalid'});
  if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json')) return res.status(415).json({status:'invalid'});
  if(Number(req.headers['content-length'])>16384) return res.status(413).json({status:'invalid'});
  let body=req.body;
  if(typeof body==='string'){try{body=JSON.parse(body)}catch{return res.status(400).json({status:'invalid'})}}
  if(!body || body.consent!==true || typeof body.url!=='string' || body.url.length>2048 || Object.keys(body).length!==2) return res.status(400).json({status:'invalid'});
  const answer=await lookup(body.url);
  const code={invalid:400,limited:429,unavailable:503}[answer.status]||200;
  return res.status(code).json(answer);
}
