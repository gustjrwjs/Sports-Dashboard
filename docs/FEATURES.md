# SPORTS LIVE! 기능별 상세 메모

> CLAUDE.md에서 옮김(2026-11-14, 토큰 절약). **고칠 기능이 있을 때 그 부분만 찾아 읽기** (예: `grep -n "회원" docs/FEATURES.md`).

완료(2026-11-12): EFL 챔피언십(`eng.2`) 추가, K리그1·2·NPB "준비 중"(ESPN `baseball` 리그 12개에 NPB 없음, `jpn.npb`/`npb` 빈 응답), 대진표 미리보기.

대진표 미리보기(`buildPlan`·`planResolve`·`renderPlan`): 확정 전에는 현재 순위로 채운 **예상 대진**(점선 칸, "확정되면 업데이트")을 보여주고, 실제 경기가 생기면 팀 id로 찾아 그 자리를 실제 대결로 교체(5분마다 재확인). 순위로 대진이 정해지는 대회(`FIXED_BR`: NBA·MLB·MLS·승격 PO)는 끝날 때까지 이 방식, 추첨 대회(챔스·유로파·네이션스리그)는 본선 대진이 나오면 실제 대진표 + 남은 라운드 빈칸. 챔피언십은 2026-27부터 6팀 PO(5v8·6v7 엘리미네이터 → 3위는 남은 팀 중 낮은 순위와 준결승 → 웸블리 결승). ESPN이 MLS를 다음 시즌 연도로 넘겨도 지난 연도 PO가 진행 중이면 그걸 씀(`ongoing`).

