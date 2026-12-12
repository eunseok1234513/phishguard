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

function clearResult() {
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
  byId('rules').replaceChildren(...rules.map(rule => {
    const item = element('div', '', 'rule ' + (rule.hit ? level : ''));
    const heading = element('div', '', 'section-top');
    heading.append(element('h4', rule.title), element('strong', rule.hit ? '탐지 · ' + rule.weight + '점 후보' : '미탐지 · 0점'));
    heading.firstChild.style.margin = '0';
    item.append(heading, element('p', rule.reason + ' 기본 가중치 ' + rule.weight + '점'));
    return item;
  }));
  const detected = rules.filter(rule => rule.hit).map(rule => rule.reason);
  byId('summary').textContent = detected.length
    ? '탐지된 의심 요소: ' + detected.join(' ')
    : '검사 항목에서 의심 패턴이 발견되지 않았습니다. 분석 결과는 실제 안전성을 보장하지 않습니다.';
  advice.className = 'advice ' + level;
  advice.textContent = level === 'safe' && detected.length
    ? '검사한 URL에서 위험 점수가 낮게 나왔습니다. 다만 실제 안전성을 보장하지는 않습니다.'
    : guidance;
  results.hidden = false;
  byId('result-title').focus();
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
