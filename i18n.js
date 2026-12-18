/* 이방뭐야 다국어 (디자인 담당) — 한국어 · English · 日本語
   화면에 그려진 한국어를 번역 사전에서 찾아 바꿔 넣음(정확히 같은 글 + 숫자가 섞인 글은 패턴).
   그래서 각 페이지 스크립트를 고치지 않아도 됨. 한국어일 때는 아무것도 하지 않음.
   - 화면 문구: 아래 UI 사전 (디자인 번역)
   - 콘텐츠(기관명·항목 이름·설명 등): i18n-content.js의 IB_CONTENT (팀 번역, 비어 있으면 한국어 그대로)
   언어 선택: ?lang=en|ja|ko → 저장된 선택 → 브라우저 언어 순 */
(function () {
  var IB = window.IB = window.IB || {};
  var LANGS = ['ko', 'en', 'ja'];
  var q = /[?&]lang=(ko|en|ja)\b/.exec(location.search);
  var saved = null; try { saved = localStorage.getItem('ibang-lang'); } catch (e) {}
  var nav = (navigator.language || 'ko').toLowerCase();
  var lang = q ? q[1] : LANGS.indexOf(saved) >= 0 ? saved : nav.indexOf('ko') === 0 ? 'ko' : nav.indexOf('ja') === 0 ? 'ja' : 'en';
  if (q) { try { localStorage.setItem('ibang-lang', lang); } catch (e) {} }
  IB.lang = lang;
  document.documentElement.lang = lang;

  /* ---------- 화면 문구: 한국어 → [English, 日本語] ---------- */
  var UI = {
    // 공통 · 메인
    '이방뭐야': ['Ibangmwoya', 'イバンムォヤ'],
    '이방뭐야 홈': ['Ibangmwoya home', 'イバンムォヤ ホーム'],
    '올해 우리 대화': ['Chatrooms 2026 wrapped', '今年のうちらのトーク'],
    '통계': ['Stats', '統計'],
    '정체가 뭐야?': ['What are we?', '正体ってなに?'],
    '이방뭐야 · 올해 우리 대화 정체가 뭐야?': ['Ibangmwoya · Chatrooms 2026 wrapped', 'イバンムォヤ · 今年のうちらのトーク、正体ってなに?'],
    '한번에 몰아보는': ['Your group chat\'s', 'ひと目でまとめて見る'],
    '채팅방 연말결산': ['year, wrapped', 'トークルーム年末まとめ'],
    '이방뭐야 · 한번에 몰아보는 채팅방 연말결산': ['Ibangmwoya · Your group chat\'s year, wrapped', 'イバンムォヤ · ひと目でまとめて見るトークルーム年末まとめ'],
    '인증서 발급받기': ['Get certified', '証明書をもらう'],
    '내 대화로 발급받기': ['Certify my chat', '自分のトークで発行'],
    '우리 대화로 발급받기': ['Certify our chat', 'わたしたちのトークで発行'],
    '내 인증서 받기': ['Get mine', '自分のをもらう'],
    '올리고, 넘기고, 받기': ['Upload, swipe, collect', 'アップして、めくって、もらう'],
    '대화 내보내기 파일 올리기': ['Upload your chat export', 'トーク書き出しファイルをアップ'],
    '통계 카드 넘겨 보기': ['Swipe through the stats', '統計カードをめくる'],
    '사람별 인증서 받기': ['Get a certificate for everyone', 'メンバーごとに証明書'],
    '카카오톡': ['KakaoTalk', 'カカオトーク'], '인스타그램 DM': ['Instagram DM', 'Instagram DM'], '인스타 DM': ['Instagram DM', 'インスタDM'],
    '인스타그램': ['Instagram', 'Instagram'], '왓츠앱': ['WhatsApp', 'WhatsApp'], '라인': ['LINE', 'LINE'],
    '닫기': ['Close', '閉じる'], '취소': ['Cancel', 'キャンセル'],
    '버전': ['Version', 'バージョン'],
    '최신 버전 확인': ['Check for updates', '更新を確認'],
    '최신 버전입니다.': ['You’re up to date.', '最新バージョンです。'],
    '버전을 확인할 수 없어요.': ['Could not check for updates.', '更新を確認できませんでした。'],
    '새 버전 {version}': ['New version {version}', '新バージョン {version}'],
    '새 버전 열기': ['Open new version', '新しいバージョンを開く'],
    // 업로드
    '내 대화 올리기': ['Upload my chat', 'トークをアップ'],
    '대화는 이 폰을 떠나지 않아요': ['Your chat never leaves this phone', 'トークはこのスマホから出ません'],
    '대화는 한 글자도 이 폰을 떠나지 않습니다': ['Not a single character of your chat leaves this phone', 'トークは一文字もこのスマホから出ません'],
    '외부 AI를 쓰지 않습니다.': ['No outside AI.', '外部AIは使いません。'],
    'ChatGPT 같은 서비스에 대화를 보내지 않습니다.': ['Your chat is never sent to ChatGPT or any similar service.', 'ChatGPTなどのサービスにトークを送りません。'],
    '엔진은 직접 만들었습니다.': ['We built the engine ourselves.', 'エンジンは自社開発です。'],
    '발급 엔진과 인공신경망 모두 처음부터 저희가 개발했습니다.': ['Both the issuing engine and the neural network were written from scratch by us.', '発行エンジンもニューラルネットもゼロから自社で開発しました。'],
    '저희도 볼 수 없습니다.': ['Even we can\'t see it.', '私たちにも見えません。'],
    '대화 원문은 어떤 서버에도 저장되지 않습니다.': ['Your chat is never stored on any server.', 'トークの原文はどのサーバーにも保存されません。'],
    '대화 내용은 기기 밖으로 나가지 않습니다': ['Your chat never leaves this device', 'トーク内容は端末の外に出ません'],
    '분석은 처음부터 끝까지 폰 안에서 끝납니다.': ['Every step of the analysis happens on your phone.', '分析は最初から最後までスマホの中で終わります。'],
    '자체 개발한 인공신경망이 폰 안에서 15초 안에 판단합니다.': ['Our own neural network decides on your phone, in under 15 seconds.', '自社開発のニューラルネットがスマホの中で15秒以内に判断します。'],
    '기기 안에서만 분석': ['Analyzed on your device only', '端末の中だけで分析'],
    '어떤 앱 대화예요?': ['Which app is it from?', 'どのアプリのトーク?'],
    '앱 선택': ['Choose app', 'アプリを選択'], '자동': ['Auto', '自動'], '자동 감지': ['Auto-detect', '自動判別'],
    '대화 파일 내보내는 방법': ['How to export your chat', 'トークの書き出し方'],
    '기기': ['Device', '端末'], '아이폰': ['iPhone', 'iPhone'], '안드로이드': ['Android', 'Android'],
    '파일 넣기': ['Add file', 'ファイルを入れる'],
    '폴더째 고르기': ['Choose a whole folder', 'フォルダごと選ぶ'],
    '받은 폴더나 .zip 그대로 여기로': ['Drop the folder or .zip here as is', '受け取ったフォルダか .zip をそのままここへ'],
    '여기서 파일이나 폴더 고르기': ['Choose the file or folder here', 'ここでファイルかフォルダを選ぶ'],
    '본인 발언': ['In their own words', '本人の発言'], '외 {n}번 더': ['and {n} more', 'ほか{n}回'], '외 {n}일 더': ['and {n} more days', 'ほか{n}日'],
    '알면 좋은 상식': ['Good to know', '知っておくと便利'],
    '여기에 끌어 놓거나 눌러서 고르기': ['Drop it here or tap to choose', 'ここにドロップ、またはタップして選択'],
    '날짜 순서': ['Date order', '日付の順番'], '일/월/년': ['D/M/Y', '日/月/年'], '월/일/년': ['M/D/Y', '月/日/年'], '년/월/일': ['Y/M/D', '年/月/日'],
    '인증서 심사 시작 →': ['Start the review →', '審査スタート →'], '심사 준비 중': ['Getting ready', '準備中'],
    '파일 없이 먼저 보기': ['Try without a file', 'ファイルなしで見てみる'],
    '단톡방 샘플': ['Group chat sample', 'グループのサンプル'], '1:1 샘플': ['1:1 sample', '1:1のサンプル'],
    '6명 · 야식 원정대': ['6 people · Late-night snack crew', '6人 · 夜食遠征隊'], '2명 · 대결 모드': ['2 people · battle mode', '2人 · 対決モード'],
    '이 탭에 남은 대화와 분석 결과 지우기': ['Clear chats and results in this tab', 'このタブのトークと結果を削除'],
    '어느 대화방이에요?': ['Which chat room?', 'どのトークルーム?'],
    '사용법': ['How to use', '使い方'],
    '본문 바로가기': ['Skip to content', '本文へ移動'], '이용약관': ['Terms', '利用規約'], '개인정보처리방침': ['Privacy', 'プライバシー'],
    '쿠키': ['Cookies', 'Cookie'], '문의': ['Contact', 'お問い合わせ'], '약관과 정책': ['Terms and policies', '規約とポリシー'],
    '이 문서는 한국어로 제공됩니다.': ['This document is available in Korean only.', 'この文書は韓国語のみで提供しています。'],
    '이름으로 찾기': ['Search by name', '名前で検索'], '검색 결과 없음': ['No matches', '見つかりません'],
    '올해 대화 없음': ['None this year', '今年の会話なし'], '올해 한 사람만 말함': ['One-sided', '今年は1人だけ'],
    '메시지 없음': ['No messages', 'メッセージなし'], '파일을 읽을 수 없음': ["Can't read file", '読み込めません'],
    '분석 실패': ['Failed', '分析失敗'], '미리보기 생략': ['Not previewed', 'プレビュー省略'], '이름 없는 대화': ['Untitled chat', '名前のないトーク'],
    '이방뭐야 앱 설치': ['Install Ibangmwoya', 'イバンムォヤをインストール'],
    '카톡 공유 목록에서 바로 보내기': ['Send straight from the share menu', '共有メニューから直接送れる'],
    '신경망이 대화를 읽는 중': ['The neural network is reading your chat', 'ニューラルネットがトークを読んでいます'],
    '대화를 기기 안에서 정리하고 있어요': ['Sorting the chat on this device', 'この端末の中でトークを整理しています'],
    '말이 되나': ['Makes sense?', '筋が通る？'],
    '웃긴가': ['Funny?', '笑える？'],
    '공유 목록에서 바로 보내기': ['Send straight from the share menu', '共有メニューから直接送れる'],
    '나의 iPhone › 카카오톡에 저절로 저장됨': ['Saves itself to On My iPhone › KakaoTalk', '自動で「このiPhone内 › KakaoTalk」に保存'],
    '아래를 눌러 최근 항목 맨 위 파일 고르기': ['Tap below and pick the top file in Recents', '下をタップして「最近使った項目」のいちばん上を選ぶ'],
    '휴대폰에 저절로 저장됨': ['Saves itself to your phone', 'スマホに自動で保存'],
    '아래를 눌러 최근 맨 위 파일 고르기': ['Tap below and pick the top file in Recent', '下をタップして「最近」のいちばん上を選ぶ'],
    '방금 저장한 대화는 최근 항목 맨 위에 있어요': ['The chat you just saved is at the top of Recents', 'さっき保存したトークは「最近使った項目」のいちばん上'],
    '방금 저장한 대화는 최근 맨 위에 있어요': ['The chat you just saved is at the top of Recent', 'さっき保存したトークは「最近」のいちばん上'],
    '인스타그램 다운로드 페이지 열기': ['Open Instagram download page', 'Instagramのダウンロードページを開く'],
    '준비까지 몇 시간 걸릴 수 있음': ['May take a few hours to prepare', '準備に数時間かかることも'],
    '채팅방 오른쪽 위 메뉴': ['Menu at top right of the chat', 'トーク右上のメニュー'],
    '대화방 오른쪽 위 메뉴': ['Menu at top right of the chat', 'トーク右上のメニュー'],
    '설정 → 대화 내용 내보내기': ['Settings → Export chat', '設定 → トーク履歴を書き出す'],
    '텍스트 메시지만 보내기': ['Send text messages only', 'テキストのみ送信'], '텍스트만 보내기': ['Send text only', 'テキストのみ送信'],
    '파일에 저장': ['Save to Files', '“ファイル”に保存'], '여기서 최근 항목 → 파일': ['Here: Recents → the file', 'ここで 最近使った項目 → ファイル'],
    '공유 목록에서 이방뭐야': ['Pick Ibangmwoya in the share menu', '共有メニューでイバンムォヤ'],
    '내 파일에 저장': ['Save to My Files', 'マイファイルに保存'], '여기서 파일 고르기': ['Pick the file here', 'ここでファイルを選ぶ'],
    '대화 내용 → 저장': ['Chat history → Save', 'トーク履歴 → 保存'], '저장한 .txt를 여기로': ['Drop the saved .txt here', '保存した .txt をここへ'],
    '정보 일부 다운로드 → 메시지만': ['Download some info → Messages only', '一部の情報をダウンロード → メッセージのみ'],
    '형식 JSON · 기간 전체 → 요청': ['Format JSON · All time → Request', '形式 JSON · 全期間 → リクエスト'],
    '알림이 오면 .zip 다운로드': ['Download the .zip when notified', '通知が来たら .zip をダウンロード'],
    '공유 파일을 열 수 없습니다. 파일을 다시 공유하거나 직접 선택해 주세요.': ['Could not open the shared files. Share them again or select them here.', '共有ファイルを開けませんでした。再度共有するか、ここで選択してください。'],
    'Instagram 또는 왓츠앱 ZIP 파일 하나만 선택해 주세요.': ['Select one Instagram or WhatsApp ZIP file.', 'Instagram または WhatsApp の ZIP を1つ選んでください。'],
    'Instagram ZIP 안에 대화방 메시지 파일이 없습니다.': ['The Instagram ZIP contains no conversation files.', 'Instagram の ZIP に会話ファイルがありません。'],
    'Instagram 대화방을 다시 선택해 주세요.': ['Select the Instagram conversation again.', 'Instagram の会話を選び直してください。'],
    '왓츠앱 ZIP은 256MB까지 읽을 수 있어요.': ['WhatsApp ZIP files can be up to 256 MB.', 'WhatsApp の ZIP は256 MBまで読み込めます。'],
    '텍스트 파일은 각각 64MB까지 읽을 수 있어요.': ['Each text file can be up to 64 MB.', 'テキストファイルは1つにつき64 MBまで読み込めます。'],
    'ZIP 항목이 너무 많습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.': ['The ZIP contains too many entries. Unzip it and select the conversation files directly.', 'ZIP の項目が多すぎます。解凍して会話ファイルを選んでください。'],
    '분할 ZIP은 지원하지 않습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.': ['Unzip this split archive and select the conversation files directly.', '分割 ZIP を解凍して、会話ファイルを選んでください。'],
    '왓츠앱 ZIP64 압축을 풀고 _chat.txt를 직접 선택해 주세요.': ['Unzip the WhatsApp ZIP64 archive and select _chat.txt directly.', 'WhatsApp の ZIP64 を解凍して _chat.txt を選んでください。'],
    '암호화된 ZIP 대화 파일은 지원하지 않습니다.': ['Unzip the encrypted conversation file before selecting it.', '暗号化された会話ファイルは解凍してから選んでください。'],
    '받은 .zip 그대로 여기로': ['Drop the .zip here as is', '届いた .zip をそのままここへ'],
    '압축 풀고 대화방 폴더의 message_1.json': ['Unzip, then message_1.json in the chat folder', '解凍してトークのフォルダの message_1.json'],
    '채팅방 위쪽 이름': ['Chat name at the top', 'トーク上部の名前'], '채팅 내보내기 → 미디어 없이': ['Export chat → Without media', 'トークをエクスポート → メディアなし'],
    '여기서 .zip 그대로': ['Drop the .zip here as is', 'ここに .zip をそのまま'], '채팅방 메뉴 → 더보기': ['Chat menu → More', 'メニュー → その他'],
    '휴대폰에서 내보낸 .zip이나 .txt를 여기로': ['Drop the .zip or .txt from your phone here', 'スマホで書き出した .zip か .txt をここへ'],
    '대화방 메뉴': ['Chat menu', 'トークのメニュー'], '대화 내용 저장': ['Save chat history', 'トーク履歴を保存'],
    '대화 정리 중…': ['Organizing chat…', 'トークを整理中…'], '파일을 선택해 주세요.': ['Please choose a file.', 'ファイルを選んでください。'],
    '파일 분석 중 오류가 발생했습니다.': ['Something went wrong while reading the file.', 'ファイルの分析中にエラーが起きました。'],
    '이 브라우저에서는 파일 분석을 시작할 수 없습니다.': ["This browser can't analyze files.", 'このブラウザでは分析を始められません。'],
    '선택한 앱에서 지원하지 않는 파일 형식입니다. 위 내보내기 방법을 확인해 주세요.': ["That file type isn't supported for this app. Check the export steps above.", 'このアプリでは対応していない形式です。上の書き出し方を確認してください。'],
    '이 탭의 대화 및 분석 결과를 삭제했어요.': ['Cleared chats and results in this tab.', 'このタブのトークと結果を削除しました。'],
    '설치했어요': ['Installed', 'インストールしました'],
    // 통계
    '인증서 보러 가기 →': ['See certificates →', '証明書を見る →'], '닫고 인증서 보기 →': ['Close and see certificates →', '閉じて証明書を見る →'],
    '사진 저장': ['Save image', '画像を保存'], '링크 공유': ['Share link', 'リンクを共有'], '저장 중…': ['Saving…', '保存中…'],
    '상세보기': ['Details', '詳しく'], '눌러서 열기': ['Tap to open', 'タップして開く'], '건너뛰기': ['Skip', 'スキップ'], '다시 열기': ['Replay', 'もう一度開く'], '다음 카드': ['Next card', '次のカード'], '팩 열기': ['Open pack', 'パックを開く'], '인증서 팩': ['Certificate pack', '証明書パック'], '인증서 열기': ['Open certificate', '証明書を開く'], '앞면 보기': ['Front', '表を見る'], '접기': ['Collapse', 'たたむ'], '집계 기준': ['How it’s counted', '集計の基準'],
    '이전 카드': ['Previous card', '前のカード'], '다음 카드': ['Next card', '次のカード'],
    '대화 정리': ['Organizing chat', 'トーク整理'], '기록 측정': ['Measuring records', '記録を測定'], '기관 배정': ['Assigning issuers', '発行機関を割り当て'],
    '대표 인증서 선정': ['Picking top certificates', '代表証明書を選定'], '발급 순번 기록': ['Recording serials', '発行番号を記録'],
    '문서별 기록 비교': ['Comparing evidence', '発行の根拠を比較'], '발급 후보 준비': ['Preparing eligible certificates', '発行候補を準備'],
    '심사 중…': ['Reviewing…', '審査中…'], '광고 영역': ['Ad', '広告'], '전면 광고 영역': ['Ad', '広告'],
    '사진을 저장했어요': ['Image saved', '画像を保存しました'], '링크를 복사했어요': ['Link copied', 'リンクをコピーしました'], '링크를 만들 수 없어요': ["Couldn't make a link", 'リンクを作れませんでした'],
    '이 브라우저에서는 사진 저장이 안 돼요. 화면을 캡처해 주세요.': ["This browser can't save images. Please take a screenshot.", 'このブラウザでは画像を保存できません。スクリーンショットを撮ってください。'],
    // 인증서 페이지
    '인증서 발급 완료': ['Certificates issued', '証明書の発行完了'], '← 통계 다시 보기': ['← Back to stats', '← 統計に戻る'],
    '발급받을 사람을 선택해 주세요.': ['Choose a recipient', '受取人を選んでください。'],
    '인증서': ['Certificates', '証明書'], '진단서': ['Diagnoses', '診断書'], '표창장': ['Awards', '表彰状'], '칭호': ['Titles', '称号'], '고발서': ['Complaints', '告発状'], '질병': ['Diagnoses', '診断'],
    '기관별 신청': ['Request by issuer', '機関ごとに申請'], '기타 발급 문서': ['Other documents', 'その他の発行文書'],
    '발급 완료 ✓': ['Issued ✓', '発行済み ✓'], '발급 기준을 충족한 문서 없음': ['No document met the bar', '基準を満たした文書なし'],
    '추가 인증서 없음': ['No additional certificates', '追加の証明書なし'], '기록된 메시지가 없어요.': ['No messages on record.', '記録されたメッセージがありません。'],
    '전문 문서 심사 대상': ['Eligible for specialist awards', '専門書類の審査対象'],
    '대화 참여 인증서': ['Chat Participation Certificate', 'トーク参加証明書'], '이 방의 대화에 참여한 기록을 인증합니다.': ['Certifies participation in this chat.', 'このトークへの参加を証明します。'],
    '메시지 1개 이상이 기록된 참여자': ['A participant with at least one recorded message', '1件以上のメッセージが記録された参加者'],
    '추가 발급 가능한 기관이 없습니다.': ['No more issuers available.', '追加で申請できる機関はありません。'],
    '같은 파일 다시 올리기': ['Upload the same file again', '同じファイルをもう一度'], '다른 방 올리기': ['Upload another room', '別のトークをアップ'],
    '디버그 보기 켜기': ['Show debug', 'デバッグ表示'], '디버그 보기 끄기': ['Hide debug', 'デバッグを隠す'],
    '메시지': ['Messages', 'メッセージ'], '기록 기간': ['Period', '記録期間'], '발급 자격자': ['Eligible', '発行対象'], '방 지문': ['Room fingerprint', 'ルームの指紋'], '이 브라우저 발급 순번': ['Serial in this browser', 'このブラウザの発行番号'],
    '단톡방 · 야식 원정대 (6명)': ['Group · Late-night snack crew (6)', 'グループ · 夜食遠征隊 (6人)'], '1:1 · 우리 둘만의 방': ['1:1 · Just us two', '1:1 · ふたりだけの部屋'],
    '인증서를 불러올 수 없어요': ["Couldn't load certificates", '証明書を読み込めません'], '대화 다시 올리기': ['Upload the chat again', 'トークをもう一度アップ'],
    '인증서 링크가 올바르지 않아요.': ['This certificate link is broken.', '証明書のリンクが正しくありません。'], '이방뭐야에서 내 인증서 받기 →': ['Get yours on Ibangmwoya →', 'イバンムォヤで自分のをもらう →'],
    // 티켓
    '칭 호 수 여 증': ['TITLE', '称 号 授 与 証'], '표 창 장': ['AWARD', '表 彰 状'], '인 증 서': ['CERTIFICATE', '証 明 書'], '고 발 장': ['COMPLAINT', '告 発 状'], '진 단 서': ['DIAGNOSIS', '診 断 書'],
    '도장 칭호': ['TITLE', '称号'], '도장 인증': ['CERT', '認証'], '도장 표창': ['AWARD', '表彰'], '도장 고발': ['SUED', '告発'], '도장 진단': ['DX', '診断'],
    '부여 칭호': ['Title granted', '授与する称号'], '위 사람은 아래 공적으로 표창함': ['Awarded for the following', '右の者を下記の功績により表彰する'], '인증 항목': ['Certified for', '認証項目'], '고발 내용': ['Charge', '告発内容'], '진단명': ['Diagnosis', '診断名'],
    '수여 사유 · 발급 기준': ['Reason · criteria', '授与理由 · 発行基準'], '공적 사항 · 발급 기준': ['Merit · criteria', '功績 · 発行基準'], '인증 내용 · 발급 기준': ['What’s certified · criteria', '認証内容 · 発行基準'], '고발 사실 · 발급 기준': ['Charges · criteria', '告発事実 · 発行基準'], '소견 · 발급 기준': ['Findings · criteria', '所見 · 発行基準'],
    '적용 조항': ['Article', '適用条項'], '분류 코드': ['Code', '分類コード'],
    '※ 오락용 가상 문서이며 실제 법적 효력이나 판정이 없습니다.': ['※ A fictional document for fun. No legal effect.', '※ 娯楽用の架空文書で、法的効力はありません。'],
    '※ 오락용 가상 진단이며 실제 의학적 판정이 아닙니다.': ['※ A fictional diagnosis for fun. Not medical advice.', '※ 娯楽用の架空の診断で、医学的判定ではありません。'],
    '이방뭐야 발급': ['Issued by Ibangmwoya', 'イバンムォヤ発行'], '425만 종 중 1장': ['1 of 4.25M designs', '425万種のうちの1枚'],
    '기준 대비': ['vs. the bar', '基準比'], '방 안에서의 위치': ['Rank in the room', 'ルーム内の順位'], '판정 강도': ['Strength', '判定の強さ'],
    '압도도': ['Lead', '圧倒度'], '희귀도': ['Rarity', '希少度'], '재미': ['Fun', 'おもしろさ'], '아슬아슬': ['Barely', 'ギリギリ'], '압도적': ['Dominant', '圧倒的'],
    '특기사항': ['Notes', '特記事項'], '연속 기록': ['Streaks', '連続記録'], '많을수록 유리': ['Higher is better', '多いほど有利'], '짧을수록 유리': ['Lower is better', '短いほど有利'],
    '발급 기준': ['Bar', '発行基準'], '끊긴 기간': ['Break', '途切れた期間'],
    '수여 사유': ['Why you earned it', '授与理由'], '통계자료': ['Supporting statistics', '統計資料'], '판단기준': ['Award criteria', '判定基準'],
    '대화 속 근거': ['From the chat', '会話からの証拠'], '내보내기 기록': ['Export record', '書き出し記録'],
    '실제 대화 인용': ['Quoted messages', '会話の引用'], '실제 대화': ['From the chat', '実際の会話'], '기록실': ['Record room', '記録室'], '그때 그 인증서 기준으로 본 이 방의 최고 기록': ['Room records by the old certificate rules', '旧証書基準で見たこの部屋の記録'], '대화 기록': ['Chat record', '会話の記録'],
    '대화 날짜': ['Conversation date', '会話の日付'],
    '사진 첨부': ['Photo attachment', '写真の添付'], '미디어 첨부': ['Media attachment', 'メディアの添付'],
    '기준': ['Minimum', '基準'], '대화 참여 기록': ['Participation record', '会話への参加記録'],
    '두 글자 응답 기록': ['Two-character replies', '二文字の返信'], '초성 단독 응답': ['Initial-only replies', '子音だけの返信'],
    '사용일': ['Days used', '使用日数'], '활동일': ['Active days', '活動日数'], '밈 사용 비중': ['Meme usage split', 'ミーム使用の内訳'],
    '같은 표현이 나온 횟수': ['Uses of the expression', '同じ表現の使用回数'], '사용한 사람': ['People who used it', '使用した人数'],
    '본인 사용': ['Recipient’s uses', '本人の使用回数'], '다른 참여자 사용': ['Other participants’ uses', '他の参加者の使用回数'],
    '첫 사용일': ['First use', '初回使用日'], '마지막 사용일': ['Last use', '最終使用日'],
    '사진 제출 기록': ['Photo record', '写真の記録'], '확인된 사진': ['Verified photos', '確認された写真'],
    '정산 알림 기록': ['Payment request record', '精算通知の記録'], '확인된 정산 알림': ['Verified payment requests', '確認された精算通知'],
    '첫 등록 날짜': ['First recorded date', '初回記録日'], '예고 날짜': ['Prediction date', '予告日'], '관측 날짜': ['Scene date', '場面の日付'],
    '예고부터 후속 관측까지': ['From prediction to follow-up', '予告から再言及まで'], '대화량 예고': ['Predicted chat activity', '会話量を予告'],
    '같은 사람이 다시 언급': ['Same person followed up', '同じ人が再び言及'], '후속 언급까지': ['Time to follow-up', '再言及までの時間'],
    '그 사이 메시지': ['Messages in between', '間に交わしたメッセージ'], '방문 기록': ['Visit record', '訪問記録'],
    '입장': ['Joined', '入室'], '퇴장': ['Left', '退出'], '기록상 체류': ['Recorded stay', '記録上の滞在時間'],
    '화제가 꺾인 순간': ['When the topic took a turn', '話題が変わった瞬間'], '취침·기상 보고': ['Reported sleep and wake times', '就寝と起床を報告'],
    '다른 참여자가 기술 용어로 반응': ['Another person replied with a technical term', '別の参加者が専門用語で反応'],
    '반응까지': ['Messages to the response', '反応までのメッセージ'], '경과 시간': ['Elapsed time', '経過時間'],
    '대화가 이어진 순서': ['How the exchange unfolded', '会話の流れ'], '게임 제안': ['Game proposed', 'ゲームを提案'],
    '다른 안건': ['New topic', '別の話題'], '시작 재확인': ['Checked the start again', '開始を再確認'], '재확인까지': ['Time to check again', '再確認までの時間'],
    '퀴즈 제안': ['Quiz posed', 'クイズを出題'], '다른 참여자의 추측': ['Another person guessed', '別の参加者が推測'],
    '출제자가 답 공개': ['The quiz setter revealed the answer', '出題者が答えを公開'], '답 공개까지': ['Time to the answer', '答えの公開まで'],
    '지나친 역부터 이동 경과까지': ['From missed stop to travel update', '乗り過ごしから移動報告まで'],
    '역을 지나쳤다고 알림': ['Reported missing a stop', '駅を乗り過ごしたと報告'], '같은 사람이 이동 경과 보고': ['Same person gave a travel update', '同じ人が移動の経過を報告'],
    '경과 보고까지': ['Messages to the update', '経過報告までのメッセージ'],
    '평소와 최고 영업일': ['Average vs. busiest day', '平均と最も活発な日の比較'], '최고 영업일 기록': ['Busiest-day record', '最も活発な日の記録'],
    '최고 영업일': ['Busiest day', '最も活発な日'], '활동일 평균': ['Average per active day', '活動日あたりの平均'],
    '기록 날짜': ['Recorded date', '記録日'], '참여 인원': ['Participants', '参加人数'],
    // 1:1 대결
    '1:1 대결': ['1:1 battle', '1:1 対決'], '8라운드 · 이긴 쪽 1점': ['8 rounds · 1 point each', '8ラウンド · 勝つと1点'], '최종 판정': ['Final verdict', '最終判定'],
    '경기 시작 →': ['Start →', '試合開始 →'], '다음 라운드 →': ['Next round →', '次のラウンド →'], '최종 판정 →': ['Final verdict →', '最終判定 →'], '처음부터 다시 보기': ['Watch again', '最初から見る'], '결과 바로 보기': ['Skip to result', '結果へ'],
    '무승부': ['DRAW', '引き分け'], '데이터 부족 · 건너뜀': ['Not enough data · skipped', 'データ不足 · スキップ'], '환상의 균형': ['Perfectly even', '完璧なバランス'], '둘의 조합 유형': ['Your duo type', 'ふたりの組み合わせ'],
    '장문 비율 · 60자 이상': ['Long messages · 60+ chars', '長文の割合 · 60字以上'], '단답 비율 · 5자 이하': ['Short replies · ≤5 chars', '短答の割合 · 5字以下'],
    // 이름이 들어가는 문장 (IB.t(키, 값)으로 씀)
    '{name}의 {title}': ["{name}'s {title}", '{name}の{title}'], '{issuer} 발급': ['Issued by {issuer}', '{issuer} 発行'],
    '{room}에서': ['in {room}', '{room}にて'], '{name} 승': ['{name} wins', '{name}の勝ち'],
    'COMPLAINT · 가상': ['COMPLAINT · FICTIONAL', 'COMPLAINT · 架空'], 'DIAGNOSIS · 가상': ['DIAGNOSIS · FICTIONAL', 'DIAGNOSIS · 架空'], 'TITLE · 칭호': ['TITLE', 'TITLE · 称号'],
    '{issuer}장 (인)': ['Head, {issuer} (seal)', '{issuer}長 (印)'], '수령인 {name} (인)': ['Recipient {name} (seal)', '受領者 {name} (印)'],
    // 통계 그림
    '을 쌓으면': [' stacked', 'を積むと'], '10분 동안': ['In 10 min', '10分間で'],
    '2분 안에 웃은 사람': ['Laughed within 2 min', '2分以内に笑った人'], '1월 1일': ['Jan 1', '1月1日'], '하위': ['Bottom', '下位'], '나머지': ['Rest', 'その他']
  };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var en = 1, ja = 2;
  /* 숫자가 섞인 글: [정규식, English, 日本語] ($1…, 또는 함수) */
  var PAT = [
    [/^(\d+)월 (\d+)일$/, function (m) { return MON[m[1] - 1] + ' ' + m[2]; }, '$1月$2日'],
    [/^(\d+)월 (\d+)일–(\d+)월 (\d+)일$/, function (m) { return MON[m[1] - 1] + ' ' + m[2] + '–' + MON[m[3] - 1] + ' ' + m[4]; }, '$1月$2日–$3月$4日'],
    [/^(\d{4})\. (\d+)\. (\d+)\.$/, '$1-$2-$3', '$1年$2月$3日'],
    [/^(\d{4})\. (\d+)\. (\d+)\. ~ (\d{4})\. (\d+)\. (\d+)\.$/, '$1-$2-$3 ~ $4-$5-$6', '$1年$2月$3日 〜 $4年$5月$6日'],
    [/^(\d+)월$/, function (m) { return MON[m[1] - 1]; }, '$1月'],
    [/^(\d+)위$/, '#$1', '$1位'],
    [/^(\d+)명 중 (\d+)위$/, '#$2 of $1', '$1人中$2位'],
    [/^(\d+)명 중 (\d+)명$/, '$2 of $1', '$1人中$2人'],
    [/^최장 ([\d,]+)(일|주) · 총 ([\d,]+)번 이어짐$/, function (m) { return 'Longest ' + m[1] + (m[2] === '일' ? ' days' : ' wks') + ' · ' + m[3] + ' streaks'; }, function (m) { return '最長' + m[1] + (m[2] === '일' ? '日' : '週') + ' · 計' + m[3] + '回'; }],
    [/^([\d,]+)(일|주) 쉼$/, function (m) { return m[1] + (m[2] === '일' ? 'd' : 'w') + ' off'; }, function (m) { return m[1] + (m[2] === '일' ? '日' : '週') + '休み'; }],
    [/^기준 (.+) (이상|이하) · 내 기록 (.+)$/, function (m) { return 'Bar ' + tr(m[1]) + (m[2] === '이상' ? '+' : ' or less') + ' · mine ' + tr(m[3]); }, function (m) { return '基準 ' + tr(m[1]) + (m[2] === '이상' ? '以上' : '以下') + ' · 自分 ' + tr(m[3]); }],
    [/^┆ 발급 기준 (.+)$/, '┆ Bar $1', '┆ 発行基準 $1'],
    [/^([\d.]+)배\+?$/, '$1×', '$1倍'], [/^10배\+$/, '10×+', '10倍+'],
    [/^발급 순번 #([\d,]+)$/, 'Serial #$1', '発行番号 #$1'],
    [/^제 2026-(\d+)호$/, 'No. 2026-$1', '第2026-$1号'],
    [/^(칭호 수여|표창 대상|인증 대상|진단 대상) · (.+)$/, function (m) { return ({ '칭호 수여': 'Granted to ', '표창 대상': 'Awarded to ', '인증 대상': 'Certified: ', '진단 대상': 'Patient: ' })[m[1]] + m[2]; }, function (m) { return ({ '칭호 수여': '授与 · ', '표창 대상': '表彰 · ', '인증 대상': '認証 · ', '진단 대상': '診断 · ' })[m[1]] + m[2]; }],
    [/^피고발인 (.+)$/, 'Accused: $1', '被告発人 $1'],
    [/^수령인 (.+) \(인\)$/, 'Recipient $1 (seal)', '受領者 $1 (印)'],
    [/^가상 대화법 제(\d+)조 제(\d+)항$/, 'Fictional Chat Act Art. $1 §$2', '架空会話法 第$1条 第$2項'],
    [/^K-CHAT-(\d+) · 중증도 (.+)$/, 'K-CHAT-$1 · severity $2', 'K-CHAT-$1 · 重症度 $2'],
    // 대결
    [/^ROUND (\d+) \/ (\d+)$/, 'ROUND $1 / $2', 'ROUND $1 / $2'],
    [/^말풍선 ([\d,]+)개$/, '$1 messages', '吹き出し$1個'],
    // 단위가 붙은 숫자
    [/^([\d,.]+)개$/, '$1', '$1件'], [/^([\d,.]+)장$/, '$1', '$1枚'], [/^([\d,.]+)자$/, '$1 chars', '$1字'], [/^([\d,.]+)일$/, '$1 days', '$1日'],
    [/^([\d,.]+)주$/, '$1 wks', '$1週'], [/^([\d,.]+)회$/, '$1×', '$1回'], [/^([\d,.]+)명$/, '$1 people', '$1人'], [/^([\d,.]+)분$/, '$1 min', '$1分'],
    [/^([\d,.]+)건$/, '$1', '$1件'], [/^([\d,.]+)시간$/, '$1 h', '$1時間'], [/^([\d,.]+)연속$/, '$1 in a row', '$1連続'],
    [/^([\d,.]+)개 · ([\d,.]+)일( · 자격 미달)?$/, function (m) { return m[1] + ' msgs · ' + m[2] + ' days' + (m[3] ? ' · not eligible' : ''); }, function (m) { return m[1] + '件 · ' + m[2] + '日' + (m[3] ? ' · 対象外' : ''); }],
    [/^신청 가능 · (\d+)명$/, '$1 eligible', '申請可 · $1人'],
    [/^(인증서|진단서) · (.+) · (\d+) \/ (\d+)$/, function (m) { return (m[1] === '인증서' ? 'Certificates' : 'Diagnoses') + ' · ' + m[2] + ' · ' + m[3] + ' / ' + m[4]; }, function (m) { return (m[1] === '인증서' ? '証明書' : '診断書') + ' · ' + m[2] + ' · ' + m[3] + ' / ' + m[4]; }],
    [/^표창장 · 채팅방 공통 · (\d+) \/ (\d+)$/, 'Awards · whole room · $1 / $2', '表彰状 · ルーム共通 · $1 / $2'],
    [/^인증서 심사 중 · (\d)\/5 ?(.*)$/, function (m) { return 'Reviewing · ' + m[1] + '/5 ' + tr(m[2]); }, function (m) { return '審査中 · ' + m[1] + '/5 ' + tr(m[2]); }],
    [/^심사 완료 · (\d+)명$/, 'Done · $1 people', '審査完了 · $1人'],
    [/^메시지 ([\d,]+)개$/, '$1 messages', 'メッセージ $1件'],
    [/^([\d,]+)명$/, '$1 people', '$1人'],
    [/^마지막 (\d{4}-\d{2}-\d{2})$/, 'Last $1', '最終 $1'],
    [/^대화방 ([\d,]+)개 · 분석 가능 ([\d,]+)개$/, '$1 rooms · $2 ready', '$1ルーム · 分析可 $2'],
    [/^(압도도|희귀도|재미) ([\d.]+)$/, function (m) { return tr(m[1]) + ' ' + m[2]; }, function (m) { return tr(m[1]) + ' ' + m[2]; }],
    [/^(\d+)월 (\d+)일 ~ (\d+)월 (\d+)일$/, function (m) { return MON[m[1] - 1] + ' ' + m[2] + ' ~ ' + MON[m[3] - 1] + ' ' + m[4]; }, '$1月$2日 〜 $3月$4日'],
    [/^(\d{4})\. (\d+)\. (\d+)\. (\d+:\d+)$/, '$1-$2-$3 $4', '$1年$2月$3日 $4'],
    [/^최초 확인 기록 (.+) · (.+) 기준$/, function (m) { return 'First record ' + tr(m[1]) + ' · as of ' + tr(m[2]); }, function (m) { return '最初の記録 ' + tr(m[1]) + ' · ' + tr(m[2]) + ' 時点'; }],
    [/^첫 메시지 · (.+)$/, 'First message · $1', '最初のメッセージ · $1'],
    [/^([\d,]+)자 · 전체 글자 수의 ([\d.]+%)$/, '$1 chars · $2 of all', '$1字 · 全体の$2'],
    [/^(\d+)월 (\d+)%$/, function (m) { return MON[m[1] - 1] + ' ' + m[2] + '%'; }, '$1月 $2%'],
    [/^(\d+)명이 보낸 2026년 메시지 전체$/, 'All 2026 messages from $1 people', '$1人が送った2026年の全メッセージ'],
    [/^(.+)의 메시지 · (.+)$/, function (m) { return m[1] + ' · ' + tr(m[2]); }, function (m) { return m[1] + 'のメッセージ · ' + tr(m[2]); }],
    [/^(.+)부터 10분 이내$/, function (m) { return '10 min from ' + tr(m[1]); }, function (m) { return tr(m[1]) + 'から10分'; }],
    [/^([\d,]+)자 · 200자 원고지 기준$/, '$1 chars · 200-char sheets', '$1字 · 200字原稿用紙換算'],
    [/^([\d,]+)자 · ([\d.]+%)$/, '$1 chars · $2', '$1字 · $2'],
    [/^광고 영역(.*)$/, function (m) { return 'Ad' + m[1].replace('페이지 하단', 'bottom'); }, function (m) { return '広告' + m[1].replace('페이지 하단', 'ページ下'); }],
    [/^페이지 이동 시 표시 · 테스트 자리$/, 'Shown between pages · placeholder', 'ページ移動時に表示 · テスト枠'],
    [/^약 ([\d.]+)cm$/, '≈ $1 cm', '約$1cm'], [/^1분에 ([\d.]+)개$/, '$1 / min', '1分に$1件'],
    [/^나머지 (\d+)%$/, 'Rest $1%', 'その他 $1%'], [/^상위 (\d+)%$/, 'Top $1%', '上位 $1%'], [/^([\d,]+) \/ 365일$/, '$1 / 365 days', '$1 / 365日'],
    [/^● 1개 = 말풍선 ([\d,]+)개$/, '● = $1 messages', '● 1個 = 吹き出し$1個'],
    [/^(\d+) \/ (\d+)$/, '$1 / $2', '$1 / $2']
  ];

  var CONTENT = (window.IB_CONTENT && window.IB_CONTENT[lang]) || {};
  var col = lang === 'en' ? en : ja;
  function lookup(s) {
    if (Object.prototype.hasOwnProperty.call(CONTENT, s) && CONTENT[s]) return CONTENT[s];
    var u = UI[s]; if (u && u[col - 1]) return u[col - 1];
    return null;
  }
  function tr(s) {
    if (lang === 'ko' || !s) return s;
    var hit = lookup(s); if (hit != null) return hit;
    for (var i = 0; i < PAT.length; i++) {
      var p = PAT[i], m = p[0].exec(s); if (!m) continue;
      var out = p[col];
      if (typeof out === 'function') return out(m);
      return out.replace(/\$(\d)/g, function (_, k) { var v = m[+k]; return v && v !== s ? tr(v) : v; });
    }
    return s;
  }
  IB.t = function (s, vars) { var r = lang === 'ko' ? s : (lookup(s) || tr(s)); if (vars) r = r.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] == null ? '' : vars[k]; }); return r; };
  IB.tc = function (s) { return tr(s); };

  /* ---------- 화면에 그려진 글 바꾸기 ---------- */
  var HANGUL = /[가-힣]/, ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
  function textNode(n) {
    var v = n.nodeValue; if (!v || !HANGUL.test(v)) return;
    var a = v.match(/^\s*/)[0], z = v.match(/\s*$/)[0], core = v.trim(), out = tr(core);
    if (out !== core) n.nodeValue = a + out + z;
  }
  function el(e) {
    if (e.nodeType !== 1) return;
    if (e.closest && e.closest('script,style,[data-no-i18n]')) return;
    ATTRS.forEach(function (k) { var v = e.getAttribute && e.getAttribute(k); if (v && HANGUL.test(v)) { var o = tr(v.trim()); if (o !== v.trim()) e.setAttribute(k, o); } });
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    for (var n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType === 3) { var p = n.parentNode; if (p && /^(SCRIPT|STYLE)$/.test(p.nodeName)) continue; textNode(n); }
      else if (n !== e) ATTRS.forEach(function (k) { var v = n.getAttribute(k); if (v && HANGUL.test(v)) { var o = tr(v.trim()); if (o !== v.trim()) n.setAttribute(k, o); } });
    }
  }
  IB.translate = function (root) { if (lang !== 'ko') el(root || document.body); };

  /* ---------- 언어 바꾸기 ---------- */
  IB.setLang = function (l) {
    try { localStorage.setItem('ibang-lang', l); } catch (e) {}
    var u = new URL(location.href); u.searchParams.set('lang', l); location.href = u.toString();
  };
  function switcher() {
    if (document.querySelector('.ib-lang')) return;
    var box = document.createElement('div'); box.className = 'ib-lang'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Language'); box.setAttribute('data-no-i18n', '');
    box.innerHTML = [['ko', '한'], ['en', 'EN'], ['ja', '日']].map(function (x) { return '<button type="button" lang="' + x[0] + '" aria-pressed="' + (x[0] === lang) + '" data-l="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b && b.dataset.l !== lang) IB.setLang(b.dataset.l); });
    var slot = document.querySelector('[data-lang-slot]'); (slot || document.body).appendChild(box);
    if (!slot) box.classList.add('float');
  }
  var css = document.createElement('style');
  css.textContent = '.ib-lang{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:rgba(0,0,0,.28);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
    '.ib-lang.float{position:fixed;left:12px;bottom:12px;z-index:40}' +
    '.ib-lang button{min-width:34px;min-height:30px;padding:0 8px;border:0;border-radius:999px;background:transparent;color:#fff;font:700 12px/1 "Noto Sans KR",system-ui,sans-serif;cursor:pointer;opacity:.75}' +
    '.ib-lang button[aria-pressed=true]{background:#fff;color:#272727;opacity:1}' +
    'html:lang(ja) body{font-family:"Noto Sans JP","Noto Sans KR",system-ui,sans-serif}html:lang(en) div.top>h1{font-size:clamp(44px,9.2vw,134px);letter-spacing:-.045em}html:lang(ja) div.top>h1{font-size:clamp(34px,6.6vw,96px);letter-spacing:-.04em}@media(max-width:700px){html:lang(ja) div.top>h1{font-size:7.4vw}html:lang(en) div.top>h1{font-size:9.6vw}}';
  document.head.appendChild(css);
  if (lang === 'ja') { var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap'; document.head.appendChild(lk); }

  function start() {
    switcher();
    if (lang === 'ko') return;
    if (document.title && HANGUL.test(document.title)) document.title = lookup(document.title) || document.title.split(' · ').map(tr).join(' · ');
    el(document.body);
    var pend = [], sched = false;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') pend.push(m.target);
        else if (m.type === 'attributes') pend.push(m.target);
        else m.addedNodes.forEach(function (n) { pend.push(n); });
      });
      if (sched) return; sched = true;
      requestAnimationFrame(function () { sched = false; var list = pend; pend = []; list.forEach(function (n) { if (!n.isConnected) return; if (n.nodeType === 3) textNode(n); else el(n); }); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
