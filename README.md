# 이방뭐야

메인 → 통계 → 인증서 흐름을 샘플 대화 또는 실제 내보내기 파일로 보여 주는 정적 사이트입니다. 대화 분석은 모두 브라우저에서 처리하고, 대화 내용은 서버로 보내지 않습니다.

- `index.html` — 메인, 파일 올리기, 샘플 방
- `stats.html?room=group|duo|upload` — 통계 카드, 심사 진행 바, 광고 자리
- `certs.html?room=group|duo|upload` — 사람별 인증서 팩, 1:1 대결
- `certificate.html` — 공유 링크로 연 인증서 한 장
- `engine.js` — 샘플 대화 생성, 통계 계산, 발급(`runRecap`), 1:1 대결
- `recap.js` · `scene-bank.js` · `scene-awards.js` · `scene-selector.js` · `scene-seeds.js` — 방의 실제 대화에서 장면을 찾아 인증서로 만드는 부분
- `data.js` — 기관 · 마감 디자인 값, 이전 공유 링크를 읽기 위한 문서 목록
- `ticket.js` · `ticket.css` · `pack.js` · `lab-artwork.js` — 인증서 카드와 팩 디자인
- `lab/` — 카드 디자인 실험실 (사이트에서 링크하지 않음)

샘플 데이터는 모두 가상입니다.

지원 파일: 카카오톡 TXT/CSV, 인스타그램 JSON/HTML 및 전체 메시지 ZIP, 왓츠앱 TXT/ZIP, 라인 TXT. Android의 설치 앱에서 지원되는 파일을 공유할 수 있습니다.

대용량 대화는 IndexedDB에 임시 저장하고 심사 완료 후 원문을 삭제합니다. 결과는 같은 탭에서 24시간 동안 다시 볼 수 있습니다. 통계 · 발급 결과와 공유 링크에는 대화 원문을 남기지 않습니다. 인용과 인용이 든 수여 사유는 기기 안에서만 보입니다.

## 회귀 테스트

- `node run-regressions.js`는 엔진, 파서, ZIP Worker, 장면 발급, 짧은 링크, 발급 원장 분리, 광고 집계를 검사합니다.
- `node run-regressions.js --browser`는 Playwright와 Chromium이 필요합니다. 기본 실행 파일은 `/usr/bin/chromium`이며 `IBANG_CHROMIUM`으로 지정할 수 있습니다. 1280px/390px 흐름, 서버 호출 제한, Android 공유용 POST, 로컬 저장과 링크 폴백을 확인합니다.
- `node run-regressions.js --sql`은 `@electric-sql/pglite`로 폐기 가능한 PostgreSQL 환경에서 마이그레이션, 권한, 쓰기 한도와 집계를 검증합니다.
- `node run-regressions.js --all`은 전체를 실행합니다.
