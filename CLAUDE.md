# SPORTS LIVE! — Claude 작업 안내

이 저장소는 한국어 스포츠 대시보드 웹 앱(PWA) **SPORTS LIVE!** 입니다.
소유자는 **집 컴퓨터(메인)와 다른 컴퓨터 두 대**에서 Claude와 작업합니다. **GitHub `main` 브랜치가 기준본**입니다.

- 공개 링크: https://gustjrwjs.github.io/Sports-Dashboard/static/
- 저장소: https://github.com/gustjrwjs/Sports-Dashboard (GitHub Pages: main / root)
- 소유자와는 **한국어**로, 쉬운 말로 대화합니다.

## 📋 다음 할 일 (소유자가 요청함 · 묻지 말고 순서대로 진행, 끝나면 이 목록에서 지우기)

1. **(소유자가 할 일)** `supabase_rank.sql`을 Supabase SQL Editor에서 실행해야 예측 랭킹이 켜짐(실행 전엔 홈 카드가 숨겨짐). 2026-11-13 확인: 회원 SQL은 실서버 동작 확인 완료, 랭킹은 아직 `preds`·`pred_rank` 없음(실행 안 됐거나 pg_cron/pg_net 확장 오류 추정). 실행 뒤 실제 서버에서 `pred_rank` 호출·10분 자동 채점(cron.job `sl-pred-grade`) 확인할 것.
2. **(소유자가 할 일)** 바뀐 `supabase_account.sql` 다시 실행 → 앱 👤 내 계정 → '운영자 계정으로 등록' → 운영자 비밀번호 입력. (비번 모르면 SQL Editor에서 `update public.accounts set is_admin = true where uid = '아이디';`)
3. (검토 중 · 소유자가 "일단 좀 보자") 경기별 응원 채팅방(Supabase). 결정 전엔 만들지 말 것.
4. (보류 · 소유자 결정 2026-11-13) K리그·KBO·NPB 정식 추가: API-Sports 키 발급 완료(GitHub Secret `API_FOOTBALL_KEY`, 축구·야구 같은 키). 확인 결과 Free 플랜은 2022~2024 시즌만 접근 가능(2026 요청 시 "Free plans do not have access to this season"), 축구·야구 한도 각각 하루 100회. 리그 번호: K리그1=292, K리그2=293(부상 데이터 없음), KBO=5, NPB=2. 유료(Football Pro 약 $19, Baseball Pro 약 $15) 결제하면 GitHub Actions로 하루 1~2회 받아 `static/data/*.json`에 저장하는 방식으로 연결 예정.
5. (일부 완료 2026-11-25) 축구 부상: ESPN 기사에서 자동으로 찾기(`soccerInjNews`, docs/FEATURES.md) 적용 — 케인 발목 수술·노이어 발 부상 확인. 기사에 없는 부상까지 원하면 남은 후보: ① 운영자 부상 메모 ② EPL FPL 공개 API ③ API-Sports 유료. 봇 차단 사이트 긁기는 하지 않음.
6. (보류 · 소유자 "괜찮아" 2026-11-26) FIBA 농구 월드컵: ESPN `basketball/fiba`(FIBA World Cup)는 본선만(2026 여자 WC 기록, 2027 남자 본선 8~9월) · **예선(한국 포함)은 ESPN에 없음**(11/26~12/2 0경기 확인). 내년 여름 남자 본선 전에 소유자가 원하면 추가.
7. (참고, 소유자가 원하면) ESPN에 있는 아시아 리그: AFC 챔피언스리그(`afc.champions`, K리그 팀 출전), J리그(`jpn.1`), 사우디(`ksa.1`), A리그(`aus.1`), 중국(`chn.1`).

## 📚 상세 메모·인수인계 (필요할 때만 읽기 — 토큰 절약)

