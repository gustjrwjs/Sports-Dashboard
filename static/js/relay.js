// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// relay.js — FIFA 랭킹 · 문자중계 · 경기 기록 · 전체 리그 경기 목록

// ================================================================ 🌍 FIFA 랭킹 (위키백과 공개 데이터: FIFA 발표 때마다 편집자가 갱신)
const FIFA = {map:null, p:null, updated:"", alias:{}};
const fnorm = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
// ESPN 표기 → FIFA 표기
const FIFA_EXTRA = {"unitedstates":"USA","iran":"IR Iran","ivorycoast":"Côte d'Ivoire","capeverde":"Cabo Verde","capeverdeislands":"Cabo Verde","china":"China PR","czechrepublic":"Czechia","turkey":"Türkiye",
  "southkorea":"Korea Republic","northkorea":"Korea DPR","republicofireland":"Republic of Ireland","ireland":"Republic of Ireland","bosniaherzegovina":"Bosnia and Herzegovina","drcongo":"Congo DR","congodr":"Congo DR",
  "curacao":"Curaçao","kyrgyzstan":"Kyrgyz Republic","stkittsandnevis":"St Kitts and Nevis","stlucia":"St Lucia","stvincentandthegrenadines":"St Vincent and the Grenadines","usvirginislands":"US Virgin Islands","chinesetaipei":"Chinese Taipei","taiwan":"Chinese Taipei","gambia":"Gambia","thegambia":"Gambia","swaziland":"Eswatini","macedonia":"North Macedonia"};