완료(2026-11-13): 농구 경기 전 예상 선발·명단(`fillBbPre`), CONCACAF 네이션스리그(`cnl`, `isNL()`로 UNL과 공용), 경기 검색(`openSearch`), 미니 라이브 PiP(`openPip`, Document PiP → 안 되면 `#pipbox`), 베팅내역 캡처 인식(`importSlips`: Tesseract.js 5.1.1 jsdelivr에서 필요할 때만 로드, 3배 확대·흑백 전처리, 같은 줄의 두 팀만 짝짓기, 한 글자 차이 표기 허용). 세 기능 모두 `loadIndex()`(전체 리그 이번 달 경기 목록) 공용.
- (2026-12-10) 코드는 `static/js/*.js` 기능별 파일로 나뉨. 아래 함수가 어느 파일에 있는지는 `grep -n "function 이름" static/js/*.js`.
- 쿼터·이닝별 점수표 `periodTable()`(LIVE 카드·My·경기 상세 공용). 휴대폰은 붙여넣기 칸을 누르면 바로 갤러리(사진 선택) 열림(`TOUCH`).
- PiP 창 위의 주소 바·창 틀, 창 투명도는 브라우저(OS 창)가 정하는 것이라 웹에서 못 바꿈 — 소유자에게 설명함.
- 문자중계 `pbpBuild`(축구 commentary·keyEvents / 농구·야구 plays → 한국어 템플릿, `pickT`로 장면마다 고정 멘트), 카드 위 초록 한 줄 `pbpTicker`(작은 장면 low는 뒤로), 상세 창 `pbpSection` + `pbpLoop` 20초 갱신. AI 챗봇 중계는 키 숨길 서버 필요해서 보류.
- 국가대표 친선경기 `intfr`(ESPN `fifa.friendly`, `nostand:true` → 순위표 탭 숨김·팀 분석은 이번 주 경기 팀). FIFA 랭킹 `loadFifa()`: 위키백과 `Module:SportsRankings/data/FIFA_World_Rankings`를 api.php `origin=*`(CORS)로 받음. FIFA 공식 API는 CORS 없음·봇 차단이라 쓰지 않음. 팀 이름 맞추기 `fnorm` + 모듈의 코드 별칭 + `FIFA_EXTRA`.
- 축구 경기 상세 `fillSoccerIntel`: 주목할 선수 = summary.leaders(득점·도움·슈팅·선방 팀 내 1위), 결장 의심 = 최근 4경기 라인업 비교(이전 3경기 중 2선발 이상인데 직전 경기 미출전 → 명단 제외/벤치, 직전 퇴장 → 출장정지 가능). ESPN은 축구 부상 데이터가 사실상 없음(경기 전·후 summary.injuries 빈 값 확인).
- 홈 탭 `renderHome`(첫 화면, 주소에 리그 없으면 홈): `loadIndex()` 목록에서 오늘(기기 날짜) + 진행 중. 종목·상태 필터, 내 경기·진행 중·곧 시작(`countdown`)·리그별 묶음. 홈에선 `#lgbar` 숨김, 리그 버튼 누르면 순위표로. My 경기 선택/전체 삭제 `data-myact`.
- 응원팀 `FAVS`(favTeams.v1, `favBtn`/`favCard`), 알림 `NOTI`(noti.v1, 기본 off, `notiTick` 30초: My+응원팀 경기 점수 스냅샷 비교 → `pushNoti`(SW showNotification, sw.js notificationclick)), 빅매치 `loadBig`(리그 순위·FIFA·승률), 예측 `PICKS[].bet` + `BETLOG`(betLog.v1, `gradeBets`, 홈 `betStats` — 오늘·최근 7일·전체 + 종목별 ⚽🏀⚾, 모두 승패·언오버 합산(소유자 요청)).
- 머리글(header.top)은 고정하지 않음(스크롤하면 같이 올라감, 소유자 요청). 메뉴 2단: 맨 위 `#gnav`(홈·리그·My·커뮤니티, 항상) / 리그 화면(`LG_TABS` 순위표·일정·팀 분석·LIVE)에서만 `#lghead`·`#lgbar`·`#tabs`. 리그 버튼은 마지막 리그 탭(`S.lastLgTab`) 기억.
- My 묶음: `PICKS[].grp`(기본 1), 빈 묶음 `MYGRPS`(my.groups), ☆ 담기 대상 `addGrp()`(my.addGrp = 마지막으로 고른 묶음), 새 번호 `freeGrps`(빈 가장 작은 번호), 삭제 후 `renumberGrps`. 캡처는 파일마다 따로 OCR → 파일마다 새 묶음.
- 컵대회 `facup`(eng.fa)·`dfbpokal`(ger.dfb_pokal)·`copadelrey`(esp.copa_del_rey)·`coppaitalia`(ita.coppa_italia): `cup:true`+`nostand` → 순위표 탭이 "🏆 대진표"(BR kind `cup`: 16강/FA컵 5라운드~결승), 일정은 `months:CUP_MONTHS`(8월~다음 해 5월). 두 팀 다 TBD인 경기는 대진표에서 제외. ESPN standings 응답 시즌은 `seasonOfResp`(seasons 배열/season 단수/빈 객체).
- 기기 연동 `SYNC`(sync.code/sync.t): Supabase RPC `sync_get`/`sync_put`(supabase_sync.sql, 코드 해시를 키로 JSON 저장). 저장 함수들이 `syncDirty()` → 2초 뒤 push, 앱 열 때·다시 볼 때·1분마다 pull. 마지막 변경 기기 우선(전체 덮어쓰기), 처음 연결 때만 `mergeSync`. QR(qrcode-generator 1.4.4 jsdelivr) 주소 `#sync=코드`. 알림 설정은 기기별.
- My 보기 `S.myView`(my.view, 기본 list) → `myTable()` 한 줄 표, 배당 버튼이 예측(`data-bet`). 클래스 `.oc`는 기존 배당 칩과 겹쳐서 표는 `.moc`.
- 한 줄 표 "중계" 칸(`td.mtx`): 진행 중 = `pbpLatest(k)` 최근 장면, 예정 = 3시간 안이면 카운트다운. 멘트는 상황별(중거리·헤더·PK·멀티골/해트트릭·극장골·동점/역전·쐐기, 클러치·20/30/40점 돌파·런, 만루홈런·초대형 등) 여러 개 중 `pickT`로 고정 선택.
- 라이브스코어 용어는 **중계 멘트(문자중계·중계 칸)에만** 씀. 점수·상태 표시(경기 종료·하프타임·NQ 종료)는 공식 표현 유지(소유자 요청). 멘트 전시/후시/전종/후종/경종·선제골/추격골/동점골/역전골/쐐기골·승부차기, 농구 앤드원·버저비터·연장, 야구 솔로포/투런/스리런/만루포·적시타·희플·병살·KKK·끝내기.
- My 표의 ☆는 왼쪽 첫 칸(sticky left, 소유자 요청), 카드 머리줄도 ☆ 왼쪽. 문자중계 추가 용어: 추가골/만회골/대승·전반 노골·N명으로 싸움, 앤드원·버저비터·더블더블/트리플더블·3점 폭격·클러치 자유투 실패, 백투백·빅이닝·도루/홈스틸·포볼/데드볼, 공통 `pbpExtras`(언오버 오버 확정 + 경종 요약: 홈승/원정승·정배/역배·오버/언더·클린시트/완봉·결승골·대승).
- 중계 멘트 토토·라스 은어(소유자 제공 블로그 기준): ㅅㅅㅅㅅ(골)·옵사/옵취·비판(VAR)·추시·새축(새벽 킥오프)·전두언(전반 2골)·후3옵(후반 3골)·옵퇴근/언더퇴근·마핸/플핸/핸무·무과장·적특, 야구 공교·웃ㅅㅅ·타ㅌㅌㅌ·큰거 ㄷㄷㄷㄷ·볼질/괴볼·희플·타득·393(같은 atBatId 투구 3개·볼 0)·좌플웃/우플웃.
- 놀리는 은어도 중계 멘트에 넣음(소유자 요청): 개리그(0:0 전종·경종, 런 당한 팀), 똥볼(하늘로 뜬 슛·PK 실축), 팀킬(자책골), 자동문·물수비(3골 차), 똥손·벽돌(자유투 0/2), 턴오버 참사(클러치), 가비지 타임(4Q 25점 차), 알까기(실책), 방화(빅이닝). 토사장·진중/구중은 경기 상황과 무관해 제외.
- 화면 밸런스(2026-11-13 점검): 작은 경기 카드 `miniRow`는 가운데 칸에 점수/시간 + 그 아래 상태(종료·● 시간·남은 시간), 홈 리그 묶음 안은 `compact`(리그 줄 생략, ☆ 오른쪽). 휴대폰: 리그 버튼 한 줄 가로 스크롤(고른 리그 자동 맞춤), 경기 상세 머리 가운데 칸 좁게·팀 이름 2줄, 배당표 좁게, 일정 카드 '홈' 표시 숨김, My 버튼 짧은 글자.
- 캡처 이미지는 **절대 서버·저장소로 보내거나 저장하지 않음**(화면에 명시됨, 소유자 요청). 이 원칙 유지.