- **`HANDOFF.md`** — 인수인계 보고서(현재 상태·최근 변경·남은 일). 새 대화창에서 시작할 때 이것부터 읽기. **2일에 한 번 갱신**.
- **`docs/FEATURES.md`** — 기능별 구현 메모(함수 이름·저장 키·SQL 등). 해당 기능을 고칠 때 그 부분만 `grep`해서 읽기. 새 기능을 만들면 여기에 한 줄 추가.

각 작업 후: 로컬 테스트(PC·모바일 375px) → GitHub 업로드 → 공개 링크 확인 → 한국어로 결과 보고 + 링크.

토큰 절약: 대화가 길어지면(또는 2일마다) 소유자에게 "새 대화창에서 이어서 할까요?"라고 물어봄. 새 창은 `HANDOFF.md`만 읽고 시작하면 됨.

## 작업 규칙 (소유자가 정한 것)

1. **작업 시작 전에 GitHub의 최신 파일로 로컬을 맞춥니다.** 다른 컴퓨터에서 고친 내용이 있을 수 있습니다.
   - Git이 없으면 PowerShell로 받습니다. 예:
     `Invoke-WebRequest https://raw.githubusercontent.com/gustjrwjs/Sports-Dashboard/main/static/index.html -OutFile static/index.html`
     (README.md, LICENSE, app.py, supabase_setup.sql, CLAUDE.md, static/manifest.webmanifest, static/sw.js, static/css/style.css, static/js/*.js, static/icons/*.png 도 같은 방식)
   - 로컬 파일이 GitHub보다 새로운 경우(아직 안 올린 수정)엔 덮어쓰기 전에 소유자에게 확인합니다.
2. **수정하면 묻지 말고 GitHub에도 바로 올립니다.** 그 뒤 공개 링크에서 반영됐는지 확인합니다(배포에 30~60초).
3. **업데이트가 끝나면 항상 마지막에 공개 링크를 줍니다.**
4. **저작권 표시 유지**: All rights reserved (© 2026 gustjrwjs). MIT/오픈소스로 되돌리지 않습니다.

## 코드 보호·배포 (⏸ 보류 · 소유자 결정 2026-11-13: 차차 진행)

- 난독화 빌드(`build.mjs`)만 준비됨. **비공개 전환·Cloudflare 이전은 아직 안 함** → 지금은 GitHub Pages(`static/` 원본) 그대로 배포. 소유자가 다시 요청하면 아래 순서로 진행(Cloudflare 먼저 → 새 주소 확인 → 비공개).

- 저장소는 **비공개(Private)** 로 전환 예정(소유자가 GitHub Settings에서 직접). 비공개가 되면 GitHub Pages(무료)는 꺼짐.
- 배포는 **Cloudflare Pages**(무료, 비공개 저장소 연결 가능): Build command `npm run build`, Output `dist`, main에 push하면 자동 배포.
- `build.mjs`: `static/` → `dist/`, `js/*.js` 파일별 난독화(javascript-obfuscator 5.8.1, renameGlobals:false), CSS 압축, 주석 제거, `MODE="direct"`(배포 사이트엔 /espn 중계 없음), `_headers`(index·sw no-cache). **원본은 `static/`만 고침**, `dist/`는 커밋하지 않음.
- 주소가 바뀌면 기기마다 로컬 저장(My·응원팀)이 새로 시작됨 → 기기 연동 코드로 옮기면 됨. 새 주소가 정해지면 이 파일·README·LICENSE의 공개 링크를 바꿀 것.
- 비공개 전환 뒤엔 `raw.githubusercontent.com` PowerShell 다운로드가 안 됨 → Git(또는 GitHub Desktop)으로 `git pull`.

## 업로드 방법 (Git 미설치 컴퓨터)

소유자의 Chrome(GitHub 로그인됨) + Claude in Chrome 확장으로 올립니다.
- 루트 파일: `https://github.com/gustjrwjs/Sports-Dashboard/upload/main` → "Choose your files" 입력에 file_upload → **Commit directly to the main branch** → 요약 입력 → Commit changes
- `static/` 파일: `.../upload/main/static`, 스크립트: `.../upload/main/static/js`, 스타일: `.../upload/main/static/css`, 아이콘: `.../upload/main/static/icons` (폴더별로 따로 올려야 함)
- Git이 설치된 컴퓨터라면 `git pull` → 수정 → `git commit` → `git push` 로 해도 됩니다.

## 구조

- **화면 파일은 기능별로 나뉘어 있음 (2026-12-10).** 고칠 기능의 파일만 열면 됨. 파일들은 아래 순서로 차례대로 읽히고 전역 이름을 같이 씀(모듈 아님) → **불러올 때 바로 실행되는 코드는 앞 파일에 있는 것만 쓸 것**(함수 안에서 부르는 건 상관없음).
  - `static/index.html` — HTML 뼈대만(헤더·메뉴·모달 자리) + 카톡 바깥 브라우저 열기 작은 스크립트.
  - `static/css/style.css` — 모든 스타일(다크 모드 `:root` 변수 포함).
  - `static/js/` (읽는 순서대로):
    `config.js` 리그 설정(`LEAGUES`·`SPORT_GROUPS`) → `names.js` 한국어 이름·발음 → `core.js` 공통 도우미·ESPN 받기(`espn()`·`MODE`)·리그 상태·광고·팀 일정·`loadForms` →
    `league.js` 순위표·일정·토너먼트·떠 있는 버튼 → `modal.js` 팝업·팀 정보·배당 → `lineup.js` 선수 사진·라인업·부상 기사·농구·야구 → `live.js` LIVE 탭 →
    `my.js` My 경기 → `community.js` 커뮤니티(`const SB` Supabase 주소) → `account.js` 기기 연동·회원 → `relay.js` FIFA 랭킹·문자중계·경기 기록 → `fav.js` 응원팀·알림 →
    `predict.js` 빅매치·예측·랭킹 → `home.js` 홈·검색·캡처 담기 → `pip.js` 미니 라이브 → `main.js` 로딩·시작·앱 설치.
  - 함수가 어느 파일에 있는지 모르면: `grep -n "function 이름" static/js/*.js`
  - **js/css를 고치면 올리기 전에 `python tools/stamp.py`** 실행 → index.html의 `?v=` 번호가 바뀌어 휴대폰이 예전 파일과 섞어 쓰지 않음. 새 js 파일을 만들면 index.html에 `<script src>` 줄 추가(순서 주의).
- `static/manifest.webmanifest`, `static/sw.js`, `static/icons/` — 휴대폰 앱 설치(PWA). 캐시 이름(`shell-vN`)은 아이콘·셸 구조가 바뀔 때만 올림(현재 v4). js/css는 `?v=` 없이 주소만으로 저장해 두었다가 인터넷이 안 될 때 씀.
- `app.py` — 로컬 테스트 서버(표준 라이브러리). `python app.py --no-browser` (PORT 환경변수, 기본 8765). `/espn/...` 를 ESPN API로 중계.
- `supabase_setup.sql` — 커뮤니티 게시판 DB 설정. Supabase 프로젝트 URL·publishable 키는 `static/js/community.js`의 `const SB`.
  - service_role 키나 운영자 비밀번호는 절대 요구·저장하지 않습니다. DB 변경은 소유자가 Supabase SQL Editor에서 실행.

## 데이터

- ESPN 공개 API(`site.api.espn.com/apis/...`, 키 없음, CORS 허용). 순위 `apis/v2/sports/{sport}/{slug}/standings`, 일정 `scoreboard?dates=YYYYMMDD|YYYYMM`(기간 범위는 400), 팀 일정, 경기 상세 `summary?event=`.
- 선수 한국어 이름·사진: 위키데이터 SPARQL. 배당: ESPN pickcenter(DraftKings 경기 전 기준).
- KBO는 무료 공개 데이터가 없어 보류(봇 차단 우회 스크래핑 금지).

## 테스트

- 로컬 서버 띄우고 브라우저로 PC 폭과 모바일(375px) 폭 모두 확인. 가로 넘침 없게.
- 다크 모드 색은 `:root` 변수 사용.
