# PhishGuard v0.4.2 적용 방법

대상은 phishguard 저장소의 Cloudflare Worker입니다. toolnori 메인 홈페이지, 기존 Vercel 함수, 광고와 분석 스크립트는 변경하지 않습니다.

## 1. 적용
- main에서 security-v0.4.2 브랜치를 만듭니다. 압축을 풀고 최상위 파일들과 tests 폴더를 함께 올리세요. 기존 파일은 유지하고 같은 경로만 교체합니다. tests/cloudflare.test.mjs가 루트로 이동하지 않게 확인합니다.
- 커밋 제목은 feat: protect PhishGuard external lookups and harden static assets 를 권장합니다.
- Node 22 이상에서 node --test 다음 node build-cloudflare.mjs를 실행합니다. Cloudflare의 기존 빌드 및 배포 명령은 유지합니다. 브랜치 미리보기에서 샘플 점수와 안내 페이지를 확인하세요. 미리보기에는 운영 Secret을 복사하지 마세요.
- main 병합 후 실제 배포 브랜치와 Deployments의 Ready 상태를 확인합니다. 설정 파일에서 CHECK_LIMIT 바인딩을 생성하므로 새 API 키는 필요 없습니다. 같은 계정의 다른 Worker에서 namespace_id 420731을 쓰고 있다면 중복되지 않게 바꿉니다.
- 이 버전은 Worker 자동 호출 로그를 끄고 고정된 오류 코드 위주의 앱 로그를 남깁니다. Cloudflare의 별도 보안·접속 기록까지 중단되지는 않습니다.
- 기존 workers.dev, Preview 노출 상태나 도메인 라우팅은 바꾸지 않습니다. Vercel이 아직 같은 상용 키로 외부 조회를 제공한다면 별도 경로에서 공용 한도를 소모할 수 있습니다. 이전 완료 후 Vercel에서 WEB_RISK_ENABLED를 false로 바꾸고 재배포하는 것을 권장합니다. 공개된 적 있는 Google 키는 교체 여부를 확인하세요.

## 2. Cloudflare 맞춤 규칙 (별도 적용)
toolnori.com 영역의 Security → Security rules에서 Custom rule을 생성하세요. 규칙명은 PhishGuard sensitive paths, 동작은 Block입니다. 기존 규칙과 겹치지 않는지 확인하고 아래 표현식만 붙여 넣습니다.

```
(http.host eq "phishguard.toolnori.com" and (
  lower(http.request.uri.path) in {"/.env" "/.git" "/phpversion.php"} or
  starts_with(lower(http.request.uri.path), "/.git/") or
  starts_with(lower(http.request.uri.path), "/.env.")
))
```

이 규칙은 해당 호스트와 명시된 경로에만 적용됩니다. API, 안내 글, robots.txt, 인증서 검증 경로를 포괄 차단하지 않습니다. 다른 호스트와 workers.dev에는 적용되지 않습니다. 보안 이벤트에서 규칙명으로 동작을 확인합니다. 차단된 요청도 통계에 남을 수 있습니다.

## 3. 검증 및 복구
- https://phishguard.toolnori.com 에서 낮음 0점, 주의 40점, 높음 94점을 확인합니다. HTTPS 샘플 하나만 동의 후 외부 조회해 HTTP 200과 응답 상태를 확인하세요. 503이면 PG_CHECK RATE_CONFIG 또는 RATE_ERROR를 확인합니다.
- API는 같은 IP에서 60초당 10회로 설정했습니다. Cloudflare 처리 위치마다 별도 집계되는 근사치이며 학교나 공용 Wi-Fi에서는 여러 사람이 한도를 공유할 수 있습니다. 외부 조회만 제한됩니다. 429 rate-limited는 1분 후 재시도, 429 limited는 기존 Redis 일일 한도입니다. 실제 운영 사이트에 반복 호출 테스트를 하지 마세요.
- 일반적인 없는 페이지는 404로 표시됩니다. 맞춤 규칙으로 차단한 요청은 보통 403입니다. 기존 Cloudflare Analytics에서 호스트와 경로, 응답 코드를 함께 보세요. 사용자 에이전트만으로 방문자를 확정하지 마세요.
- 공개 폴더에 허용 목록 외의 항목이 있으면 빌드를 중단합니다. 오류 발생 시 cf-public 안의 예상 밖 파일을 검토한 뒤 깨끗한 체크아웃에서 다시 빌드하세요.
- 문제가 있으면 해당 맞춤 규칙만 끄고 GitHub에서 병합 PR을 Revert한 뒤 재배포하세요. 두 설정은 독립적입니다.