- 광고 자리 `ADS`/`adSlot(name)`(기본 꺼짐 → 빈 문자열). 자리: home(오늘 일정 리그 3개 뒤)·league(순위표 범례 아래)·matches(일정 둘째 날 뒤)·detail(경기 상세 중계·라인업 뒤, 두 팀 비교 앞)·my(My 맨 아래). `?adtest`로 노란 점선 미리보기. 켜려면 `ADS.on/client/slots` + `<head>`에 애드센스 스크립트. PiP·검색·캡처 창·배당 버튼 옆·글쓰기 창엔 넣지 않음.

- 게시판 📌 공지 고정: `posts.pinned` + RPC `admin_pin_post`(운영자 비밀번호를 서버가 확인, supabase_pin.sql). 목록은 `pinned.desc,created_at.desc`. pinned 칸이 없으면(`TK.pinOk=false`) 고정 없이 불러오고 버튼 숨김.

- 영어 이름 → 한국어 발음 표기(2026-11-13 완료): `hangul(name, en)` 규칙 변환기(사전 `HG_WORD` → 글자를 소리 조각으로 `hgPhones` → 음절 조립 `hgWord`, 메모 `HG_MEMO`). `en` true=영어식(농구·야구, `enSport()`), false=라틴식, 생략=단어마다 `looksEn`으로 자동. `ko()`(팀)·`koFull`/`koShort`(선수, 위키데이터 없을 때)에 적용. **경기장 이름은 영어 그대로**(2026-11-14 소유자 요청), 경기 카드 경기장 줄은 점수 칸 기준 가운데(`.mvenue` grid-column 2/-1). 상태 `stKo`(Final→종료, Canceled→취소 등)·메모 `mnoteKo`(1st Leg→1차전)·DNP 사유 한국어. 이상한 표기는 `HG_WORD`에 단어 추가로 고침.

- 홈 어제·오늘·내일(2026-11-13 완료): `renderHome`이 기기 날짜 기준 -1~+1일(`offOf`) + 진행 중을 모음. 날짜 칩 `data-hday`(3일 전체·어제·오늘·내일, `S.homeDay`), 일정은 날짜별 테두리 상자 `.dayp`(오늘=파란 테두리, 오늘 → 내일 → 어제) 안에 **리그 섞어 시간순 한 줄** `lsRow`(시간·상태 | 종목 공 ⚽🏀⚾ `.lsp` | 리그 표시 | 홈 | 점수 | 원정 | ☆, 진행 중 → 예정 → 종료(맨 아래) 순, `STO`). 휴대폰(≤640px)은 `.lmb`로 두 팀 위아래 두 줄 + 점수 오른쪽(소유자 요청: 리그별 묶음이 난잡). 진행 중 경기는 오늘로 침. `loadIndex`는 1~2일엔 지난달, 19일 이후엔 다음 달도 받음.

- 📊 경기 기록(2026-11-13 완료): `statsSection`(summary `boxscore.teams[].statistics`, 종목별 항목 `ST_DEF`, 야구는 `batting.H`처럼 분류.약자). 홈 파랑(--accent)·원정 주황 양쪽 막대, 큰 값 굵게. 진행 중이면 `pbpLoop`가 20초마다 `#stsec` 교체. 야구 LOB(잔루)는 ESPN 값이 누적이라 뺌.

- 🆚 상대 전적(2026-11-13 완료): 팀 일정 맞대결 + `seriesEvents(sum)`(summary `seasonseries`: 축구 최근 5번 맞대결(지난 시즌 포함)·NBA/MLB 시즌 시리즈) 합침(날짜+팀 쌍으로 중복 제거, id 체계가 달라서). `h2hSummary` 승무패·평균 득실·합계·2.5 오버·양팀 득점·이번 기준점 오버. 두 팀 비교에 '이번 기준점(라인) 오버 n/5' 줄(축구 2.5면 생략).

