import {lstatSync,readdirSync,mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
const pages='index about contact delivery domain faq guide how https method privacy qr terms token 404'.split(' ').map(name=>name+'.html');
const assets='style.css analysis.mjs app.mjs domain.mjs public-suffix-data.mjs copy.js PUBLIC-SUFFIX-LICENSE.md _headers'.split(' ');
const allowed=new Set([...pages,...assets]);
mkdirSync('cf-public',{recursive:true});
if(!lstatSync('cf-public').isDirectory()) throw Error('Invalid output directory');
for(const file of readdirSync('cf-public')){
 if(!allowed.has(file)||!lstatSync('cf-public/'+file).isFile()) throw Error('Unexpected output file. Inspect cf-public before rebuilding.');
}
for(const file of allowed) if(!lstatSync(file).isFile()) throw Error('Expected regular file: '+file);
for(const file of pages){
 let html=readFileSync(file,'utf8').replace('>v0.4.1<','>v0.4.2<');
 if(file==='privacy.html') html=html.replace('호스팅 서비스 Vercel','호스팅 서비스 Cloudflare').replace('https://vercel.com/legal/privacy-policy','https://www.cloudflare.com/privacypolicy/').replace('Vercel 개인정보 안내','Cloudflare 개인정보 안내');
 writeFileSync('cf-public/'+file,html);
}
for(const file of assets) copyFileSync(file,'cf-public/'+file);
