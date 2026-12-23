import {lstatSync,readdirSync,mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
const pages='index about contact delivery domain faq guide how https method privacy qr terms token 404'.split(' ').map(name=>name+'.html');
const assets='style.css analysis.mjs app.mjs domain.mjs public-suffix-data.mjs copy.js PUBLIC-SUFFIX-LICENSE.md _headers'.split(' ');
const id=(process.env.GA4_ID||'').trim();
if(id && !/^G-[A-Z0-9]{6,20}$/.test(id)) throw Error('GA4_ID must be a G- measurement ID');
assets.push('analytics.js','analytics.css');
const policy = text => text.replace("connect-src 'self'", "script-src 'self' https://www.googletagmanager.com; img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com");
const allowed=new Set([...pages,...assets,'robots.txt','sitemap.xml']);
const origin='https://phishguard.toolnori.com';
const publicPages=pages.filter(file=>file!=='404.html');
const urlFor=file=>origin+(file==='index.html'?'/':'/'+file.slice(0,-5));
mkdirSync('cf-public',{recursive:true});
if(!lstatSync('cf-public').isDirectory()) throw Error('Invalid output directory');
for(const file of readdirSync('cf-public')){
 if(!allowed.has(file)||!lstatSync('cf-public/'+file).isFile()) throw Error('Unexpected output file. Inspect cf-public before rebuilding.');
}
for(const file of [...pages,...assets]) if(!lstatSync(file).isFile()) throw Error('Expected regular file: '+file);
for(const file of pages){
 let html=readFileSync(file,'utf8').replace('>v0.4.1<','>v0.4.2<');
 if(publicPages.includes(file) && !html.includes('rel="canonical"')){
   html=html.replace('</head>',`<link rel="canonical" href="${urlFor(file)}"></head>`);
 }
 if(file==='privacy.html') html=html.replace('호스팅 서비스 Vercel이','호스팅 서비스 Cloudflare가').replace('https://vercel.com/legal/privacy-policy','https://www.cloudflare.com/privacypolicy/').replace('Vercel 개인정보 안내','Cloudflare 개인정보 안내');
 if(id && file!=='404.html'){
   const page=file==='contact.html'?'':file==='index.html'?'/':'/'+file.slice(0,-5);
   if(!html.includes('</header>')||!html.includes('</footer>'))throw Error('Missing layout '+file);
   if(file==='privacy.html'){
     const prior='현재 앱에는 광고 및 방문 분석 스크립트가 없습니다.';
     if(!html.includes(prior))throw Error('Review privacy notice before enabling GA4');
     html=html.replace(prior,'광고 스크립트는 없습니다. 방문 통계에 동의하면 Google Analytics 4가 페이지 조회와 참여 시간 등을 측정합니다. Google에 공개 페이지 주소와 제목, 기기·브라우저 정보, 쿠키 식별자 등이 전달되며 통신 중 IP 주소가 처리됩니다. 통계 쿠키의 설정 기간은 30일이며, 선택은 이 브라우저의 로컬 저장소에 변경 또는 삭제 전까지 남습니다. 하단 방문 통계 설정에서 동의를 철회하면 이 사이트의 통계 쿠키를 삭제하고 이후 수집을 멈춥니다. 기존에 전송한 통계는 소급 삭제되지 않습니다. <a href="https://policies.google.com/technologies/partner-sites">Google의 정보 처리 안내</a>');
   }
   html=policy(html).replace('</head>','<link rel="stylesheet" href="/analytics.css"></head>')
     .replace('</header>',`</header><aside class="wrap" hidden id="pg-metrics" aria-label="선택적 방문 통계"><p>페이지 조회와 이용 시간 측정을 위해 Google Analytics 쿠키를 사용해도 될까요? 거절해도 모든 도구를 쓸 수 있어요. 하단에서 변경할 수 있어요.</p><button type="button" data-no>거절</button><button type="button" data-yes>동의</button><a href="/privacy.html">개인정보 안내</a></aside>`)
     .replace('</nav><p>©','<button id="pg-options" hidden type="button">방문 통계 설정</button></nav><p>©')
     .replace('</body>',`<script src="/analytics.js" data-id="${id}" data-page="${page}"></script></body>`);
   if(!html.includes('id="pg-options"')||!html.includes('src="/analytics.js"'))throw Error('Missing analytics controls '+file);
 }
 writeFileSync('cf-public/'+file,html);
}
for(const file of assets) copyFileSync(file,'cf-public/'+file);
if(id)writeFileSync('cf-public/_headers',policy(readFileSync('_headers','utf8')));

writeFileSync('cf-public/robots.txt',`User-agent: *
Disallow: /api/
Sitemap: ${origin}/sitemap.xml
`);
writeFileSync('cf-public/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${publicPages.map(file=>`  <url><loc>${urlFor(file)}</loc></url>`).join('\n')}
</urlset>
`);
