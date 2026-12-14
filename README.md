# 이방뭐야 — 체험용 사이트

메인 → 통계 → 인증서 흐름을 샘플 대화 또는 실제 내보내기 파일로 보여 주는 정적 사이트입니다.

- `index.html` — 메인 (히어로, 샘플 방 선택)
- `stats.html?room=group|duo` — 통계 카드 8장, 심사 진행 바, 광고 자리, 전면 광고 후 이동
- `certs.html?room=group|duo` — 사람별 대표 인증서, 발급 가능 목록, 1:1 대결, 디버그 보기
- `engine.js` · `data.js` — 샘플 대화 생성, 통계, 발급 로직
- `common.js` · `common.css` — 로고, 공통 스타일
- `test.js` — `node test.js` 로 실행하는 검증 스크립트

샘플 데이터는 모두 가상이며, 실제 대화 내용은 포함되어 있지 않습니다.

공개 결산은 `recap.js`의 고정 상장 목록과 브라우저 내 장면 탐색을 사용합니다. 원문은 분석 결과에 남기지 않습니다. 새 카드 공유는 별칭과 집계만 URL 조각에 싣고, 기존 긴/짧은 주소는 계속 읽습니다. 비공개 AI 테스트는 숫자 근거만으로 문구를 작성하는 모드도 제공합니다.

실제 파일 분석: 카카오톡 TXT/CSV, 인스타그램 JSON/HTML 및 전체 메시지 ZIP, 왓츠앱 TXT/ZIP, 라인 TXT의 2026년 대화. 파일은 브라우저에서만 처리합니다. Android의 설치 앱에서 지원되는 파일을 공유할 수 있습니다. AI 심사는 명시적 동의가 있는 비공개 테스트에서만 사용할 수 있습니다. 짧은 링크 설정은 supabase/README.md를 참조하세요.

대용량 대화는 IndexedDB에 임시 저장하고 심사 완료 후 원문을 삭제합니다. 결과는 동일 탭에서 24시간 동안 다시 볼 수 있습니다. 저장 용량은 브라우저/기기의 정책에 따릅니다.

통계 카드: 고정 3장 + 데이터 기반 후보 최대 5장. 개설일은 최초 확인 기록으로 추정, 통계·발급 결과에는 대화 원문을 보관하지 않습니다.


## 회귀 테스트

- `node run-regressions.js`는 Node 24에서 엔진, 파서, ZIP Worker, 비공개 AI 모의 요청, 짧은 링크 및 원장 키 생성을 검사합니다.
- `node run-regressions.js --browser`는 Playwright와 Chromium이 필요합니다. 기본 실행 파일은 `/usr/bin/chromium`이며 `IBANG_CHROMIUM`으로 지정할 수 있습니다. 1280px/390px 흐름, Android 공유용 POST, 로컬 저장과 링크 폴백을 확인합니다.
- `node run-regressions.js --sql`은 `@electric-sql/pglite`를 사용해 폐기 가능한 PostgreSQL 환경에서 마이그레이션, 권한, 쓰기 한도와 집계를 검증합니다.
- `node run-regressions.js --all`은 전체를 실행합니다. 선택 의존성은 작업 디렉터리 밖에 설치하고 `NODE_PATH`에 해당 `node_modules`를 지정할 수 있습니다.
