import { domainInfo } from './domain.mjs';

const invalid = '올바른 URL 형식으로 입력해 주세요.';
const unsupported = 'HTTP 또는 HTTPS 주소만 분석할 수 있습니다.';
const shorteners = new Set(['bit.ly','t.co','tinyurl.com','is.gd','cutt.ly','ow.ly','vo.la','han.gl','rebrand.ly']);
// Illustrative, limited brand list. Not an ownership or reputation database.
const brands = {
  google: ['google.com','google.co.kr','googleusercontent.com'],
  naver: ['naver.com','naver.net','naver.me'],
  kakao: ['kakao.com','kakao.co.kr'],
  microsoft: ['microsoft.com','microsoftonline.com'],
  apple: ['apple.com','icloud.com'],
  toss: ['toss.im','tossbank.com'],
  paypal: ['paypal.com']
};
export const thresholds = { caution: 25, danger: 55 };
const caps = { transport: 20, host: 20, disguise: 35, text: 13 };

export function analyze(input) {
  if (typeof input !== 'string') return { error: invalid };
  const value = input.trim();
  if (!value) return { error: 'URL을 입력해 주세요.' };
  if (value.length > 2048) return { error: 'URL은 최대 2,048자까지 입력할 수 있습니다.' };
  if (/[\s\\\u0000-\u001f\u007f]/u.test(value)) return { error: invalid };
  const scheme = value.match(/^([a-z][a-z\d+.-]*):/iu);
  if (!scheme) return { error: invalid };
  if (!/^https?$/iu.test(scheme[1])) return { error: unsupported };
  if (!/^https?:\/\/[^/?#]/iu.test(value)) return { error: invalid };
  let url;
  try { url = new URL(value); } catch { return { error: invalid }; }
  const domain = domainInfo(url.hostname);
  const authority = value.match(/^https?:\/\/([^/?#]+)/i)[1];
  const brand = Object.keys(brands).find(name =>
    !domain.ip && domain.host.split(/[.-]/).includes(name) &&
    !brands[name].some(allowed => domain.host === allowed || domain.host.endsWith('.' + allowed)));
  const rule = (title, reason, weight, group, hit) => ({title, reason, weight, group, hit: Boolean(hit)});
  const rules = [
    rule('HTTP 연결','암호화되지 않은 HTTP 연결입니다.',15,'transport',url.protocol==='http:'),
    rule('비표준 포트','일반 HTTP/HTTPS 기본 포트가 아닙니다. 정상 서비스일 수도 있습니다.',5,'transport',url.port),
    rule('IP 주소','도메인 대신 IP 주소를 사용합니다.',20,'host',domain.ip),
    rule('많은 서브도메인','등록 가능 도메인 기준 서브도메인이 3개 이상입니다.',8,'host',domain.subdomains.length>=3),
    rule('국제화 도메인','Punycode 국제화 도메인입니다. 정상 다국어 주소도 포함됩니다.',8,'host',domain.host.split('.').some(label=>label.startsWith('xn--'))),
    rule('사용자 정보 구문','주소의 호스트 앞에 @ 사용자 정보 구문이 포함되어 있습니다.',35,'disguise',authority.includes('@')),
    rule('브랜드 이름 불일치','일부 브랜드 이름이 공식 주소 예시 목록과 다른 호스트에 나타납니다. 제휴·정상 사이트도 해당할 수 있습니다.',20,'disguise',brand),
    rule('단축 URL','알려진 단축 서비스 주소입니다. 최종 목적지는 검사하지 않았습니다.',10,'disguise',shorteners.has(domain.host)),
    rule('긴 URL','전체 길이가 100자를 초과합니다. 정상 주소에서도 흔합니다.',4,'text',value.length>100),
    rule('반복 인코딩','경로 또는 쿼리의 퍼센트 인코딩이 5회 이상입니다.',5,'text',((url.pathname+url.search).match(/%[0-9a-f]{2}/gi)||[]).length>=5),
    rule('인코딩된 호스트','원본 호스트 또는 사용자 정보 구문에 퍼센트 인코딩이 있습니다.',12,'disguise',/%[0-9a-f]{2}/i.test(authority)),
    rule('민감 요청 키워드','경로 또는 쿼리에 로그인·인증·비밀번호 관련 단어가 있습니다. 정상 로그인에도 사용됩니다.',4,'text',/(?:^|[^a-z])(?:login|verify|password|signin|otp|account|secure)(?:[^a-z]|$)/i.test(url.pathname+url.search))
  ];
  const groupScores = {};
  for (const [group, cap] of Object.entries(caps)) {
    groupScores[group] = Math.min(cap, rules.filter(r=>r.group===group && r.hit).reduce((sum,r)=>sum+r.weight,0));
  }
  const rawScore = Object.values(groupScores).reduce((sum,n)=>sum+n,0);
  const score = Math.round(100 * rawScore / Object.values(caps).reduce((sum,n)=>sum+n,0));
  const level = score >= thresholds.danger ? 'danger' : score >= thresholds.caution ? 'caution' : 'safe';
  return { value, url, domain, rules, score, level, groupScores, rawScore, brand: brand || null };
}