- ● 실시간 순위(2026-11-13 완료): `liveGroups`가 `D().matches` 중 진행 중 경기 점수를 순위표 행에 더해(축구 승점·득실, 농구·야구 승패·승률) 다시 정렬, `r.delta`로 ▲▼, 경기 중 팀 옆 `● 득:실`. 지난 시즌 보기에선 안 함. 게임차(gb)는 다시 계산 안 함.

- 🏆 예측 랭킹(2026-11-13 코드 완료): `supabase_rank.sql` — 표 `preds`(직접 읽기·쓰기 불가), RPC `pred_put`(시작 전만·닉네임 사칭·주소 형식 검사, 1분 40회 제한)·`pred_rank`(주간 상위 20 + 내 줄). 채점은 서버가 pg_cron 10분마다 `pred_collect`→`pred_fetch`(pg_net으로 ESPN summary) → 시작 시간(ESPN 값) 뒤 변경은 void. 앱: `RANK`(rank.on), 랭킹 전용 비밀값 `rankSecret()`(rank.sec, 기기 연동 `syncState().rank`로 이어짐), `setBet`의 승패 예측 → `predPush`, 홈 `rankCard`(SQL 없으면 숨김), 주 = 월요일 0시 KST(`weekRange`). 로컬 PostgreSQL 16 + net/cron 흉내로 SQL 검증함.

- ▶ 하이라이트(2026-11-13 완료): 종료 경기 상세 머리 아래 `hlLinks` — 유튜브 검색 링크만(한국어 팀명 + "하이라이트" / 영어 팀명 + highlights 연도). 영상 삽입·저장 없음.

- 👤 회원(2026-11-13 코드 완료): `supabase_account.sql` — 아이디(영소문자·숫자·_ 4~16)+비밀번호(6~72, bcrypt, 소유자 요청으로 6자) 가입, 이메일 없음(비번 분실 시 복구 불가 안내). 표 `accounts`(data jsonb = 기기 연동과 같은 `syncState()`)·`acc_tokens`(토큰 sha256, 180일). RPC `acc_signup`·`acc_login`(틀리면 예외 대신 {error} 반환 → 틀린 횟수 기록 유지, 10번 틀리면 15분 잠금)·`acc_get`·`acc_put`(300KB)·`acc_logout`·`acc_nick`·`acc_passwd`(다른 기기 토큰 삭제)·`acc_delete`. 앱: `ACC`(acc.tok/uid/nick), 머리글 👤 `#accBtn`→`openAcc`, 로그인하면 코드 연동 끄고 `syncPush/syncPull`이 acc_put/acc_get 사용, 첫 로그인 때 `mergeSync`로 합침, 닉네임은 게시판 닉네임(tk.nick)과 같게. My의 연동 버튼은 `syncBtn()`. 로컬 PostgreSQL로 SQL 검증함.

- 🛡 운영자 계정(2026-11-13): `accounts.is_admin`, `sl_is_admin(p_pass)`를 "운영자 비밀번호 OR 운영자 계정 토큰"으로 재정의(supabase_account.sql 안, setup.sql 다시 돌리면 account.sql도 다시), `acc_make_admin(token, 운영자비번)`. 앱 `ACC.admin`(acc.admin, acc_login/acc_get의 admin), `adminPass()`가 운영자 계정이면 토큰을 돌려줘 고정·답변·삭제가 비번 없이 됨. 머리글 버튼 🛡(`#accBtn.isadm` — `.adm`은 게시판 '운영자 모드' 배지 클래스라 겹치지 않게).

- 선수 이름 순서(2026-11-13 소유자 요청: 위키백과 이름 그대로, 한국 선수 제대로): `koFull` = 위키데이터 한국어 이름(한국어 레이블/한국어 위키백과 제목) → `krName`(한국 선수 영어 표기 되돌리기: 성 `KR_SUR` + 이름 음절 `KR_SYL`, 붙여 쓴 이름은 `krSplit`, 성 앞/뒤 둘 다, 예 Jung Hoo Lee→이정후) → `hangul`. 위키데이터 조회는 대소문자·악센트 다른 표기도 같이 물음(Son Heung-Min ↔ Son Heung-min), 502면 한 번 재시도, `wd()`는 다른 종목 조회 결과도 확인. 캐시 키 `wdPlayers.v3`.

- 배당 '현재' 문구(2026-11-13): 계산은 그대로, 진행 중은 `지금 무승부/홈 리드`, 핸디 `지금 홈 +0.5 적중`, 언오버 `ouNow` = `지금 0골 · 언더 (3골 더 나면 오버)`(필요 = floor(기준-합계)+1), 축구는 '골' 단위. 결장 의심은 이 경기 라인업이 나오면 `applyLu`로 반영(선발·교체 투입 → 목록에서 뺌, 벤치 → '이 경기 벤치', 명단에 없음 → '이 경기 명단 제외(확정)').

