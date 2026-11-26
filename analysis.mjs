const invalid = '올바른 URL 형식으로 입력해 주세요.';
const unsupported = 'HTTP 또는 HTTPS 주소만 분석할 수 있습니다.';

export function analyze(input) {
  const value = input.trim();
  if (!value) return { error: 'URL을 입력해 주세요.' };
  if (value.length > 2048) return { error: 'URL은 최대 2,048자까지 입력할 수 있습니다.' };
  if (/[\s\\\u0000-\u001f\u007f]/u.test(value)) return { error: invalid };
  const scheme = value.match(/^([a-z][a-z\d+.-]*):/iu);
  if (!scheme) return { error: invalid };
  if (!/^https?$/iu.test(scheme[1])) return { error: unsupported };
  if (!/^https?:\/\/[^/?#]/iu.test(value)) return { error: invalid };
  let url;
  try {
    url = new URL(value);
  } catch {
    return { error: invalid };
  }
  const rules = [
    { title: '프로토콜 검사', reason: 'HTTPS 대신 HTTP를 사용합니다.', weight: 20, hit: url.protocol === 'http:' },
    { title: '호스트 검사', reason: '도메인 이름 대신 IPv4 주소를 사용합니다.', weight: 25, hit: /^(?:\d{1,3}\.){3}\d{1,3}$/u.test(url.hostname) },
    { title: 'URL 길이 검사', reason: '전체 URL 길이가 100자를 초과합니다.', weight: 10, hit: value.length > 100 }
  ];
  const score = rules.reduce((sum, rule) => sum + (rule.hit ? rule.weight : 0), 0);
  const level = score >= 40 ? 'danger' : score >= 20 ? 'caution' : 'safe';
  return { value, url, rules, score, level };
}