function parseFifa(txt){
  const map = {}, code = {}, byCode = {};
  for (const m of txt.matchAll(/\{\s*"([^"]+)"\s*,\s*(\d+)\s*,\s*(-?\d+)\s*,\s*([\d.]+)\s*\}/g)) map[fnorm(m[1])] = {name:m[1], rank:Number(m[2]), move:Number(m[3]), pts:Number(m[4])};
  // 별칭: { "KOR", "Korea Republic" }, { "KOR", "South Korea" } … 같은 코드끼리 이어 줌
  for (const m of txt.matchAll(/\{\s*"([A-Z]{3})"\s*,\s*"([^"]+)"\s*\}/g)){ (code[m[1]] = code[m[1]] || []).push(fnorm(m[2])); }
  for (const [c, names] of Object.entries(code)){ const hit = names.map(n => map[n]).find(Boolean); if (hit){ byCode[c] = hit; for (const n of names) if (!map[n]) map[n] = hit; } }
  for (const [k, v] of Object.entries(FIFA_EXTRA)) if (!map[k] && map[fnorm(v)]) map[k] = map[fnorm(v)];
  const u = txt.match(/data\.updated\s*=\s*\{\s*day\s*=\s*(\d+)\s*,\s*month\s*=\s*'(\w+)'\s*,\s*year\s*=\s*(\d+)/);
  const MON = {January:1,February:2,March:3,April:4,May:5,June:6,July:7,August:8,September:9,October:10,November:11,December:12};
  return {map, updated:u ? `${u[3]}년 ${MON[u[2]] || u[2]}월 ${u[1]}일` : ""};
}
function loadFifa(){
  if (FIFA.p) return FIFA.p;
  FIFA.p = (async () => {
    let txt = null;
    try { const c = JSON.parse(localStorage.getItem("fifa.v1") || "null"); if (c && Date.now() - c.t < 12 * 36e5) txt = c.txt; } catch {}
    if (!txt){
      const r = await fetch("https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&titles=Module:SportsRankings/data/FIFA_World_Rankings&format=json&formatversion=2&origin=*", {headers:{"Api-User-Agent":"SportsLiveDashboard/1.0"}});
      const j = await r.json(); txt = j?.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content || "";
      try { if (txt) localStorage.setItem("fifa.v1", JSON.stringify({t:Date.now(), txt})); } catch {}
    }
    const f = parseFifa(txt || ""); FIFA.map = f.map; FIFA.updated = f.updated;
    // 받아 온 뒤 국가대표 화면이면 다시 그림
    if (L().national && !modal.open) render();
    return FIFA.map;
  })().catch(() => { FIFA.p = null; return null; });
  return FIFA.p;
}
const fifaOf = name => FIFA.map ? (FIFA.map[fnorm(name)] || FIFA.map[fnorm(FIFA_EXTRA[fnorm(name)])] || null) : null;
const fifaMove = f => !f || !f.move ? "" : f.move > 0 ? `<span class="fup">▲${f.move}</span>` : `<span class="fdn">▼${-f.move}</span>`;
const fifaPill = name => { const f = fifaOf(name); return f ? `<span class="pill fifa" title="FIFA 랭킹 ${esc(FIFA.updated)} 발표 기준 · ${f.pts}점">🌍 FIFA ${f.rank}위 ${fifaMove(f)}</span>` : ""; };

// ================================================================ 📝 문자중계 (ESPN 플레이 기록 → 신나는 한국어 멘트)
const PBP = {};  // "리그|경기id" → [{id, t, txt, big}] (오래된 것 → 최신)
const pickT = (id, arr) => arr[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % arr.length];  // 같은 장면은 항상 같은 멘트
const kp = n => esc(koFull(String(n || "").trim()));
const tko = n => { n = String(n || "").trim(); const a = ko(n); return a !== n ? a : ko(n.replace(/ and /g, " & ")); };
function pbpSoccer(sum){
  const out = [], goals = {}, reds = {};  // 선수별 이 경기 골 수 (멀티골·해트트릭), 팀별 퇴장 수
  let prevH = 0, prevA = 0;
  for (const c of sum?.commentary || []){
    const tx = c.text || "", ty = (c.play?.type?.type) || "", t = c.time?.displayValue || "", id = c.play?.id || c.sequence;
    const who = (tx.match(/([^.()]+?) \(([^)]+)\)/) || []), name = who[1] ? kp(who[1].replace(/^.*?!\s*/, "")) : "", team = who[2] ? esc(tko(who[2])) : "";
    const hd = /header/.test(tx) ? "헤더" : /left footed/.test(tx) ? "왼발" : /right footed/.test(tx) ? "오른발" : "슈팅";
    const far = /outside the box/.test(tx), close = /very close range|six yard/.test(tx);
    let txt = "", big = false, low = false;
    if (/^Goal!/.test(tx) || /goal/.test(ty)){
      // 보통 "Goal! A 1, B 0. 선수 (팀) …", 자책골은 "Own Goal by 선수, 팀.  A 1, B 0."
      const sc = tx.match(/^Goal!\s*(.+?) (\d+), (.+?) (\d+)\./) || tx.match(/\.\s+([^.]+?) (\d+), ([^.]+?) (\d+)\.?\s*$/);
      const raw = (tx.match(/^Own Goal by (.+?),/) || [])[1] || (tx.match(/\d+\.\s*([^.(]+?) \(/) || [])[1] || who[1], scorer = kp(raw);
      const line = sc ? ` (${esc(tko(sc[1]))} ${sc[2]} : ${sc[4]} ${esc(tko(sc[3]))})` : "";
      const min = parseInt(t) || 0, h = sc ? +sc[2] : prevH, a = sc ? +sc[4] : prevA;
      const was = Math.sign(prevH - prevA), now = Math.sign(h - a);
      const n = goals[raw] = (goals[raw] || 0) + 1;
      if (/own goal/i.test(tx)) txt = pickT(id, [`😱 자책골!!! ${scorer}… 이게 들어가네요${line}`, `😱 이럴 수가! ${scorer}의 자책골!!${line}`, `🙈 ${scorer} 걷어낸다는 게… 자기 골문으로!${line}`, `🤦 팀킬!!! ${scorer} 자책골ㅋㅋ${line}`, `🤦 ${scorer} 적군 첩자설 ㄷㄷ 자책골${line}`]);
      else {
        const pk = /penalty/i.test(tx);
        const base = pk ? [`⚽ ${scorer} PK 성공!!! 골키퍼 완벽하게 속였습니다`, `⚽ ${scorer} 침착하게 PK 꽂습니다!! 골ㄹㄹㄹㄹ`, `⚽ 키퍼는 반대로! ${scorer} PK 깔끔하게 마무리!`, `⚽ ${scorer} 강하게! PK 들어갑니다!!`]
          : far ? [`🚀 ${scorer} 중거리 원더골!!! 이게 들어가네요!!`, `🚀 ${scorer} 그림 같은 중거리 슛!!! 골ㄹㄹㄹㄹ`, `🚀 대포알 슈팅!!! ${scorer} 골망을 찢습니다!!`, `🚀 ${scorer} 박스 밖에서 꽂아버립니다!!!`]
          : hd === "헤더" ? [`⚽ ${scorer} 헤더 골!!! 머리로 받아 넣습니다!!`, `⚽ 날아오른 ${scorer}!!! 헤딩 골ㄹㄹㄹ`, `⚽ ${scorer} 머리에 정확히 맞습니다!! 골!!!`]
          : close ? [`⚽ ${scorer} 골문 앞에서 밀어 넣습니다!! 골ㄹㄹㄹ`, `⚽ 문전 혼전 속 ${scorer}!!! 들어갔습니다!!`, `⚽ ${scorer} 침착하게 톡! 골!!!`]
          : [`⚽ ${scorer} 골ㄹㄹㄹㄹㄹㄹㄹㄹㄹ!!!`, `⚽ ㅅㅅㅅㅅㅅㅅ!!! ${scorer}!!!`, `⚽ ${scorer} ㅅㅅㅅㅅ 들어갔다!!!`, `⚽ 고오오오오올!!! ${scorer}!!! 미쳤습니다!!`, `⚽ 들어갔습니다아아아!!! ${scorer}의 한 방!!`, `⚽ ${scorer}!!! 골망을 흔듭니다!!! 골ㄹㄹㄹㄹ`, `⚽ ${scorer} ${hd}으로 마무리!!! 골!!!`, `⚽ 이걸 넣네요!!! ${scorer}!!!`];
        const tag = n === 3 ? "🎩 해트트릭!!! " : n === 2 ? "✌️ 멀티골!! " : min >= 85 ? pickT(id + "l", ["🔥 극장골!!! ", "⏰ 막판 극장!!! ", "🔥 경기 끝나기 직전!!! "]) : min > 0 && min <= 3 ? "⚡ 시작하자마자!! " : "";
        const scoredHome = h > prevH, behind = scoredHome ? h < a : a < h;
        const ctx = prevH + prevA === 0 ? pickT(id + "f", [" 선제골!!", " 선제골 터집니다!!", " 먼저 웃습니다! 선제골!"])
          : was !== 0 && now === 0 ? pickT(id + "e", [" 동점골!!", " 균형을 맞춥니다!!", " 원점으로 돌립니다!!"])
          : was !== 0 && now !== 0 && was !== now ? pickT(id + "r", [" 역전골!!!", " 경기를 뒤집습니다!!!", " 뒤집었습니다아아!!"])
          : behind ? pickT(id + "c", [" 추격골!!", " 만회골! 한 골 따라붙습니다!", " 추격의 불씨!", " 아직 안 끝났다! 만회골"])
          : Math.abs(h - a) >= 3 && now !== 0 ? pickT(id + "b", [" 쐐기골! 대승 분위기~", " 사실상 승부 끝!!", " 학살 모드?! 점수 차 벌립니다", " 이건 대승 각!", ` 🚪 ${sc ? esc(tko(h > a ? sc[3] : sc[1])) : "상대"} 수비 자동문ㅋㅋ`, ` 💧 ${sc ? esc(tko(h > a ? sc[3] : sc[1])) : "상대"} 물수비 실화?`])
          : Math.abs(h - a) === 2 ? pickT(id + "a", [" 추가골! 달아납니다!", " 두 골 차! 달아나는 골", " 추가골, 한숨 돌립니다"]) : "";
        txt = tag + pickT(id, base) + ctx + line;
      }
      out.goals = out.goals || []; out.goals.push({name:scorer, t, h, a, home:h > prevH});
      prevH = h; prevA = a; big = true; var scSet = [h, a];
    }
    else if (/red-card/.test(ty) || /red card/i.test(tx)) { reds[team] = (reds[team] || 0) + 1; txt = pickT(id, [`🟥 퇴장!!! ${name} 레드카드! ${team} ${11 - reds[team]}명으로 싸웁니다!!`, `🟥 ${name} 다이렉트 퇴장!!! 수적 열세에 빠집니다`, `🟥 주심이 레드카드를 꺼냅니다!! ${name} 아웃!`]); big = true; }
    else if (/yellow-card/.test(ty)) txt = pickT(id, [`🟨 ${name} 옐로카드. 조심해야죠~`, `🟨 ${name} 경고 받습니다`, `🟨 거친 파울, ${name} 카드 받습니다`, `🟨 ${name} 경고 누적 조심!`]);
    else if (/hits the (left |right )?(post|bar|crossbar)/i.test(tx)) { txt = pickT(id, [`😱 골대!!! ${name} 슈팅이 골대를 강타합니다!!`, `😱 아아악 골대!!! ${name} 땅을 칩니다`, `🔔 땡! ${name}의 슈팅이 골대 맞고 나옵니다!!`]); big = true; }
    else if (/shot-on-target/.test(ty) || /^Attempt saved/.test(tx)) txt = pickT(id, [`🧤 ${name} ${hd}! 키퍼 선방!!`, `🧤 ${name}의 ${hd}~ 골키퍼가 막아냅니다`, `🧤 슈퍼 세이브!!! ${name} 슈팅을 걷어냅니다`, `🧤 ${name} 유효슈팅! 키퍼 정면`, `🧤 키퍼 손끝에 걸립니다! ${name} 아쉬워요`]);
    else if ((/shot-off-target/.test(ty) || /^Attempt missed/.test(tx)) && /too high|over the bar/.test(tx)) txt = pickT(id, [`💩 ${name} 똥볼~ 관중석으로 배달`, `💩 ${name} 하늘 위로 똥볼 슛`, `🚀 ${name} 슈팅이 우주로… 똥볼`, `💩 ${name} 홈런 쳤습니다 (축구입니다)`]);
    else if (/shot-off-target/.test(ty) || /^Attempt missed/.test(tx)) txt = pickT(id, [`${name} ${hd}~ 아깝게 벗어납니다 😩`, `${name} 때려봤지만 빗나갑니다 😮‍💨`, `😬 ${name} 슈팅이 하늘로~`, `${name} 노렸지만 골문 옆으로 😵`, `${far ? "중거리" : "슈팅"}! ${name}… 살짝 빗나갑니다`]);
    else if (/shot-blocked/.test(ty) || /^Attempt blocked/.test(tx)) txt = pickT(id, [`🛡️ ${name} 슈팅, 수비가 몸 날려 막아냅니다!`, `🛡️ ${name} 슈팅 블록! 수비벽에 걸립니다`, `🛡️ 육탄방어!! ${name} 슈팅 무산`]);
    else if (/^Penalty .*draws a foul/i.test(tx) || /penalty---awarded/.test(ty)) { const g = kp((tx.match(/\. (.+?) draws/) || [])[1]); txt = pickT(id, [`🚨 페널티킥!!! ${g} 얻어냅니다!!`, `🚨 휘슬!!! 페널티킥 선언! ${g}가 넘어집니다`, `🚨 PK!!! 절호의 기회가 옵니다 (${g})`]); big = true; }
    else if (/penalty.*(saved|missed)/i.test(tx) || /penalty---(saved|missed)/.test(ty)) { txt = pickT(id, [`😱 PK 실축!!! ${name}… 믿을 수가 없습니다`, `🧤 PK 선방!!! 키퍼가 막아냅니다!!`, `😱 ${name} 페널티킥을 놓칩니다!!`, `💩 ${name} PK 똥볼… 이걸 못 넣네`, `🤡 PK를 실축?! ${name} 오늘 밥값 못 함`]); big = true; }
    else if (/substitution/.test(ty) || /^Substitution/.test(tx)){ const s = tx.match(/^Substitution, (.+?)\. (.+?) replaces (.+?)\.?$/); txt = s ? `🔄 ${esc(tko(s[1]))} 교체: ${kp(s[3])} ↘ ${kp(s[2])} ↗` : ""; }
    else if (/corner/.test(ty) || /^Corner,/.test(tx)) { const tm = esc(tko((tx.match(/^Corner, (.+?)\./) || [])[1] || "")); txt = pickT(id, [`🚩 ${tm} 코너킥 찬스!`, `🚩 ${tm} 코너킥! 세트피스 기회`, `🚩 ${tm} 코너 얻어냅니다`]); }
    else if (/offside/.test(ty) || /^Offside/.test(tx)) { const o2 = kp((tx.match(/\. (.+?) is caught offside/) || [])[1]); txt = pickT(id, [`🚩 ${o2} 옵사~`, `🚩 깃발 올라갑니다, ${o2} 옵사`, `🚩 옵사! ${o2} 너무 빨랐어요`]); }
    else if (/(goal|Goal).*(disallowed|cancelled|overturned)|disallowed.*offside/i.test(tx)) { txt = pickT(id, [`😱 옵취!!! 골 취소됩니다`, `😱 비판 결과 골 취소!! 옵취`, `🙅 노골 선언! 옵취입니다`]); big = true; }
    else if (/start-delay/.test(ty) || /^Delay in match because of an injury/.test(tx)) txt = `🚑 ${kp((tx.match(/injury (.+?) \(/) || [])[1])} 부상으로 잠시 중단됩니다`;
    else if (/^VAR Decision/.test(tx)) { txt = pickT(id, [`📺 비판(VAR) 결과 나왔습니다!`, `📺 비판 끝! 판정이 나옵니다`, `📺 비디오 판독… 결과는?!`]); big = true; }
    else if (/^First Half begins/.test(tx)) { const hr = new Date(c.play?.wallclock || Date.now()).getHours(); txt = hr >= 0 && hr < 7 ? pickT(id, [`🌙 새축 킥오프! 다들 안 주무시죠?`, `🌙 새벽축구(새축) 시작합니다!`]) : pickT(id, [`▶️ 킥오프! 전반 시작!`, `▶️ 휘슬 울렸습니다! 킥오프!`, `▶️ 전시! 경기 시작합니다`]); }
    else if (/^Second Half begins/.test(tx)) txt = pickT(id, [`▶️ 후시! 후반 시작`, `▶️ 후반 휘슬! 다시 시작합니다`, `▶️ 후시! 남은 45분`]);
    else if (/^(First|Second) Half Extra Time begins/i.test(tx)) txt = `▶️ 연장 ${/^First/.test(tx) ? "전반" : "후반"} 시작!`;
    else if (/^Penalty Shootout begins/i.test(tx)) { txt = `🎯 승부차기 돌입!!!`; big = true; }
    else if (/^(First|Second) Half ends|^Match ends/.test(tx)){ const s = tx.match(/ends, (.+?) (\d+), (.+?) (\d+)\./); const sc = s ? ` ${esc(tko(s[1]))} ${s[2]} : ${s[4]} ${esc(tko(s[3]))}` : "";
      const nil = s && s[2] === "0" && s[4] === "0", fh = s ? +s[2] + +s[4] : 0;
      if (s && /^First/.test(tx)) out.htGoals = fh;
      if (s && /^Second Half ends|^Match ends/.test(tx) && out.htGoals != null && fh - out.htGoals >= 3 && !out.h3) { out.h3 = true; out.push({id:id + "h3", t, txt:pickT(id + "h3", ["🔥 후3옵 성공!!! 후반에만 3골", "🔥 후반 3골, 후3옵 터졌습니다!"]), big:true}); }
      txt = /^First/.test(tx) ? (nil ? pickT(id, [`⏸️ 전종! 전반 노골, 0:0`, `⏸️ 0:0 전종, 지루한 전반…`, `⏸️ 전반 득점 없이 전종`, `⏸️ 0:0 전종… 개리그 냄새 납니다`, `😴 전반 0:0, 양 팀 개리그 중`]) : fh === 2 ? pickT(id, [`⏸️ 전종!${sc} · 전반 2골, 전두언 공식 발동?!`, `⏸️ 전종${sc} · 전두언(전반 2골은 언더) 가나요`]) : pickT(id, [`⏸️ 전종!${sc}`, `⏸️ 전반 종료(전종)!${sc}`, `⏸️ 하프타임, 전종${sc}`])) : /^Match/.test(tx) ? (nil ? pickT(id, [`🏁 경종! 0:0… 개리그 인정`, `🏁 0:0 경종, 90분 동안 뭐 했냐`, `😴 노잼 0:0 경종, 개리그 확정`]) : pickT(id, [`🏁 경종!${sc}`, `🏁 경기 종료(경종)!${sc}`, `🏁 종료 휘슬, 경종!${sc}`])) : pickT(id, [`⏱️ 후종!${sc}`, `⏱️ 후반 종료(후종)${sc}`]); }
    else if (/minutes? of added time/.test(tx)) { const n = (tx.match(/(\d+)/) || [])[1]; txt = pickT(id, [`⏳ 추시 ${n}분!`, `⏳ 추가시간(추시) ${n}분 주어집니다`, `⏳ 남은 건 추시 ${n}분! 극장 가나?`]); }
    else if (/^Foul by/.test(tx)) low = true, txt = `${kp((tx.match(/^Foul by (.+?) \(/) || [])[1])} 파울`;
    else if (/wins a free kick/.test(tx)) low = true, txt = /attacking half/.test(tx) ? `${name} 좋은 위치에서 프리킥 얻어냅니다` : `${name} 프리킥 얻어냅니다`;
    if (txt) out.push({id:String(id), t, txt, big, low, sc:typeof scSet !== "undefined" && scSet ? scSet : undefined}); scSet = null;
  }
  // ESPN 문자중계가 없는 대회는 주요 장면(골·카드·교체)만
  if (!out.length) for (const k of sum?.keyEvents || []){
    const ty = k.type?.type || "", a = k.participants?.[0]?.athlete?.displayName, t = k.clock?.displayValue || "";
    if (/goal/.test(ty) || k.scoringPlay) out.push({id:k.id, t, txt:pickT(k.id, [`⚽ ${kp(a)} 골ㄹㄹㄹㄹㄹㄹㄹ!!!`, `⚽ 고오오올!!! ${kp(a)}!!!`, `⚽ ${kp(a)} 들어갔습니다!!!`, `⚽ ${kp(a)}의 한 방!!!`]), big:true});
    else if (/red-card/.test(ty)) out.push({id:k.id, t, txt:`🟥 퇴장!!! ${kp(a)} 레드카드!`, big:true});
    else if (/yellow-card/.test(ty)) out.push({id:k.id, t, txt:`🟨 ${kp(a)} 옐로카드`});
    else if (/substitution/.test(ty)) out.push({id:k.id, t, txt:`🔄 교체: ${kp(a)}`});
  }
  return out;
}
function pbpBasketball(sum, m){
  const out = [], tn = id => String(id) === m.home.id ? ko(m.home.name).split(" ").pop() : String(id) === m.away.id ? ko(m.away.name).split(" ").pop() : "";
  const pts = {}, reb = {}, ast = {}, thr = {}, dd = {};  // 선수별 득점·리바·어시·3점 (돌파·더블더블·폭격)
  let ph = 0, pa = 0, runTeam = null, run = 0, lastFTmiss = null, garbage = false;
  const secs = c => { const x = String(c || "").split(":"); return x.length > 1 ? +x[0] * 60 + +x[1] : parseFloat(x[0]) || 0; };
  for (const p of sum?.plays || []){
    const tx = p.text || "", ty = p.type?.text || "", q = p.period?.number, t = `${q > 4 ? "OT" : q + "Q"} ${p.clock?.displayValue || ""}`, id = p.id;
    const hs = p.homeScore, as = p.awayScore, team = p.team?.id;
    const clutch = q >= 4 && secs(p.clock?.displayValue) <= 120 && Math.abs(hs - as) <= 6;
    if (/misses free throw 1 of 2/i.test(tx)) lastFTmiss = (tx.match(/^(.+?) misses/) || [])[1]; else if (/free throw/i.test(tx) && !/misses free throw 2 of 2/i.test(tx)) lastFTmiss = null;
    if (!garbage && q >= 4 && Math.abs(hs - as) >= 25){ garbage = true; out.push({id:id + "gb", t, txt:pickT(id + "gb", [`🗑️ ${Math.abs(hs - as)}점 차, 가비지 타임 돌입`, `🗑️ 승부 끝, 이제부터 가비지 타임`, `🗑️ 벤치 멤버들 출동, 가비지 타임`]), big:false}); }
    let txt = "", big = false, low = false;
    if (p.scoringPlay){
      const raw = (tx.match(/^(.+?) makes /) || [])[1], name = kp(raw), ast1 = (tx.match(/\((.+?) assists\)/) || [])[1], v = p.scoreValue;
      if (ast1) ast[ast1] = (ast[ast1] || 0) + 1;
      if (v === 3) thr[raw] = (thr[raw] || 0) + 1;
      const before = pts[raw] || 0; pts[raw] = before + v;
      if (/free throw - 1 of 1/i.test(ty)) { txt = pickT(id, [`💪 ${name} 앤드원 완성!!`, `💪 앤드원!! ${name} 자유투까지`, `💪 ${name} 3점 플레이 완성!`]); big = true; }
      else if (/free throw/i.test(ty)) low = !clutch, txt = clutch ? pickT(id, [`🎯 ${name} 강심장! 자유투 성공`, `😤 ${name} 침착하게 자유투`]) : `${name} 자유투 성공`;
      else if (/alley oop/i.test(ty)) { txt = pickT(id, [`🚀 앨리웁!!! ${ast1 ? kp(ast1) + " → " : ""}${name} 꽂아버립니다!!`, `🚀 공중에서 받아 그대로!!! ${name} 앨리웁 덩크!!`, `🚀 하이라이트 각!!! ${ast1 ? kp(ast1) + "의 패스, " : ""}${name} 앨리웁!!`]); big = true; }
      else if (/dunk/i.test(ty)) { txt = pickT(id, [`💥 ${name} 덩크!!! 림이 흔들립니다!!`, `💥 ${name} 쾅!!! 찍어버립니다!!`, `💥 ${name} 슬램덩크!!! 체육관 들썩!!`, `💥 투핸드 덩크!!! ${name} 파워가 남다릅니다`, `💥 ${name} 포스터 각!!! 덩크!!`]); big = true; }
      else if (v === 3) { txt = pickT(id, [`🎯 ${name} 쓰리이이이!!! 3점 꽂습니다!`, `🎯 ${name} 3점슛!! 슛감 미쳤습니다🔥`, `🎯 ${name} 깊은 곳에서~ 들어갑니다!!! 3점!`, `🎯 스텝백 쓰리!? ${name} 그대로 꽂습니다!!`, `🎯 던지면 들어갑니다!! ${name} 3점 성공`, `🎯 ${name} 외곽포 가동!! 3점!`]); big = true; }
      else txt = pickT(id, [`🏀 ${name} ${/layup/i.test(ty) ? "레이업" : /hook/i.test(ty) ? "훅슛" : /tip/i.test(ty) ? "팁인" : /float/i.test(ty) ? "플로터" : /fade/i.test(ty) ? "페이드어웨이" : "점퍼"} 득점!`,
        `🏀 ${name} ${/layup/i.test(ty) ? "돌파 후 레이업" : /float/i.test(ty) ? "부드러운 플로터" : /fade/i.test(ty) ? "페이드어웨이" : "미드레인지"} 성공`, `🏀 ${name} 2점 추가!`]);
      if (ast1 && !/alley oop/i.test(ty) && !/free throw/i.test(ty)) txt += ` (어시 ${kp(ast1)})`;
      if (v === 3 && thr[raw] >= 5) { txt += pickT(id + "3", [` 💣 3점 ${thr[raw]}개째! 폭격기 가동`, ` 💣 오늘 3점 ${thr[raw]}방! 미쳤다`, ` 💣 3점 ${thr[raw]}개, 손이 불타요`]); big = true; }
      const lead0 = Math.sign(ph - pa), lead1 = Math.sign(hs - as);
      if (lead1 === 0 && lead0 !== 0) { txt += pickT(id + "t", [" 동점!!", " 다시 원점!!", " 균형 맞춥니다!"]); big = true; }
      else if (lead0 !== 0 && lead1 !== 0 && lead0 !== lead1) { txt += pickT(id + "r", [" 역전!!!", " 경기를 뒤집습니다!!!", " 리드 체인지!!"]); big = true; }
      for (const mark of [20, 30, 40, 50]) if (before < mark && pts[raw] >= mark){ txt += mark >= 40 ? pickT(id + "m", [` 🔥🔥 ${name} ${mark}점 폭발!!!`, ` 🔥🔥 ${mark}점!! ${name} 오늘 미쳤다`]) : ` 🔥 ${name} ${mark}점 돌파!`; big = true; }
      for (const who of [raw, ast1]) if (who){ const c = [pts[who] || 0, reb[who] || 0, ast[who] || 0].filter(x => x >= 10).length;
        if (c >= 3 && dd[who] !== 3){ dd[who] = 3; txt += ` 📊 ${kp(who)} 트리플더블!!!`; big = true; } else if (c === 2 && !dd[who]){ dd[who] = 2; txt += ` 📊 ${kp(who)} 더블더블 달성!`; } }
      if (clutch && !/free throw/i.test(ty)) { txt = "⏰ 클러치!! " + txt; big = true; }
      if (!/free throw/i.test(ty) && secs(p.clock?.displayValue) <= 1) { txt = pickT(id + "z", ["🚨 버저비터!!! ", "🚨 버저와 동시에!!! "]) + txt; big = true; }
      const gained = String(team) === m.home.id ? hs - ph : as - pa;
      if (String(team) === runTeam) run += gained; else { runTeam = String(team); run = gained; }
      if (run >= 8 && run - gained < 8 || run >= 12 && run - gained < 12){ const vic = esc(tn(String(team) === m.home.id ? m.away.id : m.home.id)); txt += pickT(id + "u", [` 🔥 ${esc(tn(team))} ${run}-0 런!!`, ` 🔥 ${esc(tn(team))} 무섭게 몰아칩니다 ${run}-0!`, ` 🔥 ${run}-0 런, ${esc(tn(team))} 흐름 탔습니다!`, ` 🔥 ${run}-0… ${vic} 공격 개리그`, ` 🔥 ${run}-0 런, ${vic} 작전타임 왜 안 불러`]); big = true; }
      ph = hs; pa = as; var bsc = [hs, as];
    }
    else if (/(defensive|offensive) rebound/i.test(tx) && /^(.+?) (defensive|offensive) rebound/.test(tx)){ const r = tx.match(/^(.+?) (defensive|offensive) rebound/)[1]; reb[r] = (reb[r] || 0) + 1;
      const c = [pts[r] || 0, reb[r], ast[r] || 0].filter(x => x >= 10).length;
      if (c >= 3 && dd[r] !== 3){ dd[r] = 3; txt = `📊 ${kp(r)} 리바운드로 트리플더블 완성!!!`; big = true; } else if (c === 2 && !dd[r]){ dd[r] = 2; txt = `📊 ${kp(r)} 리바운드 ${reb[r]}개, 더블더블!`; }
      else if (/offensive/.test(tx) && clutch) txt = `🙌 ${kp(r)} 공격 리바운드! 귀중한 세컨찬스`; }
    else if (/misses free throw \d of 2/i.test(tx) && /2 of 2/.test(tx) && lastFTmiss === (tx.match(/^(.+?) misses/) || [])[1]) txt = pickT(id, [`🙈 ${kp(lastFTmiss)} 자유투 2개 다 실패… 똥손 인증`, `🧱 ${kp(lastFTmiss)} 자유투 벽돌 두 장`, `🙈 자유투 0/2, ${kp(lastFTmiss)} 손 녹았나요`]);
    else if (/bad pass|lost ball|traveling|turnover/i.test(tx) && clutch) txt = pickT(id, [`🤦 이 중요한 순간에 턴오버!! ${kp((tx.match(/^(.+?) (bad pass|lost ball|traveling|turnover|steps)/) || [])[1])}`, `🤦 턴오버 참사… ${kp((tx.match(/^(.+?) (bad pass|lost ball|traveling|turnover|steps)/) || [])[1])}`]);
    else if (/misses free throw/i.test(tx) && clutch) txt = pickT(id, [`😱 ${kp((tx.match(/^(.+?) misses/) || [])[1])} 중요한 자유투 실패!`, `😬 자유투 놓칩니다… ${kp((tx.match(/^(.+?) misses/) || [])[1])}`]);
    else if (/ blocks /.test(tx)) { const b = kp((tx.match(/^(.+?) blocks /) || [])[1]); txt = pickT(id, [`🚫 ${b} 블록슛!!! 어딜~`, `🚫 ${b} 쳐냅니다!! 블록!`, `🚫 노노노! ${b}의 블록!`, `🚫 ${b} 림 보호! 슛을 막아냅니다`]); }
    else if (/\((.+?) steals\)/.test(tx)) { const s = kp(tx.match(/\((.+?) steals\)/)[1]); txt = pickT(id, [`🕵️ ${s} 스틸!`, `🕵️ ${s} 가로챕니다!`, `🕵️ ${s} 손 빠릅니다, 스틸!`]); }
    else if (/^End of the/.test(tx) || ty === "End Period"){ txt = q >= 4 && ph === pa ? `⏱️ ${q > 4 ? "연장" : "4쿼"} 종료! 동점, 연장 갑니다!!! (${ph} : ${pa})` : q === 2 ? pickT(id, [`⏸️ 전반 종료! (${ph} : ${pa})`, `⏸️ 2쿼 끝, 하프타임 (${ph} : ${pa})`]) : pickT(id, [`⏱️ ${q > 4 ? "연장" : q + "쿼"} 종료! (${ph} : ${pa})`, `⏱️ ${q > 4 ? "OT" : q + "Q"} 끝 (${ph} : ${pa})`]); if (q >= 4 && ph === pa) big = true; }
    else if (/^End of Game/.test(tx)) { txt = pickT(id, [`🏁 경종!!! 최종 ${ph} : ${pa}`, `🏁 버저 울립니다! 경종 ${ph} : ${pa}`, `🏁 경기 종료(경종) ${ph} : ${pa}`]); big = true; }
    else if (/timeout/i.test(ty)) low = true, txt = pickT(id, [`⏸️ ${esc(tn(team) || "")} 작전타임`, `⏸️ ${esc(tn(team) || "")} 타임아웃, 흐름 끊기`]);
    else if (/technical|flagrant/i.test(ty)) { txt = `😤 ${/flagrant/i.test(ty) ? "플래그런트" : "테크니컬"} 파울!`; big = true; }
    else if (/ejected/i.test(tx)) { txt = `🟥 퇴장!!!`; big = true; }
    if (txt) out.push({id:String(id), t, txt, big, low, sc:typeof bsc !== "undefined" && bsc ? bsc : undefined}); bsc = null;
  }
  return out;
}
function pbpBaseball(sum){
  const out = [];
  const VERB = [[/homered/, "홈런"], [/tripled/, "3루타"], [/doubled/, "2루타"], [/singled/, "안타"], [/sacrifice fly/, "희생플라이"], [/walked/, "볼넷"], [/hit by pitch/, "몸에 맞는 공"], [/grounded out/, "땅볼"], [/reached on .*error/, "실책 출루"]];
  let lastHR = false, half = "", halfRuns = 0, bigInn = false, prevTot = 0;
  const pc = {};  // 타석별 투구 수
  for (const q of sum?.plays || []) if (/^Pitch \d+/.test(q.text || "")) pc[q.atBatId] = (pc[q.atBatId] || 0) + 1;
  const pitches = q => pc[q.atBatId] || 0;
  for (const p of sum?.plays || []){
    const tx = p.text || "", ty = p.type?.text || "", per = p.period || {}, t = `${per.number}회${per.type === "Top" ? "초" : "말"}`, id = p.id;
    let txt = "", big = false, low = false;
    if (t !== half){ half = t; halfRuns = 0; bigInn = false; }
    const tot = (Number(p.homeScore) || 0) + (Number(p.awayScore) || 0); if (tot > prevTot){ halfRuns += tot - prevTot; prevTot = tot; }
    const isResult = /(homered|tripled|doubled|singled|struck out|grounded|flied|lined|walked|popped|reached|hit by pitch|sacrifice)/.test(tx);
    const name = kp((tx.match(/^([A-Z][\w.'\- ]*?) (homered|tripled|doubled|singled|hit|walked|struck|grounded|flied|lined|reached|popped)/) || [])[1]);
    if (/homered/.test(tx)){
      const ft = (tx.match(/\((\d+) feet\)/) || [])[1], runs = (tx.match(/scored/g) || []).length + 1;
      const kind = runs === 4 ? pickT(id + "g", ["💥 만루포!!!! 그랜드슬램!!! ", "💥 만루에서 쾅!!!! 그랜드슬램!!! "]) : runs === 3 ? "💣 스리런!!! " : runs === 2 ? "💣 투런!!! " : pickT(id + "s", ["💣 솔로포!! ", "💣 솔로 홈런! ", ""]);
      if (lastHR) txt = pickT(id + "bb", ["💥 백투백 홈런!!! ", "💥 연속 타자 홈런!!! "]);
      txt += kind + (kind ? x => x.replace(/^💣 /, "") : x => x)(pickT(id, [`💣 ${name} 홈런!!!! 넘어갔습니다아아아!!`, `💣 ${name} 쳤습니다~ 담장 밖으로!!! 홈런!!!`, `💣 크게 뜬 공~ 넘어갑니다!!! ${name}!!`, `💣 ${name} 맞는 순간 홈런!!!`, `💣 ${name} 담장을 넘깁니다!!! 홈런!!`, `💣 큰거 ㄷㄷㄷㄷ!!! ${name} 홈런!!!`, `💣 큰거 왔다 ㄷㄷㄷ ${name} 넘어갑니다!!`])) + (ft ? ` (${Math.round(ft * 0.3048)}m${ft >= 430 ? " 초대형!" : ""})` : ""); big = true; }
    else if (p.scoringPlay){ const v0 = (VERB.find(([r]) => r.test(tx)) || [, "타격"])[1], v = v0 === "희생플라이" ? "희플" : v0; const runs = (tx.match(/scored/g) || []).length;
      txt = pickT(id, [`🏃 ${name} ${v === "안타" ? "적시타" : v}!${runs ? ` ${runs}점 들어옵니다!!` : ""}`, `🏃 타득!! ${name} ${v === "안타" ? "적시타" : v}${runs ? ` ${runs}점` : ""}`, `🏃 ${name} 적시 ${v}!${runs ? ` ${runs}점!` : ""}`, `🏃 ${name} ${v === "안타" ? "적시타" : v}로 ${runs || 1}점 추가!`]); big = runs >= 2; }
    else if (/double play/.test(tx)) txt = pickT(id, [`🙅 ${name} 병살타! 찬스 무산`, `🙅 병살! ${name} 고개 숙입니다`, `🙅 더블플레이! 한 번에 투아웃`]);
    else if (/ stole (second|third|home)/.test(tx)) { const st = tx.match(/^(.+?) stole (second|third|home)/); txt = st ? (st[2] === "home" ? `😲 홈스틸!!! ${kp(st[1])}` : `🏃 ${kp(st[1])} ${st[2] === "second" ? "2루" : "3루"} 도루 성공!`) : ""; big = !!st && st[2] === "home"; }
    else if (/reached on .*error|fielding error|throwing error/i.test(tx)) { txt = pickT(id, [`🥚 알까기!!! 수비 실책`, `🤦 실책 참사… 수비 개리그`, `🥚 공이 가랑이 사이로~ 알까기`, `🤡 이걸 놓치네? 실책!`]); big = !!p.scoringPlay; }
    else if (/ walked/.test(tx) && !p.scoringPlay) low = true, txt = pickT(id, [`${name} 볼넷(포볼) 출루`, `${name} 걸어 나갑니다, 포볼`, `😩 볼질… ${name} 포볼`, `😩 제구 난조, ${name} 걸어 나갑니다`]);
    else if (/ (singled|doubled|tripled)/.test(tx) && !p.scoringPlay) { const kd = /tripled/.test(tx) ? "3루타" : /doubled/.test(tx) ? "2루타" : "안타"; txt = pickT(id, [`타ㅌㅌㅌ! ${name} ${kd}`, `⚾ ${name} ${kd} 출루`, `⚾ 타ㅌㅌ ${name} ${kd}!`]); if (kd !== "안타") txt = (/deep|wall/.test(tx) ? "큰거 ㄷㄷㄷㄷ " : "") + txt; }
    else if (/flied out to (left|right)/.test(tx)) low = true, txt = `${name} ${/to left/.test(tx) ? "좌플웃" : "우플웃"}`;
    else if (/(grounded|lined|popped|flied) out/.test(tx)) low = true, txt = pickT(id, [`웃ㅅㅅ ${name} 아웃`, `${name} 범타, 웃ㅅㅅ`]);
    else if (/hit by pitch/.test(tx) && !p.scoringPlay) low = true, txt = `😣 ${name} 몸에 맞는 공(데드볼)`;
    else if (/struck out/.test(tx) && pitches(p) === 3 && (p.pitchCount || {}).balls === 0) { txt = pickT(id, [`🔥 393!!! ${name} 삼구삼진`, `🔥 공 3개로 끝! 393 삼구삼진 (${name})`, `🔥 393 나왔습니다! ${name} 꼼짝 못 함`]); big = true; }
    else if (/struck out swinging/.test(tx)) txt = pickT(id, [`🔥 ${name} 헛스윙 삼진!`, `🔥 방망이가 허공을 가릅니다, ${name} 삼진`, `🔥 ${name} 헛스윙 K!`, `🔥 KKK! ${name} 돌려세웁니다`, `🔥 웃ㅅㅅ! ${name} 헛스윙 삼진`]);
    else if (/struck out looking/.test(tx)) txt = pickT(id, [`🔥 ${name} 루킹 삼진!`, `🔥 꼼짝 못 하고 삼진, ${name}`, `🔥 ${name} 서서 삼진!`]);
    else if (ty === "End Inning"){ const h = /Middle/.test(tx) ? "초" : "말"; txt = pickT(id, [`🔄 공교! ${per.number}회${h} 끝 (원정 ${p.awayScore} : ${p.homeScore} 홈)`, `🔄 ${per.number}회${h} 종료, 공수교대 (원정 ${p.awayScore} : ${p.homeScore} 홈)`]); out.push({id:String(id), t:`${per.number}회${h}`, txt, big, low:true}); continue; }
    if (txt && (p.scoringPlay || /homered/.test(tx)) && per.type !== "Top" && per.number >= 9 && p.homeScore > p.awayScore && p.homeScore - (tx.match(/scored/g) || []).length - (/homered/.test(tx) ? 1 : 0) <= p.awayScore){ txt = pickT(id + "w", ["🎉 끝내기!!!! ", "🎉 경기 끝냅니다!!! 끝내기 "]) + txt; big = true; }
    if (isResult) lastHR = /homered/.test(tx);
    if (halfRuns >= 4 && !bigInn && (p.scoringPlay || /homered/.test(tx))){ bigInn = true; txt += pickT(id + "bi", [` 💥 빅이닝!!! 이번 이닝 ${halfRuns}점째`, ` 💥 빅이닝 터졌습니다! ${halfRuns}점`, ` 🔥 ${halfRuns}점째… 마운드 방화 중ㄷㄷ`, ` 🧯 불펜 방화범 등판? 이번 이닝 ${halfRuns}점`]); big = true; }
    if (txt) out.push({id:String(id), t, txt, big, low, sc:(p.scoringPlay || /homered/.test(tx)) ? [Number(p.homeScore) || 0, Number(p.awayScore) || 0] : undefined});
  }
  return out;
}
// 종목 공통: 언오버 기준점 돌파(오버 확정) + 경기 끝 요약(홈승/원정승/무·정배/역배·언오버·클린시트/완봉·결승골)
function pbpExtras(sp, m, sum, L1){
  const o = pickOdds(sum) || {}, line = Number(o.overUnder), out = [];
  let over = false;
  for (const x of L1){
    out.push(x);
    if (x.sc && !isNaN(line) && !over && x.sc[0] + x.sc[1] > line){ over = true;
      out.push({id:x.id + "ou", t:x.t, txt:pickT(x.id + "ou", [`📈 언오버 ${line} 오버 확정!! 옵퇴근 가능🏃`, `📈 오버 확정! 합계 ${x.sc[0] + x.sc[1]}점 (기준 ${line}) · 옵퇴근`, `📈 기준점 ${line} 돌파, 오버 확정!`]), big:true}); }
  }
  if (m && m.state === "post" && m.home && m.away){
    const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0, H = ko(m.home.name), A = ko(m.away.name);
    const res = hs > as ? "홈승" : hs < as ? "원정승" : sp === "soccer" ? "무승부" : m.home.winner ? "홈승" : "원정승";
    const parts = [`🏁 경종! ${H} ${hs} : ${as} ${A} · ${res}`];
    const dh = decOdds(o.homeTeamOdds?.moneyLine), da = decOdds(o.awayTeamOdds?.moneyLine), dd = decOdds(o.drawOdds?.moneyLine);
    const won = res === "홈승" ? dh : res === "원정승" ? da : dd, fav = Math.min(...[dh, da, dd].filter(Boolean));
    if (won && fav) parts.push(won === fav ? `정배 적중(${won.toFixed(2)})` : won >= 2.5 ? `🎉 역배 터짐!! (${won.toFixed(2)})` : `역배(${won.toFixed(2)})`);
    if (!isNaN(line)) parts.push(hs + as > line ? `오버 ${line}` : hs + as < line ? pickT(m.id + "ud", [`언더 ${line} · 언더퇴근🏃`, `언더 ${line}`]) : `기준점 적중(적특)`);
    const spr = Number(o.spread);
    if (!isNaN(spr) && spr !== 0){ const adj = hs + spr - as, side = spr < 0 ? "홈 마핸" : "홈 플핸";
      parts.push(adj > 0 ? `${side}(${spr > 0 ? "+" : ""}${spr}) 적중` : adj < 0 ? `원정 ${spr < 0 ? "플핸" : "마핸"}(${spr < 0 ? "+" : "-"}${Math.abs(spr)}) 적중` : `핸무(핸디 무승부)`); }
    if (res === "무승부") parts.push(pickT(m.id + "mu", ["무과장님들 축하드립니다🎉", "무과장 출동 🎉"]));
    if (sp === "soccer" && (hs === 0 || as === 0) && hs !== as) parts.push(`🧤 ${hs === 0 ? A : H} 클린시트`);
    if (sp === "soccer" && hs === 0 && as === 0) parts.push("0:0 노골 무");
    if (sp === "baseball" && (hs === 0 || as === 0)) parts.push(`🔒 ${hs === 0 ? A : H} 완봉승`);
    if (sp === "soccer" && L1.goals && res !== "무승부"){ let dec = null; for (const g of L1.goals){ const lead = g.h - g.a; if ((res === "홈승" && g.home && lead === 1 && g.h > g.a) || (res === "원정승" && !g.home && lead === -1)) dec = g; } if (dec) parts.push(`결승골 ${dec.name}(${dec.t})`); }
    if (Math.abs(hs - as) >= (sp === "basketball" ? 25 : sp === "baseball" ? 8 : 4)) parts.push("💥 대승");
    out.push({id:"final", t:"경종", txt:parts.join(" · "), big:true});
  }
  return out;
}
function pbpBuild(lg, m, sum){
  const sp = sportOf(lg);
  try { const L1 = sp === "soccer" ? pbpSoccer(sum) : sp === "basketball" ? pbpBasketball(sum, m) : pbpBaseball(sum); return pbpExtras(sp, m, sum, L1); } catch (e) { return []; }
}
// 카드 맨 위 초록 글씨 한 줄 (가장 최근 장면)
const PBP_SEEN = {};
// 가장 최근 장면 (작은 장면은 최근 4개 안에 더 큰 장면이 있으면 그걸)
const pbpLatest = k => { const L1 = PBP[k]; if (!L1 || !L1.length) return null; return [...L1.slice(-4)].reverse().find(y => !y.low) || L1[L1.length - 1]; };
function pbpTicker(lg, m){
  const k = lg + "|" + m.id, L1 = PBP[k]; if (!L1 || !L1.length || m.state === "pre") return "";
  const recent = L1.slice(-4), x = [...recent].reverse().find(y => !y.low) || L1[L1.length - 1], fresh = PBP_SEEN[k] !== undefined && PBP_SEEN[k] !== x.id;
  PBP_SEEN[k] = x.id;
  return `<div class="lpbp ${x.big ? "big" : ""} ${fresh ? "new" : ""}" data-pbpid="${esc(x.id)}" title="${esc(x.t)}"><span class="pt">${esc(x.t)}</span>${x.txt}</div>`;
}
// 경기 상세 창이 열려 있는 동안 문자중계를 20초마다 새로
// ---------------------------------------------------------------- 📊 경기 기록 (팀 기록 막대 그래프)
const ST_DEF = {
  soccer:[["possessionPct", "점유율", "%"], ["totalShots", "슈팅"], ["shotsOnTarget", "유효 슈팅"], ["wonCorners", "코너킥"], ["saves", "선방"], ["foulsCommitted", "파울"],
    ["offsides", "오프사이드"], ["yellowCards", "경고"], ["redCards", "퇴장"], ["totalPasses", "패스"], ["passPct", "패스 성공률", "pct"], ["totalCrosses", "크로스"],
    ["totalTackles", "태클"], ["interceptions", "가로채기"], ["blockedShots", "슈팅 블록"]],
  basketball:[["fieldGoalsMade-fieldGoalsAttempted", "야투", "ma"], ["threePointFieldGoalsMade-threePointFieldGoalsAttempted", "3점슛", "ma"], ["freeThrowsMade-freeThrowsAttempted", "자유투", "ma"],
    ["totalRebounds", "리바운드"], ["offensiveRebounds", "공격 리바운드"], ["assists", "어시스트"], ["steals", "스틸"], ["blocks", "블록"], ["totalTurnovers", "턴오버"],
    ["fouls", "파울"], ["pointsInPaint", "페인트존 득점"], ["fastBreakPoints", "속공 득점"], ["turnoverPoints", "턴오버로 내준 점수"], ["largestLead", "최다 점수 차 리드"]],
  baseball:[["batting.H", "안타"], ["batting.HR", "홈런"], ["batting.2B", "2루타"], ["batting.BB", "볼넷"], ["batting.SO", "삼진(타자)"], ["batting.SB", "도루"], ["fielding.E", "실책"], ["pitching.K", "탈삼진(투수)"]]};
function teamStats(t, sp){
  const o = {};
  for (const x of t?.statistics || []){
    if (sp === "baseball"){ for (const y of x.stats || []) { const k = x.name + "." + (y.abbreviation || y.name); if (!(k in o)) o[k] = y.displayValue; } }
    else o[x.name] = x.displayValue;
  }
  return o;
}
function statsSection(m, sum, sp){
  if (m.state === "pre") return "";
  const ts = sum?.boxscore?.teams || [];
  const h = ts.find(t => t.homeAway === "home" || String(t.team?.id) === String(m.home.id)), a = ts.find(t => t !== h);
  if (!h || !a) return "";
  const H = teamStats(h, sp), A = teamStats(a, sp), rows = [];
  for (const [k, lab, ty] of ST_DEF[sp] || []){
    if (H[k] == null || A[k] == null) continue;
    let hv, av, hs, as;
    if (ty === "ma"){ const p = v => String(v).split("-").map(Number); const [hm, ha] = p(H[k]), [am, aa] = p(A[k]); hv = ha ? hm / ha : 0; av = aa ? am / aa : 0; hs = `${hm}/${ha} <small>${Math.round(hv * 100)}%</small>`; as = `${am}/${aa} <small>${Math.round(av * 100)}%</small>`; }
    else if (ty === "pct"){ hv = parseFloat(H[k]); av = parseFloat(A[k]); if (hv <= 1 && av <= 1){ hv *= 100; av *= 100; } hs = Math.round(hv) + "%"; as = Math.round(av) + "%"; }
    else { hv = parseFloat(H[k]) || 0; av = parseFloat(A[k]) || 0; hs = (ty === "%" ? Math.round(hv) : esc(H[k])) + (ty === "%" ? "%" : ""); as = (ty === "%" ? Math.round(av) : esc(A[k])) + (ty === "%" ? "%" : ""); }
    if (!hv && !av && !["redCards", "yellowCards", "batting.HR", "fielding.E"].includes(k)) continue;
    const tot = hv + av, hp = tot ? hv / tot * 100 : 50;
    rows.push(`<div class="str"><span class="sv ${hv > av ? "hi" : ""}">${hs}</span><div class="stm"><em>${lab}</em><div class="stb"><i class="h" style="width:${hp.toFixed(1)}%"></i><i class="a" style="width:${(100 - hp).toFixed(1)}%"></i></div></div><span class="sv a ${av > hv ? "hi" : ""}">${as}</span></div>`);
  }
  if (!rows.length) return "";
  return `<div class="sec" id="stsec"><div class="sec-h"><h3>📊 경기 기록</h3><span class="muted sp">${esc(ko(m.home.name))} <b class="sth">■</b> vs <b class="sta">■</b> ${esc(ko(m.away.name))}${m.state === "in" ? " · 20초마다 업데이트" : ""}</span></div>
    <div class="card stcard">${rows.join("")}</div></div>`;
}
function pbpLoop(lg, m){
  clearTimeout(PBP.loop);
  PBP.loop = setTimeout(async () => {
    if (!modal.open || S.modalMatch !== m.id) return;
    try {
      const s = await espn(summaryPath(lg, m.id), 15);
      if (sportOf(lg) !== "soccer") await withTimeout(lookupPlayers(playerNames(s), OCC[sportOf(lg)]), 2500);
      const se = document.getElementById("stsec"), sh = statsSection({...m, state:"in"}, s, sportOf(lg)); if (se && sh && modal.open && S.modalMatch === m.id) se.outerHTML = sh;
      const el = document.getElementById("pbpsec"), html = pbpSection(lg, m, s);
      if (el && html && modal.open && S.modalMatch === m.id){ const open = el.querySelector("details")?.open; el.outerHTML = html; if (open) document.querySelector("#pbpsec details")?.setAttribute("open", ""); }
      const st = s?.header?.competitions?.[0]?.status?.type?.state;
      if (st && st !== "in") return;
    } catch {}
    pbpLoop(lg, m);
  }, 20000);
}
// 경기 상세 창: 전체 문자중계 (최신이 위)
function pbpSection(lg, m, sum){
  const L1 = pbpBuild(lg, m, sum); if (!L1.length) return "";
  PBP[lg + "|" + m.id] = L1;
  const rows = L1.slice().reverse();
  let fold = false; try { fold = localStorage.getItem("pbp.fold") === "1"; } catch {}
  return `<div class="sec ${fold ? "fold" : ""}" id="pbpsec"><div class="sec-h"><h3>📝 문자중계</h3><span class="muted sp">${m.state === "in" ? "20초마다 업데이트 · " : ""}최신이 위</span><button class="linkbtn pbptg" data-pbptg aria-expanded="${!fold}">${fold ? "펼치기 ▼" : "접기 ▲"}</button></div>
    <ul class="pbpl">${rows.slice(0, 80).map(x => `<li class="${x.big ? "big" : ""}"><span class="pt">${esc(x.t)}</span><span>${x.txt}</span></li>`).join("")}</ul>
    ${rows.length > 80 ? `<details class="pbpmore"><summary>이전 장면 ${rows.length - 80}개 더 보기</summary><ul class="pbpl">${rows.slice(80).map(x => `<li class="${x.big ? "big" : ""}"><span class="pt">${esc(x.t)}</span><span>${x.txt}</span></li>`).join("")}</ul></details>` : ""}</div>`;
}
// ================================================================ 전체 리그 경기 목록 (검색 · 캡처 인식 · PiP 공용)
const IDX = {t:0, p:null, list:[]};
const ym = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}`;
const sportOf = lg => LEAGUES[lg].sport;
function loadIndex(force){
  if (!force && IDX.p && Date.now() - IDX.t < 60000) return IDX.p;
  IDX.t = Date.now();
  const now = new Date(), months = [ym(now)];
  if (now.getDate() > 18){ const n = new Date(now.getFullYear(), now.getMonth() + 1, 1); months.push(ym(n)); }
  if (now.getDate() <= 2){ const pv = new Date(now.getFullYear(), now.getMonth() - 1, 1); months.unshift(ym(pv)); }  // 홈의 '어제'가 지난달일 때
  const one = async ([lg, Lg]) => {
    const base = `site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard`;
    const paths = [base, `${base}?dates=${ymd(now)}`, ...months.map(m => `${base}?dates=${m}&limit=500`)];
    // 요청 줄이기(ESPN이 너무 많은 요청에 접속을 막음): 지금 경기 중이거나 2시간 안에 시작/4시간 안에 시작한 리그만 30초, 나머지 15분, 한 달 일정 1시간 (PiP 켜져 있으면 20초)
    const hot = IDX.list.some(x => x.lg === lg && (x.m.state === "in" || (x.m.state === "pre" && Math.abs(new Date(x.m.date) - now) < 2 * 36e5) || (x.m.state === "post" && now - new Date(x.m.date) < 4 * 36e5 && now - new Date(x.m.date) > 0 && false)));
    const ttl = i => i === 0 ? (hot || !IDX.list.length ? (typeof PIP !== "undefined" && PIP.on ? 20 : 30) : 900) : i === 1 ? (hot ? 120 : 900) : 3600;
    const lists = await Promise.all(paths.map((p, i) => espn(p, ttl(i)).then(j => j.events || []).catch(() => [])));
    const by = new Map();
    for (const e of lists.flat()) if (!by.has(String(e.id))) by.set(String(e.id), e);  // 앞쪽(오늘·실시간)이 우선
    return [...by.values()].map(nEvent).filter(m => m.home && m.away).map(m => ({lg, m}));
  };
  // 한꺼번에 100개 넘게 보내지 않도록 6개 리그씩 · 리그마다 20초 넘으면 그 리그만 빼고 진행
  const jobs = Object.entries(LEAGUES).filter(([, x]) => !x.disabled), res = new Array(jobs.length).fill([]);
  let next = 0;
  const worker = async () => { while (next < jobs.length){ const i = next++; res[i] = await Promise.race([one(jobs[i]).catch(() => []), new Promise(r => setTimeout(() => r([]), 20000))]); } };
  IDX.p = Promise.all(Array.from({length:6}, worker)).then(() => { IDX.list = res.flat(); IDX.done = true; IDX.fail = !IDX.list.length; return IDX.list; });
  return IDX.p;
}
const normS = s => String(s || "").toLowerCase().replace(/[\s.\-·'’()]/g, "");
function addPickFrom(lg, m, grp){
  const g = grp || addGrp();
  if (PICKS.some(p => p.lg === lg && p.id === m.id && p.grp === g)) return false;
  PICKS.push({lg, id:m.id, date:m.date, home:m.home.name, away:m.away.name, at:Date.now(), grp:g});
  MY.t = 0; savePicks(); updateMyBadge();
  return true;
}
const lgChip = lg => `<span class="mk xs" style="background:${LEAGUES[lg].color}">${LEAGUES[lg].mark}</span>`;
function miniRow({lg, m}, opt = {}){
  const live = m.state === "in", post = m.state === "post";
  // 가운데 칸: 위 = 점수(또는 시작 시간), 아래 = 상태(종료·진행 시간·남은 시간)
  const tot = sportOf(lg) !== "soccer" && (live || post) ? ` · 합 ${(Number(m.home.score) || 0) + (Number(m.away.score) || 0)}` : "";
  const cd = m.state === "pre" ? countdown(m.date) : "";
  const top = live || post ? `<b class="msc">${m.home.score ?? 0} : ${m.away.score ?? 0}</b>` : `<b class="mtime">${opt.today ? "" : md(m.date) + " "}${timeOnly(m.date)}</b>`;
  const st = live ? `<small class="mst live">● ${esc(liveText(m, sportOf(lg)))}${tot}</small>` : post ? `<small class="mst">종료${tot}</small>` : `<small class="mst ${cd ? "cd" : ""}">${cd || "예정"}</small>`;
  const pk = opt.pk, pkMid = pk ? [pk.draw ? "무 픽" : "", pk.over ? (pk.over === true ? "오버 픽" : pk.over) : "", pk.under ? (pk.under === true ? "언더 픽" : pk.under) : "", pk.hcl || ""].filter(Boolean) : [];
  const mid = `<span class="mmid">${pkMid.length ? `<span class="pkm">${pkMid.map(t => `<em class="pkb">${t}</em>`).join("")}</span>` : ""}${top}${st}</span>`;
  const hb = pk && pk.home ? '<em class="pkb">픽</em>' : "", ab = pk && pk.away ? '<em class="pkb">픽</em>' : "";
  if (opt.compact) return `<div class="mrow cp ${live ? "is-live" : ""} ${opt.flash ? "flash" : ""}" data-open="${lg}|${m.id}">
    <div class="mteams wst"><span class="mt h">${logo(m.home.logo)}<span>${esc(ko(m.home.name))}</span>${hb}</span>${mid}<span class="mt a">${ab}<span>${esc(ko(m.away.name))}</span>${logo(m.away.logo)}</span>${opt.noPick ? "<span></span>" : pickBtn(lg, m.id, true)}</div></div>`;
  return `<div class="mrow ${live ? "is-live" : ""} ${opt.flash ? "flash" : ""}" data-open="${lg}|${m.id}">
    <div class="mtop">${lgChip(lg)}<span class="mlg">${esc(LEAGUES[lg].short)}</span>${opt.noPick ? "" : pickBtn(lg, m.id, true)}</div>
    <div class="mteams"><span class="mt h">${logo(m.home.logo)}<span>${esc(ko(m.home.name))}</span>${hb}</span>${mid}<span class="mt a">${ab}<span>${esc(ko(m.away.name))}</span>${logo(m.away.logo)}</span></div></div>`;
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-open]");
  if (!t || e.target.closest("[data-pick]")) return;
  const [lg, id] = t.dataset.open.split("|");
  if (window.PIPW && t.ownerDocument === PIPW.document) window.focus();
  openMyMatch(lg, id);
});
