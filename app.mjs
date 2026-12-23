import { analyze } from './analysis.mjs';

const byId = id => document.getElementById(id);
const input = byId('url');
const results = byId('results');
const advice = byId('advice');
const emptyAdvice = advice.textContent;
const samples = {
  safe: 'https://example.com/',
  caution: 'http://192.0.2.10/',
  danger: 'http://demo@192.0.2.10:8080/verify/' + 'training-example-'.repeat(5)
};
const levels = {
  safe: ['낮은 패턴 위험', '검사한 URL 구조에서 의심 패턴이 발견되지 않았습니다. 다만 실제 안전성을 보장하지는 않습니다.'],
  caution: ['주의 필요', 'URL에서 주의할 특징이 발견되었습니다. 공식 웹사이트 주소와 비교해 주세요.'],
  danger: ['높은 패턴 위험', '여러 의심스러운 특징이 발견되었습니다. 링크 접속과 개인정보 입력을 자제하고 공식 홈페이지를 직접 이용해 주세요.']
};

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

let lookupController;
let lookupUrl;
let lookupGeneration = 0;
const consent = byId('lookup-consent');
const lookupButton = byId('lookup-button');
const lookupStatus = byId('lookup-status');
function resetLookup() {
  lookupGeneration++;
  lookupController?.abort();
  lookupController = undefined;
  lookupUrl = undefined;
  consent.checked = false;
  lookupButton.disabled = true;
  lookupStatus.className = 'advice';
  lookupStatus.textContent = '조회하지 않음';
}
function clearResult() {
  resetLookup();
  results.hidden = true;
  advice.className = 'advice';
  advice.textContent = emptyAdvice;
}

function updateInput() {
  byId('count').textContent = input.value.trim().length.toLocaleString('ko-KR') + ' / 2,048';
  byId('clear').hidden = !input.value;
  byId('error').textContent = '';
  input.removeAttribute('aria-invalid');
  clearResult();
}

