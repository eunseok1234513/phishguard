# PhishGuard v0.4.1

과제용 v0.1을 기반으로 만든 브라우저 내부 URL 구조 분석 도구입니다. v0.4에서는 모바일 화면을 개선하고 구조 점수와 Google 위협 목록 결과를 구분했습니다. v0.3에서 업데이트할 때 index.html, app.mjs, style.css를 함께 교체하세요. 기본 구조 분석은 외부 연결 없이 실행됩니다. 별도 동의 조회는 아래 v0.3 설명을 따르며, URL 방문 또는 단축 URL 해제는 수행하지 않습니다.

## 실행
- 폴더 전체를 정적 사이트로 배포합니다 (기존 Vercel 프로젝트에서 파일 교체 가능).
- 로컬: 폴더에서 `python -m http.server 8000` 실행 후 http://localhost:8000 접속.
- 자동 테스트: Node.js 18 이상에서 `node --test`.

## 파일
- analysis.mjs: URL 검증, 12개 규칙, 점수 및 등급.
- domain.mjs: IP 식별, PSL 기반 등록 가능 도메인 구분.
- public-suffix-data.mjs: 로컬 OpenJDK 배포본에 포함된 Mozilla Public Suffix List 스냅샷(MPL 2.0). PRIVATE 섹션 포함. 업데이트 필요.
- app.mjs: 결과 렌더링 및 사용자 입력.
- index.html / style.css: 기존 UI 기반 결과 항목 및 점수 게이지 수정.
- tests/analysis.test.mjs: 자동 테스트.
- PUBLIC-SUFFIX-LICENSE.md: PSL 원본 출처 및 라이선스.

## 점수
네 가지 그룹(연결 20, 호스트 20, 주소 위장 35, 문자열 13)의 가중치 합계를 그룹별 상한으로 제한하고 총 88점을 100점 척도로 환산합니다. 0–24 낮음, 25–54 주의, 55–100 높음. 임시 휴리스틱 기준이며 실제 피싱 확률, 검증된 정확도, 안전 보증이 아닙니다. 브랜드 이름 검사는 제한된 예시 목록과 단어 매칭에 의존합니다. 국제화 도메인/긴 URL/키워드 등은 정상 사이트에서도 흔하므로 오탐이 가능합니다. 정식 출시 전 라벨링된 데이터셋으로 평가 및 튜닝해야 합니다.

## 배포
기존 배포본은 수정하지 않았습니다. ZIP 압축을 풀고 새 브랜치 또는 별도 테스트 배포에서 확인한 후 반영하세요. 기존 브라우저 전용 CSP를 유지합니다.

# v0.3 — 선택형 Google Web Risk 조회

기존 구조 분석은 그대로 유지하며, 사용자 동의 후에만 별도 조회합니다. 확인 결과는 구조 점수와 독립적으로 표시됩니다. URL 자체는 방문하지 않습니다. 서버와 Google에는 URL 경로 및 쿼리가 전달되므로 비밀번호, 개인화 링크, 인증 토큰이 들어 있는 주소를 조회하지 않습니다. 프래그먼트는 제거합니다. 사용자 정보 구문이 있는 URL은 조회를 거부합니다.

## Vercel Preview 설정
1. develop 브랜치에 이 ZIP 내부의 파일 및 폴더를 기존 프로젝트 루트에 반영합니다.
2. Google Cloud Console에서 전용 프로젝트를 만들고 Web Risk API를 활성화합니다. 결제 조건을 확인하고 API 키를 Web Risk API로 제한합니다. Google Cloud Console의 할당량 및 예산 알림도 확인합니다. 예산 알림은 하드 차단이 아닙니다.
3. Upstash Redis 데이터베이스를 생성하고 REST URL 및 REST TOKEN을 준비합니다. 무료/유료 플랜과 호출 제한을 별도로 확인합니다.
4. Vercel 프로젝트 Settings → Environment Variables에서 Preview 환경에 아래 값을 입력합니다 (키는 GitHub/채팅에 공개하지 마세요).
   - WEB_RISK_ENABLED=true
   - WEB_RISK_API_KEY
   - UPSTASH_REDIS_REST_URL
   - UPSTASH_REDIS_REST_TOKEN
   - WEB_RISK_DAILY_LIMIT=100
5. Preview 재배포 후 일반 URL을 분석하고 동의 체크, 외부 조회 버튼을 테스트합니다. 설정 값이 없으면 외부 조회는 실패 상태로 안전하게 종료됩니다. Production은 변수를 따로 설정하기 전까지 외부 조회를 활성화하지 않습니다.
6. 정식 출시 전 Vercel Firewall/봇 제한 또는 인증 등 추가적인 남용 방어를 적용합니다. 현재 Redis 카운터는 전체 인스턴스 공유 UTC 일일 호출 제한이며 IP별 제한이나 DDoS 방어는 아닙니다. 날짜별 키를 공유하는 단일 Redis를 사용해야 합니다. 기본 100회/일 (최대 3100회/월); 최대 설정값 3000회/일. 다른 프로젝트·API 소비량과 별개이므로 과금 제로를 보장하지 않습니다. Redis 및 Vercel 사용료는 별도입니다.
7. 운영 전 개인정보처리방침, 서비스 한계, Google 및 Vercel 이용약관, 데이터 처리 및 보존을 검토하세요. Vercel Hobby는 비상업용이므로 광고 수익화 시 적합한 상업용 호스팅으로 변경해야 합니다.

## 테스트
Node.js에서 node --test: 기존 구조 검사 10개 + 외부 조회 모의 테스트 5개. 실제 API 키 및 실제 배포 테스트는 별도로 필요합니다. 로컬 정적 HTTP 서버는 Vercel Functions를 실행하지 않으므로 외부 조회가 작동하지 않습니다.

## 공식 문서
- https://cloud.google.com/web-risk/pricing
- https://docs.cloud.google.com/web-risk/docs/lookup-api
- https://docs.cloud.google.com/web-risk/quotas
- https://vercel.com/docs/functions/runtimes/node-js
- https://upstash.com/docs/redis/features/restapi
- https://vercel.com/legal/terms

## v0.4.1 배포 메모
v0.4 루트에 모든 HTML 파일과 style.css, copy.js, README.md를 덮어쓰세요. API, 환경 변수 변경은 없습니다.
- 문의 페이지는 로컬 초안 전용입니다. 신청 전 contact.html에 공개 가능한 실제 연락처를 추가하고 privacy.html에 운영자, 문의 처리와 보관 기간, 실제 처리 지역 및 업체별 로그 설정을 반영하세요.
- 광고 스크립트는 없습니다. 상업 이용 가능한 호스팅에서 실제 도메인을 확인하고 광고 적용 전 쿠키·제3자 제공 안내, 대상 지역별 동의 절차 및 CSP를 검토하세요. 현재 CSP는 외부 광고를 차단합니다.
- Preview에서 샘플 3개, 외부 조회 동의, 가이드 이동, 문의 복사를 확인하세요. 호스팅을 바꾸면 /api/check 서버 함수도 별도 검증하세요.
- 
