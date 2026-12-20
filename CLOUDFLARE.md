# PhishGuard v0.4.1 · Cloudflare 시험 배포

기존 프로젝트 루트에 이 ZIP의 내용을 추가합니다. tests 폴더는 병합하세요. 기존 api/check.mjs와 server/lookup.mjs를 유지하세요. 새 브랜치 cloudflare-test를 사용하면 main의 Vercel 배포를 그대로 유지할 수 있습니다.

1. Cloudflare의 Workers & Pages에서 GitHub 저장소를 연결해 Worker를 만듭니다. 이름은 phishguard, 배포 브랜치는 cloudflare-test로 설정하세요. 저장소 접근은 해당 프로젝트만 허용하세요.
2. 프로젝트 루트에서 빌드 명령은 `node build-cloudflare.mjs`, 배포 명령은 `npx wrangler deploy`입니다. 빌드가 깨끗한 작업 폴더에서 시작하도록 하세요. cf-public은 생성 폴더이므로 저장소에 올리지 마세요.
3. Worker의 Settings → Variables and Secrets에서 아래 런타임 값을 등록하고 재배포하세요. 빌드 변수와 구별하세요.

|이름|유형|값|
|---|---|---|
|WEB_RISK_ENABLED|Text|true|
|WEB_RISK_DAILY_LIMIT|Text|100 또는 기존 한도|
|WEB_RISK_API_KEY|Secret|Web Risk 전용 키|
|UPSTASH_REDIS_REST_URL|Secret|기존 REST URL|
|UPSTASH_REDIS_REST_TOKEN|Secret|기존 REST 토큰|

캡처에 나온 Google 키가 아직 유효하다면 Web Risk API로 제한한 새 키를 두 배포에 적용하고 작동 확인 후 이전 키를 폐기하세요. 같은 Redis를 쓰면 두 배포가 날짜별 횟수를 공유하므로 한도도 통일하세요.

4. workers.dev 주소에서 샘플 3개, 안내 페이지, 개인정보 페이지의 Cloudflare 표기를 확인하세요. HTTPS 샘플로 외부 조회를 요청하고 개발자 도구 Network에서 POST /api/check의 응답을 확인하세요. 503이면 설정 또는 외부 서비스 오류, 429이면 조회 한도 초과입니다. 미등록 결과는 안전 보장이 아닙니다.
5. 검증 후에만 도메인을 연결하세요. 여러 서비스용이라면 대표 도메인 아래 phishguard 서브도메인을 권장합니다. Settings → Domains & Routes → Add → Custom Domain에서 연결하세요. 기존 Vercel 서비스는 전환이 끝날 때까지 유지하세요. 이후 브랜치를 병합하고 Cloudflare 배포 브랜치도 main으로 전환하세요.
6. 광고 심사 전 실제 문의처 및 개인정보 안내를 확정하고 노출된 키가 폐기됐는지 확인하세요. 광고 코드는 포함하지 않았습니다. 기존 CSP는 광고 스크립트를 차단합니다.

로컬 테스트는 Node 22 이상에서 `node --test`로 실행합니다. Cloudflare용 개인정보 페이지는 빌드 시 호스팅 업체 표기와 링크만 변경됩니다.