function showResult({value, url, domain, rules, score, level}) {
  const [label, guidance] = levels[level];
  const scoreBox = byId('score-box');
  scoreBox.className = 'score-box ' + level;
  byId('score').textContent = score;
  byId('level').textContent = label;
  const meter = scoreBox.querySelector('[role="meter"]');
  meter.setAttribute('aria-valuenow', score);
  meter.style.setProperty('--score', score + '%');

  const tokens = [
    ['프로토콜', url.protocol.slice(0, -1)],
    ['호스트', url.hostname],
    ['등록 가능 도메인', domain.registered || '해당 없음'],
    ['서브도메인', domain.subdomains.join('.') || '없음'],
    ['포트', url.port || '기본 포트'],
    ['경로', url.pathname],
    ['전체 길이', value.length.toLocaleString('ko-KR') + '자']
  ];
  byId('tokens').replaceChildren(...tokens.map(([name, content]) => {
    const item = element('div', '');
    item.append(element('dt', name), element('dd', content));
    return item;
  }));
  byId('rules').replaceChildren(...[...rules].sort((a,b)=>Number(b.hit)-Number(a.hit)).map(rule => {
    const item = element('div', '', 'rule ' + (rule.hit ? level : ''));
    const heading = element('div', '', 'section-top');
    heading.append(element('h4', rule.title), element('strong', rule.hit ? '탐지 · 가중치 '+rule.weight : '미탐지'));
    heading.firstChild.style.margin = '0';
    item.append(heading, element('p', rule.hit ? rule.reason : '이 조건에 해당하지 않습니다.'));
    return item;
  }));
  const detected = rules.filter(rule => rule.hit).map(rule => rule.reason);
  advice.className = 'advice ' + level;
  advice.textContent = level === 'safe' && detected.length
    ? '검사한 URL에서 위험 점수가 낮게 나왔습니다. 다만 실제 안전성을 보장하지는 않습니다.'
    : guidance;
  lookupUrl = new URL(url.href);
  lookupUrl.hash = '';
  if (url.username || url.password || /^https?:\/\/[^/?#]*@/i.test(value)) {
    lookupUrl = undefined;
    lookupStatus.textContent = '사용자 정보가 포함된 주소는 외부 조회하지 않습니다.';
  } else if (lookupUrl.href.length > 2048) {
    lookupUrl = undefined;
    lookupStatus.textContent = '변환된 URL 길이가 외부 조회 한도를 초과합니다.';
  }
  consent.disabled = !lookupUrl;
  byId('checks').open = false;
  byId('check-label').textContent = '검사 상세 · '+rules.length+'개 중 '+detected.length+'개 탐지';
  byId('summary').textContent = detected.length ? '확인할 특징 · '+rules.filter(r=>r.hit).map(r=>r.title).join(' / ') : '12개 검사에서 의심 패턴이 발견되지 않았어요. 실제 안전성을 보장하지는 않아요.';
  results.hidden = false;
  results.scrollIntoView({block:'start'});
  byId('result-title').focus({preventScroll:true});
}

input.addEventListener('input', updateInput);
byId('form').addEventListener('submit', event => {
  event.preventDefault();
  updateInput();
  try {
    const result = analyze(input.value);
    if (result.error) {
      byId('error').textContent = result.error;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    showResult(result);
  } catch {
    clearResult();
    byId('error').textContent = '분석 중 오류가 발생했습니다. 다시 시도해 주세요.';
  }
});
document.querySelectorAll('[data-sample]').forEach(button => button.addEventListener('click', () => {
  input.value = samples[button.dataset.sample];
  byId('form').requestSubmit();
}));
function reset() {
  input.value = '';
  updateInput();
  input.focus();
}
byId('clear').addEventListener('click', reset);
byId('reset').addEventListener('click', reset);


consent.addEventListener('change', () => {
  lookupButton.disabled = !consent.checked || !lookupUrl || !!lookupController;
});
lookupButton.addEventListener('click', async () => {
  if (!consent.checked || !lookupUrl || lookupController) return;
  const generation = lookupGeneration;
  const controller = new AbortController();
  lookupController = controller;
  lookupButton.disabled = true;
  lookupStatus.className = 'advice';
  lookupStatus.textContent = '위협 목록 조회 중…';
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('/api/check', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:lookupUrl.href,consent:true}),signal:controller.signal,cache:'no-store'});
    const data = await response.json();
    if (generation !== lookupGeneration) return;
    const labels={SOCIAL_ENGINEERING:'피싱·사회공학',MALWARE:'악성코드',UNWANTED_SOFTWARE:'원치 않는 소프트웨어'};
    if(response.ok && data.status==='listed' && Array.isArray(data.types)){
      lookupStatus.className='advice danger';
      lookupStatus.textContent='Google 위협 목록에 등록됨: '+data.types.map(t=>labels[t]||'기타 위협').join(', ')+'. 접속하지 말고 공식 채널을 이용하세요.';
      advice.className='advice danger';
      advice.textContent=lookupStatus.textContent;
      lookupUrl=undefined;
      consent.disabled=true;
    } else if(response.ok && data.status==='not-listed'){
      lookupStatus.className='advice';
      lookupStatus.textContent='조회한 목록에서 발견되지 않음. 실제 안전성을 보장하지 않습니다.';
    } else {
      lookupStatus.className='advice caution';
      lookupStatus.textContent=data.status==='rate-limited'
        ? '같은 네트워크에서 조회 요청이 많아요. 1분 후 다시 시도하세요. 구조 분석은 계속 이용할 수 있어요.'
        : data.status==='limited'?'오늘의 외부 조회 한도에 도달했습니다. 구조 분석은 계속 이용할 수 있습니다.':'외부 조회를 완료하지 못했습니다. 미등록 또는 안전으로 판단할 수 없습니다.';
    }
  } catch {
    if(generation===lookupGeneration){lookupStatus.className='advice caution';lookupStatus.textContent='조회 오류 또는 시간 초과. 구조 분석 결과만 참고하세요.';}
  } finally {
    clearTimeout(timer);
    if(generation===lookupGeneration){lookupController=undefined;lookupButton.disabled=!consent.checked||!lookupUrl;}
  }
});