- ▲ 맨 위로(2026-11-14 소유자 요청: 스크롤 긴 모든 페이지): `updateFab`의 `#fabTop`은 모든 탭에서 300px 넘게 내리면 보임(📅 오늘 `#fabToday`는 경기 일정 탭만). 경기 상세 등 창(`#modal`)은 안쪽 `#mtop`(sticky, 400px 넘게 내리면 `.scrolled`).

- My 붙여넣기 칸 위 직접 검색(2026-11-14 소유자 요청): `.impsearch` — 담을 묶음 칩 `drawIsGrp`(`data-isg`, ＋ 새 묶음 = `newGrp()`, 고른 묶음은 my.addGrp = ☆ 담기와 같은 대상) + 입력 `#impq` → `impSearch`(loadIndex에서 진행 중·2주 안 예정, 최대 8개) → `data-isadd`로 `addPickFrom(lg, m, addGrp())`.

- 따라오는 얇은 메뉴(2026-11-14 소유자 요청): 머리글은 그대로 고정 안 함, 대신 `#sbar`(fixed) = 로고 + `#gnav` 복제 + 리그 화면이면 `#tabs` 복제. 원래 메뉴(탭 있으면 #tabs, 없으면 #gnav)가 화면 위로 나가면 `.show`(`sbarShow`). `syncSbar`는 화면 갱신 때 + MutationObserver(배지 숫자·선택)로 다시 그림, 버튼은 같은 data-gnav/data-tab 위임 처리. 보일 때 `scroll-padding-top` 설정.

- 카톡 등 앱 안 브라우저(2026-11-14 소유자 요청: 카톡 공유 시 앱 설치 안 됨): `<head>` 맨 앞 스크립트가 카카오톡이면 `kakaotalk://web/openExternal?url=`(카카오 공식)로 바깥 브라우저 열기, LINE은 `openExternalBrowser=1`. 그래도 남은 경우·네이버·인스타 등은 노란 안내 띠 `#inappbar`(안드로이드 = Chrome intent 링크, 아이폰 = Safari로 여는 법 + 주소 복사). 공유 미리보기 og:title/description/image(icon-512) 추가. 휴대폰(≤480px) 머리글 '앱 설치'는 📲 동그란 버튼, ≤420px에선 📺·↻ 숨김(자동 갱신 있음).

참고: 시즌 메뉴는 `NO_SEASON`(리그별 함수)으로 ESPN에 기록 없는 시즌을 뺌(2026-11-20 확인: 네이션스리그 2018 이전, 북중미 2022 이전·2025, 벨기에 2019). 지난 시즌 데이터는 `S.season` + `D()`가 `"리그@연도"` 칸을 따로 씀(`dkeyOf`). ESPN이 지난 시즌 standings에 현재 시즌 이름·시작일을 붙여 보내므로 `applyStandings`에서 덮어씀.

- 리그 ● 빨간 점(2026-11-15 소유자 요청): `lgLiveDots` — IDX(전체 리그 목록)에서 진행 중 경기가 있는 리그 칩 `.lgc.haslive`·종목 버튼(`data-sgk`)에 빨간 점, 1분마다. 경기 카드 경기장 줄: 4칸 카드는 grid-column 2/-1, 3칸(`.nogrp`·`.strip`)은 1/-1.

- 팀 분석 최근 경기·맞대결 줄 누르면 경기 상세(`resList` → `EVX` 보관, `findMatch`가 마지막에 찾음). 리그 탭 순서: 경기 일정이 맨 앞·기본(`LG_TABS`).
- 팝업(#modal) 열려 있을 때 뒤 페이지 스크롤 잠금: CSS `html:has(dialog[open])` overflow hidden + `dialog{overscroll-behavior:contain}`.
- 따라오는 줄(#sbar) LIVE 옆 리그 선택 상자(`sbarLgSel`, `#sblgSel`, 종목별 묶음, ● 진행 중). 고르는 중엔 줄을 다시 그리지 않음.
- 경기 일정 카드·홈 줄 작은 배당 표(`oddsMini`/`oddsCell`, 보이는 경기만 summary로 받음 `oddsObserve`·`oddsPump`, 끝난 경기는 localStorage `oddsc.v1`). 역배 적중 = 끝난 경기에서 배당 높은 팀 승리 → 팀 이름에 빨간 네모 + "역"(`yeokSide`, `.tn.yk`, 이름은 `.tn>.tnx`). PC: 승무패+언오버 표, 휴대폰: 승무패 한 줄(카드는 경기장 줄 자리, 홈은 팀 이름 아래).
- 팀 일정(`teamData`, scope all): 시즌 끝난 봄~가을 리그(MLS)는 ESPN 기본이 다음 시즌이라 지난 경기 0개 → `?season=올해/작년`으로 다시 받음.
- My 경기 묶음별 중복 담기: 담은 항목 키 = 리그|경기|묶음(`pk`). ☆는 지금 담는 묶음 기준 담기/빼기(`togglePick(lg,id,grp)`), My 화면 별·선택·예측(`data-bet`, `setBet(sk)`)은 항목별. 예측 적중 표시는 그 묶음의 예측으로 계산. 캡처 담기는 다른 묶음에 있어도 담김.
- My 전체 보기: 같은 경기는 한 줄(묶음 칸에 번호 모아 표시, 예측 칸은 가장 앞 묶음 항목, ★=모든 묶음에서 빼기, 선택 키 리그|경기). 개수·배지도 경기 수 기준.
- 주목할 선수 ⭐ 핵심(노란 박스 `.kpc.star`): 축구 = 팀 골 30%↑(4골↑) 또는 골+도움 45%↑, 2위보다 1.5배↑ / 농구 = 경기당 25점↑ 또는 팀 1위가 2위의 1.35배↑(18점↑) / 야구 = 홈런 20개↑·팀 홈런 20%↑·2위의 1.3배↑, 에이스 = 120이닝↑·평균자책 3.00↓ 중 가장 낮은 1명(`starMark`). MLB 평균자책은 자책점×9÷이닝으로 계산.
- 선수 한국어 이름 순서: `NAME_KO`(국내 중계·FC온라인식 이름, 직접 추가) → 위키데이터 → 한국 선수 되돌리기 → 발음 변환. 위키데이터는 영어 정식 이름이 같은 선수 → 위키 문서 많은 선수 순으로 하나만(별칭 겹침 방지, 캐시 `wdPlayers.v4`). 팀 분석은 이름이 늦게 오면 다시 그림.

- ⚽ 라인업 포지션 보정(2026-11-20): ESPN이 선발 포지션을 'SUB'·빈칸으로 보내면 `fixPos`가 `FP_POS`(포메이션별 formationPlace 2~11 → 포지션, 1,272경기 통계)로 채움, 표에 없는 포메이션은 번호 순서로 수비·미드·공격 줄에 나눔. `.prow`는 줄바꿈 허용(이름 겹침 방지). `sideOf`: LB·LM 바깥 → CD-L 안쪽 → 가운데 → 오른쪽 순.
- 🏀 경기 전 예상 선발(2026-11-20): `fillBbPre` 결과를 `.bbvs` 2칸(왼쪽 홈·오른쪽 원정)으로 나란히, 휴대폰은 사진·포지션 숨기고 '대체'로 줄임. 핵심 선수(농구) 기준 경기 수는 선수 경기 수 중간값의 절반(부상 선수의 지난 시즌 기록 때문에 최댓값이 부풀어 커리 같은 에이스가 빠지던 문제).
- 📝 문자중계 접기(2026-11-20): `#pbpsec` 머리의 `[data-pbptg]` 버튼, `.fold` 클래스, 상태는 localStorage `pbp.fold`(모든 경기 공통 기억).
- ⭐ 팀마다 주목 선수 최소 1명(2026-11-20): 경기 상세 `fillSoccerIntel`의 `pickStar`(득점·도움·슈팅 1위에 가장 많이 오른 선수, `.slead li.star`·`.sstar`), 팀 분석은 기준 넘는 선수가 없으면 축구 공격 포인트·농구 득점·야구 홈런 1위에 ⭐.
- ⚽ PK 골(2026-11-20): ESPN keyEvents 종류 `penalty---scored`도 골로 셈(`goalsLine` '(PK)' 표시, `parseLineups`).
- 🔄 새로고침 유지(2026-11-20): 주소 `#리그/탭[/m경기번호-YYYYMMDD | /t팀번호]`(`saveHash`·`parseHash`, render·openMatch·openTeam·창 닫기 때 갱신, replaceState라 뒤로가기 기록은 안 쌓임). 시작 시 탭 복원 → 리그 로드 뒤 경기/팀 창 다시 열기(이번 주에 없는 경기는 그날 scoreboard에서 찾아 `EVX`). 스크롤은 sessionStorage `scroll.#리그/탭`. 예전 링크 `#epl`도 그대로 됨.
- 📅 홈 날짜별 통합 일정(2026-11-20): 날짜 상자 바로 위(응원팀·적중률 카드 아래) ◀ 날짜 ▶ + 달력(`#hdate`), `S.homeDay`(오늘 기준 일수, ±60일). 어제~내일은 `IDX.list`, 그 밖은 `loadDay(off)`가 모든 리그 scoreboard(그날 앞뒤 하루 포함)를 받아 `DAYX`에 캐시·`EVX`에 넣음. 종목·상태 칩은 그대로 적용.
- 🏷 홈 리그 선택(2026-11-20): 날짜 줄 옆 `.hlgs` 칩(`data-hlg`, 여러 개 선택, `S.homeLgs` Set·메모리만). 고른 날짜·종목·상태에 경기가 있는 리그만 칩으로 나오고, 지금 없는 리그 선택은 무시(다시 생기면 살아남). '모든 리그'로 해제.

- 접속 멈춤 대응(2026-11-24): 공개 사이트는 `MODE="direct"`로 시작(로컬·192.168.*만 /espn 중계 시도 → 예전엔 GitHub에 404 요청 100여 개). sw.js `shell-v3`: 페이지 받기 8초 넘으면 저장된 화면 먼저.

- 기기 연동 3방향 합치기(2026-11-24, 소유자: 집·회사 My가 다름): 예전 '나중 시각이 전체 덮어쓰기' → 앱 열 때 자동 저장이 다른 기기 내용을 지움. 이제 `sync.base`(마지막으로 맞춘 내용) + `sync.dirty`. `syncDirty`→2초 뒤 `syncPull`(서버 먼저 읽음): 서버가 base와 다르고 이 기기도 바뀌었으면 `merge3`(담기·삭제 양쪽 반영, 키 lg|id|grp), 이 기기 그대로면 서버 받기, 서버 그대로면 올리기. 계정·코드 바뀌면 base 지움.

- 📰 기사로 부상 찾기(2026-11-25, 케인 사례): `soccerInjNews(m)` — 두 팀 ESPN 명단 × 최근 60일 ESPN 뉴스(이 대회 + 5대 리그 `news?limit=50`, 30분 캐시)에서 이름 + 부상 낱말(`INJ_RE`)이면 결장 목록 맨 위 '부상 기사: 발목 · 수술 · 수개월 결장'(`injSummary`) + 📰 링크. 최신 기사가 복귀(`RET_RE`)면 제외, 라인업 나오면 `applyLu`가 정리.

- 상대 전적 줄 `h2hList`(2026-11-26 소유자 요청: 누구 기준인지): 두 팀 이름·점수(이긴 팀 굵게) + 오른쪽 승/패는 이 경기 홈팀 기준, 요약 칸 'OO 전적'·'평균 득실 (홈 : 원정)'. 상세 창 `.m-in` 아래 여백 70px(▲ 버튼이 가리지 않게).

- 농구·야구 경기 상세 ⭐ 주목할 선수(2026-11-26 소유자 요청): `#mkey` 칸 + `fillMatchKeys`(두 팀 roster → `keyPlayers`, 카드 `kpCards` = 팀 창과 공용), 핵심 선수는 `MKEYS[경기id]`에 저장 → `markKeyStars`가 예상 선발·선수 기록 표 이름(`data-pn` = 영어 이름) 옆에 ⭐(`.kbadge`).

- AFC 챔피언스리그 엘리트 `acl`(afc.champions, 동·서 지역 2개 순위표) · J리그 `j1`(jpn.1) 추가(2026-11-26). 팀 한국어 이름(아시아·J리그·K리그 클럽)·대회 이름(COMP) 추가. 대진표 보기(BR_KIND)는 아직 없음.

- PiP 🎯 내 픽(2026-11-26 소유자 요청): `pipPicks(x)` — 담은 경기 아래 승무패·언오버 픽 칩, 경기 중이면 지금 점수 기준 ✅/❌(오버는 넘으면 '확정', 아니면 'n골 더 나면 오버'), 끝나면 결과. 묶음이 여러 개면 묶음별 줄.
- PiP 픽 표시 변경(2026-11-26 소유자 요청): 아래 줄 대신 `miniRow(x,{pk})` — 고른 팀 이름 옆 초록 네모 '픽', 점수 위 '무 픽'/'오버 픽'/'언더 픽'(`pipPk`), PiP 팀 이름 11.5px. (`pipPicks`는 안 씀)

- 홈 '모으는 중…'에서 멈춤 대응(2026-11-26): `espn()` 요청 15초 제한(AbortController), `loadIndex`는 리그 6개씩 나눠 받고 리그마다 20초 넘으면 빼고 진행(`IDX.done/fail`), 다 실패하면 홈에 '다시 시도'(`data-homeretry`) — 예전엔 무한 반복.

- ESPN 차단(Akamai Access Denied) 대응(2026-11-26): 요청 줄이기 — `loadIndex`는 경기 중·2시간 안 리그만 30초, 나머지 15분, 한 달 일정 1시간 캐시. 홈 갱신 60초, PiP 20초(켜져 있을 때 경기 중 리그 캐시도 20초), 알림 30초(오늘 주소 하나). `ESPN_PAUSE`: 접속 실패·403·429면 2분 동안 새 요청 안 보냄.

- 내 기준점·핸디(2026-11-26 소유자 요청: 사이트마다 기준 다름): My 표 '언오버 기준✎'·'핸디 기준✎'(홈팀 기준) 누르면 그 자리 입력칸(`.lninp`, Enter·밖 누르기 저장, Esc 취소, 비우면 ESPN, `applyMyLine`, 입력 중엔 자동 갱신이 표를 안 다시 그림). `bet.ouLine/hcLine`(내 값) → 고를 때 `bet.line/hcl`, 핸디 픽 `bet.hc`(home/away). `betLogSync`가 BETLOG(hc·hcl·hHit) 갱신, 기준 바꾸면 다시 채점, 적중률에 핸디 포함. 배당 숫자는 ESPN 기준 그대로. PiP에도 '핸디 홈 -1.5 픽'.
- 캡처 기준점 미리 적용(2026-11-26 소유자 요청): `slipLines(text, 찾은 줄, x)` — 경기를 찾은 줄+아래 2줄에서 언오버(언더오버/U/O/언더·오버 숫자, 3,5→3.5)·선택(언더/오버)·핸디(핸디캡/H ±n, 팀이름(±n) 괄호 — 원정 뒤면 홈 기준으로 뒤집음) 읽기. 결과 목록에 📏 표시, 담을 때 `bet.ouLine/hcLine`(+시작 전이면 언더/오버 선택)까지 넣음.

- My 표 점수 아래 '합 n'(농구·야구, 2026-11-26 소유자 요청, `.mtot`).
- My 한 줄 표 정리(2026-11-27 소유자: 지저분): 머리줄 2단(승무패·언오버·핸디 묶음 제목), 배당 칸 테두리 없음·고른 칸만 파랑·지금 이기는 쪽 초록 글씨+점, 기준 칸은 숫자만(내가 넣은 값도 따로 표시 안 함, 소유자 요청), 묶음 사이 세로선. 덮어쓰기 위해 `table.mytab` 선택자.
- `resultFor(ev, tid, sp)`(2026-11-27): 종목 인자 추가 — 기본이 '지금 리그 종목'이라 홈 응원팀 카드(다른 리그 화면)에서 축구 무승부가 '패'로 나오던 문제. 다른 리그 화면에서 부를 땐 종목을 넘길 것.

- 내 픽은 경기 중·끝난 뒤에도 고르기·바꾸기 가능(2026-12-01 소유자 요청: 베팅내역을 나중에 올릴 수도 있음). `setBet` 시작 막기 없앰, 표·카드 버튼 항상 `data-bet`. 랭킹 등록(`predPush`)만 시작 전.
- 최근 5경기는 그 대회 경기만: `compOnly(Lg)`(core.js) = scope all + comp 있음 + 컵·친선 아님. 순위표 `loadForms`, 경기 상세 "두 팀 비교"(`inComp`), 팀 창 최근 n경기 모두 적용. 컵대회·A매치 친선은 경기 수가 적어 모든 대회.
- 경기 상세: 대회만 볼 때(`compOnly`) "○○ 최근 챔피언스리그 5경기" 아래에 "최근 5경기 모든 대회"(`h5all`·`a5all`, 대회 이름 `.cpt`)도 표시. 유럽 리그·컵 대회 이름 21개 COMP에 추가.
- 핸무(프로토 핸디 무승부): My 표 핸디에 `hc:"draw"` 칸(정수 기준일 때만, 배당 없으면 "-"). 채점 `adj===0` → 핸무 적중, 홈·원정 픽은 미적중. PiP "핸무 -1 픽".
- 배당·기준 직접 넣기: 승무패 ✎ · 언오버/핸디 기준 ✎ → `grpEdit()`(predict.js)가 같은 줄 그 묶음을 입력칸으로. 배당 `p.bet.odds={res,ou,hc}` (`myOdds`·`setMyOdds`, 예전 `hcOdds`도 읽음), 칸 `td[data-oc="f:v"]`.
- 캡처 자동 적용: `slipLines()`(home.js)가 기준 + 픽(승·무·패·무승부·원정승 / 오버·언더 / 핸승·핸무·핸패, 선택지가 하나만 보일 때) + 배당(소수 둘째 자리, 3개면 승무패 순서) 읽기 → `applySlip()`이 담을 때 적용(경기 뒤에도). 기준 못 읽으면 `gradeBets`가 ESPN 기준으로 채점.
- EFL컵(카라바오컵, `carabao`, 배지 EFLC, ESPN `eng.league_cup`, comp "English Carabao Cup", 로고 41): FA컵과 같은 컵 설정(`cup:true`, 대진표 `BR_KIND` cup). 하부리그 팀 한국어 이름 30개 names.js에 추가.
- UEFA 컨퍼런스리그(`uecl`, ESPN `uefa.europa.conf`, comp "UEFA Conference League", 로고 20296): 유로파와 같은 설정(리그 페이즈 `roundOf` phase, 대진표 `BR_KIND` uefa). 표기는 "컨퍼런스리그"로 통일. 참가 소규모 클럽 한국어 이름 names.js에 추가.
- 상대 전적(시즌 시리즈 `seriesEvents`): 대회명 "2013/14 Spanish Copa del Rey"처럼 / 시즌 표기도 처리, 모르면 링크의 leagueAbbrev로 앱 리그 찾기, 그래도 모르면 빈칸(엉뚱한 리그명 방지). 2년 넘게 맞대결 없으면 "마지막 맞대결 2013년" 표시.
