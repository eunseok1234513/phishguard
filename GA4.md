# PhishGuard · GA4 선택형 통계
대상은 phishguard 저장소 v0.4.2입니다. ToolNori 홈페이지 저장소에는 적용하지 마세요.

1. Google Analytics에서 ToolNori 속성을 만들고 시간대를 대한민국, 통화를 KRW로 정합니다. 웹 데이터 스트림의 주소는 https://phishguard.toolnori.com 입니다. 향상된 측정을 끄세요. 자동 양식 상호작용, 사이트 검색, 클릭 등은 수집할 필요가 없습니다. Google 신호 데이터, 사용자 제공 데이터 수집, 광고 연동도 사용하지 않는 구성을 권장합니다. 별도 자동 태그 설치는 하지 마세요.
2. main에서 analytics-ga4 브랜치를 만들고 이 ZIP 안의 build-cloudflare.mjs, analytics.js, analytics.css를 저장소 최상위에 함께 커밋합니다. 기존 _headers는 그대로 둡니다. node build-cloudflare.mjs가 실행될 때 cf-public 안에 설정이 적용됩니다. 빌드 시 ID가 없으면 실제 페이지에 통계 기능을 삽입하지 않습니다.
3. 활성화 전 실제 운영자 문의처, Google에 전송되는 정보와 처리 목적, 보유 기간 및 필요한 개인정보 고지를 운영 상황에 맞게 확인하세요. 광고용 동의 기능은 포함하지 않았습니다.
4. Cloudflare phishguard → Settings → Builds → Production → Build variables and secrets에 GA4_ID를 일반 텍스트로 추가합니다. G-로 시작하는 측정 ID를 따옴표 없이 입력합니다. 런타임 API 키 설정은 유지합니다. PR 병합 또는 새 프로덕션 빌드를 실행하세요. Preview 호스트에서는 실행되지 않습니다.
5. 운영 도메인에서 새 브라우저로 거절해 보고 Network에 Google 태그 요청이 없는지 확인합니다. 하단 방문 통계 설정에서 동의한 뒤 가이드 페이지를 열고 Analytics 실시간 보고서를 확인하세요. 동의 철회 시 이후 페이지 측정을 중단합니다. 광고 차단기가 있으면 누락될 수 있습니다.
6. 외부 태그는 동의 후에만 로드됩니다. 별도 입력값 이벤트를 전송하지 않으며 문의·404·쿼리 또는 해시가 있는 초기 페이지에서는 태그를 로드하지 않습니다. 태그는 페이지에서 실행되는 외부 코드이므로 원격 설정을 변경할 때마다 Network에서 전송 항목을 다시 확인하세요.
7. 비활성화하려면 빌드 변수 GA4_ID를 삭제하고 다시 빌드하세요. 이 작업은 이전 통계나 사용자 기기에 남은 쿠키를 소급 삭제하지 않습니다.
