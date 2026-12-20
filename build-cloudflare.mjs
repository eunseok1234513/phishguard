import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
mkdirSync('cf-public',{recursive:true});
for(const name of 'index about contact delivery domain faq guide how https method privacy qr terms token'.split(' ')){
 const file=name+'.html';
 let html=readFileSync(file,'utf8');
 if(name==='privacy') html=html.replace('호스팅 서비스 Vercel','호스팅 서비스 Cloudflare').replace('https://vercel.com/legal/privacy-policy','https://www.cloudflare.com/privacypolicy/').replace('Vercel 개인정보 안내','Cloudflare 개인정보 안내');
 writeFileSync('cf-public/'+file,html);
}
for(const file of 'style.css analysis.mjs app.mjs domain.mjs public-suffix-data.mjs copy.js PUBLIC-SUFFIX-LICENSE.md'.split(' ')) copyFileSync(file,'cf-public/'+file);
