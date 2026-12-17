// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// core.js — 공통 도우미 · ESPN 데이터 받기 · 리그 상태 · 광고 자리 · 경기 목록 · 팀 일정 · 결과

// ================================================================ 공통 도우미
const $ = s => document.querySelector(s);
const ko = n => KO[n] || (n ? hangul(n) : "?");
const enSport = () => ["basketball", "baseball"].includes(LEAGUES[S.lg]?.sport) ? true : undefined;  // 미국 종목은 영어식 발음
const compKo = c => COMP[c] || c || "";
// 경기 상태·메모 영어 → 한국어 (화면 표시용, 원본 값은 그대로 둠)
const stKo = d => String(d || "").replace(/^Final\/(\d*)OT$/i, (x, n) => `종료 (${n ? n + "차 " : ""}연장)`).replace(/^Final\/SO$/i, "종료 (승부치기)")
  .replace(/^Final\/(\d+)$/i, "종료 ($1이닝)").replace(/^Final$/i, "종료").replace(/^(Canceled|Cancelled)$/i, "취소").replace(/^Postponed$/i, "연기")
  .replace(/^Suspended$/i, "중단").replace(/^Abandoned$/i, "중단").replace(/^Delayed$/i, "지연").replace(/^Forfeit$/i, "몰수").replace(/^TBD$/i, "미정")
  .replace(/^Halftime$/i, "하프타임").replace(/^End of (\d)(st|nd|rd|th) Quarter$/i, "$1Q 종료");
const mnoteKo = t => String(t || "").replace(/\b(\d)(st|nd|rd|th) Leg\b/gi, "$1차전").replace(/\bAggregate\b|\bAgg\.?/gi, "합계").replace(/\bwins?\b/gi, "승")
  .replace(/\bleads? series\b/gi, "시리즈 우위").replace(/\bseries tied\b/gi, "시리즈 동률").replace(/\badvance(s)?\b/gi, "진출").replace(/\bon penalties\b|\bon pens\b/gi, "승부차기로")
  .replace(/\bGame (\d+)\b/g, "$1차전").replace(/\bRound of (\d+)\b/g, "$1강").replace(/\bQuarterfinals?\b/gi, "8강").replace(/\bSemifinals?\b/gi, "4강").replace(/\bFinal\b/g, "결승");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const logo = (u, cls="") => u ? `<img class="lg ${cls}" src="${esc(u)}" alt="" loading="lazy">` : `<span class="lg ${cls}"></span>`;
const signed = n => n > 0 ? "+" + n : String(n);
const pct = (a, n) => n ? Math.round(a / n * 100) + "%" : "-";
const fx1 = n => (Math.round(n * 100) / 100).toFixed(2);
const fx1s = n => (n > 0 ? "+" : "") + (Math.round(n * 10) / 10).toFixed(1);
const toInt = v => { if (v && typeof v === "object") v = v.displayValue ?? v.value; const n = parseFloat(v); return Number.isFinite(n) ? Math.trunc(n) : null; };
const pad = n => String(n).padStart(2, "0");
const dkey = iso => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const ymd = d => `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
const dayLabel = iso => new Date(iso).toLocaleDateString("ko-KR", {year:"numeric", month:"long", day:"numeric", weekday:"short"});
const timeOnly = iso => new Date(iso).toLocaleTimeString("ko-KR", {hour:"2-digit", minute:"2-digit", hour12:false});
const dShort = iso => new Date(iso).toLocaleDateString("ko-KR", {year:"2-digit", month:"2-digit", day:"2-digit"});
const dFull = iso => new Date(iso).toLocaleString("ko-KR", {month:"long", day:"numeric", weekday:"short", hour:"2-digit", minute:"2-digit", hour12:false});
const mdLabel = d => `${d.getMonth()+1}.${d.getDate()}`;
const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
const errBox = e => `<div class="err">${esc(e.message || e)}</div>`;

// ================================================================ 데이터 (로컬 서버 → 실패 시 ESPN 직접)
const ESPN = "https://site.api.espn.com/apis/";
// /espn 중계는 로컬 테스트 서버(app.py)에만 있음 → 공개 사이트(GitHub Pages 등)에선 처음부터 ESPN 직접 호출 (쓸데없는 404 요청 100여 개 방지)
let MODE = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /^192\.168\./.test(location.hostname) ? "server" : "direct";
const memo = new Map();
let ESPN_PAUSE = 0;  // ESPN이 거절(차단·접속 실패)하면 2분 동안 새 요청을 보내지 않음
function espn(path, ttl = 60){
  const hit = memo.get(path);
  if (hit && Date.now() - hit.t < ttl * 1000) return hit.p;
  if (MODE === "direct" && Date.now() < ESPN_PAUSE) return Promise.reject(new Error("ESPN이 잠시 접속을 막고 있습니다. 2분 뒤 자동으로 다시 시도합니다."));
  const p = (async () => {
    if (MODE === "server"){
      try {
        const r = await fetch("/espn/" + path, {cache:"no-store", signal:typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined});
        if (r.ok) return await r.json();
        if (r.status !== 404) throw new Error("서버 " + r.status);
      } catch (e) { /* 서버가 없거나 오래된 버전이면 직접 호출 */ }
      MODE = "direct";
    }
    // 응답이 15초 넘게 없으면 끊음 (회사망 등에서 요청 하나가 멈추면 화면 전체가 끝없이 기다리던 문제)
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null, tm = ac && setTimeout(() => ac.abort(), 15000);
    try {
      let r;
      try { r = await fetch(ESPN + path, {cache:"no-store", signal:ac?.signal}); }
      catch (e) { if (e?.name !== "AbortError") ESPN_PAUSE = Date.now() + 120000; throw new Error(e?.name === "AbortError" ? "ESPN 응답이 너무 늦습니다. 잠시 후 다시 시도해 주세요." : "ESPN에 접속하지 못했습니다(인터넷 문제이거나 ESPN이 잠시 막음). 2분 뒤 다시 시도합니다."); }
      if (r.status === 403 || r.status === 429) ESPN_PAUSE = Date.now() + 120000;
      if (!r.ok) throw new Error("ESPN 응답 오류 (" + r.status + ")");
      return await r.json();
    } finally { if (tm) clearTimeout(tm); }
  })();
  memo.set(path, {t:Date.now(), p});
  p.catch(() => memo.delete(path));
  return p;
}

function nTeam(c){
  const t = c.team || {};
  const prob = (c.probables || [])[0];
  return {id:String(t.id), name:t.displayName || t.name, abbr:t.abbreviation, logo:t.logo || (t.logos || [{}])[0]?.href,
          score:toInt(c.score), shootout:toInt(c.shootoutScore), winner:c.winner,
          probable: prob && prob.athlete ? {name:prob.athlete.displayName, img:prob.athlete.headshot?.href || prob.athlete.headshot, stat:(prob.statistics || []).map(s => `${s.abbreviation || s.name} ${s.displayValue}`).join(" · ")} : null,
          record:(c.records || []).find(r => r.type === "total" || r.name === "overall")?.summary};
}
function nEvent(ev){
  const comp = (ev.competitions || [{}])[0], status = comp.status || ev.status || {}, st = status.type || {};
  let home = null, away = null;
  for (const c of comp.competitors || []) { if (c.homeAway === "home") home = nTeam(c); else away = nTeam(c); }
  return {id:String(ev.id), date:ev.date, stype:(ev.season || {}).slug || "", state:st.state, completed:!!st.completed, status:st.name, detail:st.shortDetail || st.detail,
          clock:status.displayClock, period:status.period, home, away, venue:(comp.venue || {}).fullName, neutral:!!comp.neutralSite,
          competition:(ev.league || {}).name || "", note:((comp.notes || [])[0] || {}).headline || ""};
}
const dedupe = evs => { const seen = new Set(), out = []; for (const e of evs){ const n = nEvent(e); if (seen.has(n.id) || !n.home || !n.away) continue; seen.add(n.id); out.push(n); } return out.sort((a, b) => (a.date || "").localeCompare(b.date || "")); };

// ---------------------------------------------------------------- 리그 상태
const ST = {};
const S = {lg:"unl", tab:"matches", chip:"ALL", mStatus:"ALL", modalMatch:null, poll:null, livePoll:null, myPoll:null, stView:"table"};
const L = () => LEAGUES[S.lg];
// ================================================================ 💰 광고 자리 (지금은 꺼짐)
// 켜는 법: ADS.on = true, client = "ca-pub-…", slots에 자리별 광고 단위 번호 → <head>에 애드센스 스크립트 추가.
// 미리보기: 주소 끝에 ?adtest 를 붙이면 노란 점선으로 광고 자리만 보임.
// 넣지 않는 곳: PiP 미니 창, 검색·캡처 창, 예측(배당) 버튼 바로 옆, 글쓰기 창 — 잘못 눌림·정책 위반 방지
const ADS = {on:false, test:/[?&]adtest\b/.test(location.search), client:"", slots:{home:"", league:"", matches:"", detail:"", my:""}};
function adSlot(name){
  if (ADS.test) return `<div class="adslot test" data-ad="${name}">📢 광고 자리 · ${name}</div>`;
  if (!ADS.on || !ADS.client || !ADS.slots[name]) return "";
  setTimeout(() => { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch {} }, 0);
  return `<div class="adslot" data-ad="${name}"><small>광고</small><ins class="adsbygoogle" style="display:block" data-ad-client="${ADS.client}" data-ad-slot="${ADS.slots[name]}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`;
}
const isNL = lg => lg === "unl" || lg === "cnl";  // 네이션스리그(리그 A~D, 조별 순위)
// 지난 시즌을 보고 있으면(S.season) 그 리그의 데이터는 "리그@연도" 칸에 따로 보관
const seasonOf = lg => lg === S.lg ? S.season : null;
const dkeyOf = k => LEAGUES[k] && seasonOf(k) ? k + "@" + seasonOf(k) : k;
const D = (k = S.lg) => { const key = dkeyOf(k); return ST[key] || (ST[key] = {groups:[], info:{}, matches:[], forms:null, teamCache:{}, teamRes:{}, sumCache:{}, week:null, weekCache:{}, loaded:false, scrolled:false}); };

function lettersInclude(spec, x){
  for (const tok of spec.replace(/\s/g, "").split(",")){
    if (tok.includes("-")){ const [a, b] = tok.split("-"); if (x >= a && x <= b) return true; }
    else if (tok === x) return true;
  }
  return false;
}
function noteKo(desc, letter){
  if (!desc) return "";
  if (!letter) return NOTE[desc] || desc;
  for (const part of desc.split(";")){
    const m = part.trim().match(/^([A-D](?:\s*[-,]\s*[A-D])*)\s*:\s*(.+)$/);
    if (m && lettersInclude(m[1], letter)) return NOTE[m[2].trim()] || m[2].trim();
  }
  return "";
}
const MLB_DIV = {ALE:"AL 동부", ALC:"AL 중부", ALW:"AL 서부", NLE:"NL 동부", NLC:"NL 중부", NLW:"NL 서부"};
function groupLabel(lg, g){
  if (lg === "unl") return g.name.replace(/^Group\s*/i, "") + "조";
  if (lg === "cnl"){ const m = (g.name || "").match(/League\s+([A-D]),\s*Group\s+([A-Z])/i); return m ? `리그 ${m[1]} · ${m[2]}조` : g.name; }
  if (lg === "mls") return /East/i.test(g.name) ? "동부 콘퍼런스" : /West/i.test(g.name) ? "서부 콘퍼런스" : g.name;
  if (lg === "acl") return /East/i.test(g.name) ? "동아시아 (East)" : /West/i.test(g.name) ? "서아시아 (West)" : g.name;
  const gm = (g.name || "").match(/^Group\s+([A-L])$/i);
  if (gm) return gm[1].toUpperCase() + "조";  // 예전 챔스·유로파 조별리그
  if (LEAGUES[lg].sport === "soccer") return LEAGUES[lg].name;  // 단일 리그 표
  if (lg === "mlb") return MLB_DIV[g.abbreviation] || g.name;
  return (g.name || "").replace("Eastern Conference", "동부 콘퍼런스").replace("Western Conference", "서부 콘퍼런스");
}

// ESPN 응답의 시즌 정보: 보통 seasons[0], 컵대회 등은 season(단수) 또는 빈 객체
const seasonOfResp = d => (Array.isArray(d.seasons) && d.seasons[0]) || d.season || {};
// seasonYr: 시즌 연도(예: 2025). 없으면 현재 시즌
async function loadStandings(lg, seasonYr, noFallback){
  const Lg = LEAGUES[lg], q = Lg.standingsQuery || "";
  const sq = seasonYr ? (q ? q + "&" : "?") + "season=" + seasonYr : q;
  const d = await espn(`v2/sports/${Lg.sport}/${Lg.slug}/standings${sq}`, seasonYr ? 3600 : 60);
  // 새 시즌이 아직 시작 전이라 모든 팀이 0경기면(예: MLS 비시즌) 지난 시즌 최종 순위를 보여줌
  if (!seasonYr && !noFallback && Lg.sport === "soccer"){
    const ents = []; (function w(n){ if (n.standings?.entries) ents.push(...n.standings.entries); (n.children || []).forEach(w); })(d);
    const gp = e => Number(((e.stats || []).find(s => s.name === "gamesPlayed") || {}).value) || 0;
    const y = Number(seasonOfResp(d).year);
    if (ents.length && ents.every(e => gp(e) === 0) && y) { const r = await loadStandings(lg, y - 1, true); r.offseason = true; r.season = `${y - 1} 시즌 최종 순위 (새 시즌 시작 전)`; return r; }
  }
  const season = seasonOfResp(d), groups = [];
  (function walk(n){ if (n.standings?.entries?.length) groups.push(n); (n.children || []).forEach(walk); })(d);
  const out = groups.map(g => {
    const cm = lg === "cnl" ? (g.name || "").match(/League\s+([A-D]),\s*Group\s+([A-Z])/i) : null;
    const code = lg === "unl" ? (g.name || "").replace(/^Group\s*/i, "") : cm ? `${cm[1]}·${cm[2]}` : (g.abbreviation || g.name);
    const letter = isNL(lg) ? code[0] : null;
    let rows = g.standings.entries.map(e => {
      const v = {}, dv = {};
      for (const x of e.stats || []){ v[x.name] = x.value; dv[x.name] = x.displayValue; }
      const t = e.team || {}, note = e.note || {};
      const w = toInt(v.wins) || 0, l = toInt(v.losses) || 0, d = toInt(v.ties) || 0;
      return {id:String(t.id), name:t.displayName, abbr:t.abbreviation, logo:(t.logos || [{}])[0]?.href,
        rank:toInt(v.rank) || 0, seed:toInt(v.playoffSeed) || 0, p:toInt(v.gamesPlayed) ?? (w + l + d), w, d, l,
        gf:toInt(v.pointsFor) || 0, ga:toInt(v.pointsAgainst) || 0, gd:toInt(v.pointDifferential) || 0, pts:toInt(v.points) || 0,
        wp:Number(v.winPercent) || 0, pct:dv.winPercent || "-", gb:dv.gamesBehind || "-", home:dv.Home || "-", road:dv.Road || "-",
        l10:dv["Last Ten Games"] || "-", streak:dv.streak || "-", avgFor:dv.avgPointsFor || "-", avgAgainst:dv.avgPointsAgainst || "-",
        clincher:dv.clincher || "", note:note.description, noteColor:note.color};
    });
    if (Lg.sport === "soccer") rows.sort((a, b) => (a.rank || 99) - (b.rank || 99));
    else if (lg === "nba" && rows.every(r => r.seed)) rows.sort((a, b) => a.seed - b.seed);
    else rows.sort((a, b) => b.wp - a.wp || b.w - a.w);
    rows.forEach((r, i) => {
      if (Lg.sport !== "soccer") r.rank = i + 1;
      // 순위 구간 표시
      if (Lg.sport === "soccer"){ r.zone = noteKo(r.note, letter); r.noteColor = r.zone ? (ZONE_COLOR[r.zone] || cleanColor(r.noteColor)) : ""; }
      else if (lg === "nba"){ if (r.seed && r.seed <= 6){ r.zone = "플레이오프 직행"; r.noteColor = "#81D6AC"; } else if (r.seed && r.seed <= 10){ r.zone = "플레이-인"; r.noteColor = "#FEE59A"; } }
      else if (lg === "mlb" && /^[xyzw*]$/.test(r.clincher)){ r.zone = "포스트시즌 진출"; r.noteColor = "#81D6AC"; }
    });
    return {name:g.name, code, letter, label:groupLabel(lg, g), rows};
  });
  if (isNL(lg)) out.sort((a, b) => a.code.localeCompare(b.code));
  const yr = (season.displayName || "").match(/\d{4}(-\d{2})?/);
  return {season:yr ? yr[0] + " 시즌" : "", year:season.year, start:season.startDate, end:season.endDate, groups:out};
}
function applyStandings(lg, st){
  const d = D(lg);
  d.season = st.season; d.year = st.year; d.start = st.start; d.end = st.end; d.groups = st.groups; d.info = {};
  if (!seasonOf(lg) && st.year) ST[lg].curYear = Number(st.year);  // 시즌 선택 메뉴 기준 연도
  if (seasonOf(lg)){
    const y = Number(seasonOf(lg));
    d.season = seasonLabel(lg, y) + " 시즌"; d.year = y;
    d.start = lg === "nba" ? `${y - 1}-09-01` : (lg === "mlb" || lg === "mls") ? `${y}-01-01` : `${y}-07-01`;
  }  // ESPN 시즌 이름이 현재 시즌으로 올 때가 있음
  for (const g of st.groups) for (const r of g.rows) d.info[r.id] = {...r, group:g.code, groupLabel:g.label, letter:g.letter};
}

// ---------------------------------------------------------------- 경기 목록
async function loadSeasonMatches(lg){
  const Lg = LEAGUES[lg], y = Number(D(lg).year) || new Date().getFullYear();
  const months = Lg.months ? Lg.months.map(m => m[0] === "+" ? `${y + 1}${m.slice(1)}` : `${y}${m}`) : [`${y}09`, `${y}10`, `${y}11`, `${y+1}03`, `${y+1}06`];
  const lists = await Promise.all(months.map(m => espn(`site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard?dates=${m}&limit=300`, 60).then(j => j.events || []).catch(() => [])));
  return dedupe(lists.flat());
}
function weekStart(d){ const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
async function loadWeek(lg, start){
  const Lg = LEAGUES[lg];
  const days = [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return ymd(d); });
  const lists = await Promise.all(days.map(dd => espn(`site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard?dates=${dd}`, 60).then(j => j.events || []).catch(() => [])));
  return dedupe(lists.flat());
}
async function initialWeek(lg){
  const Lg = LEAGUES[lg];
  try {
    const sb = await espn(`site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard`, 60);
    const day = sb.day?.date || (sb.events || [])[0]?.date;
    if (day) return weekStart(new Date(day.length === 10 ? day + "T12:00:00" : day));
  } catch {}
  return weekStart(new Date());
}
async function loadMatches(lg){
  const d = D(lg);
  if (LEAGUES[lg].sched === "months") { d.matches = await loadSeasonMatches(lg); return; }
  if (!d.week && seasonOf(lg)){  // 지난 시즌: 시즌 마지막 즈음 주부터 보여줌 (ESPN 종료일은 믿기 어려워 종목별로 지정)
    const y = Number(seasonOf(lg));
    const last = lg === "nba" ? `${y}-06-10` : lg === "mlb" ? `${y}-09-26` : lg === "mls" ? `${y}-10-15` : `${y + 1}-05-17`;
    d.week = weekStart(new Date(last + "T12:00:00"));
  }
  if (!d.week) d.week = await initialWeek(lg);
  d.matches = await loadWeek(lg, d.week);
}

// ---------------------------------------------------------------- 팀 일정
async function teamData(lg, id){
  const Lg = LEAGUES[lg];
  let past = [], upcoming = [], info = {};
  const sy = seasonOf(lg), sq = sy ? `?season=${sy}` : "";  // 지난 시즌이면 그 시즌 일정
  if (Lg.scope === "all"){
    const base = `site/v2/sports/${Lg.sport}/all/teams/${id}/schedule`;
    const [p, f] = await Promise.all([espn(base + sq, sy ? 3600 : 600), sy ? {} : espn(base + "?fixture=true", 300).catch(() => ({}))]);
    info = p.team || {};
    past = (p.events || []).map(nEvent);
    // 봄~가을 리그(MLS 등)는 시즌이 끝나면 ESPN 기본값이 다음 시즌으로 넘어가 지난 경기가 0개로 옴 → 올해·작년 시즌으로 다시 받기
    if (!sy && past.filter(e => e.completed).length < 5){
      const y = new Date().getFullYear();
      for (const yy of [y, y - 1]){
        const q = await espn(base + "?season=" + yy, 600).catch(() => ({}));
        const more = (q.events || []).map(nEvent);
        if (more.some(e => e.completed)){ const seen = new Set(past.map(e => e.id)); past = past.concat(more.filter(e => !seen.has(e.id))); break; }
      }
    }
    upcoming = (f.events || []).map(nEvent);
    if (!Lg.national) past = past.filter(e => !/Friendly|Emirates Cup|Trofeo|Gamper/i.test(e.competition));  // 클럽 친선·프리시즌 경기 제외
  } else {
    const base = `site/v2/sports/${Lg.sport}/${Lg.slug}/teams/${id}/schedule`;
    const p = await espn(base + sq, sy ? 3600 : 600);
    info = p.team || {};
    let evs = (p.events || []).map(nEvent);
    if (Lg.sport === "baseball" || evs.filter(e => e.completed).length < 10){  // 기본 일정이 포스트시즌뿐일 수 있어 정규시즌도 합침
      const r = await espn(base + (sq ? sq + "&" : "?") + "seasontype=2", 600).catch(() => ({}));
      evs = evs.concat((r.events || []).map(nEvent));
    }
    const seen = new Set(); evs = evs.filter(e => !seen.has(e.id) && seen.add(e.id));
    past = evs; upcoming = evs;
  }
  past = past.filter(e => e.completed && e.home && e.away).sort((a, b) => b.date.localeCompare(a.date));
  upcoming = upcoming.filter(e => !e.completed && e.state !== "post" && e.home && e.away).sort((a, b) => a.date.localeCompare(b.date));
  return {id, name:info.displayName, logo:info.logo || (info.logos || [{}])[0]?.href, past, upcoming};
}
function getTeam(id, lg = S.lg){
  const d = D(lg);
  if (!d.teamCache[id]) d.teamCache[id] = teamData(lg, id).then(t => { d.teamRes[id] = t; return t; }).catch(e => { delete d.teamCache[id]; throw e; });
  return d.teamCache[id];
}
// 최근 경기 흐름을 이 대회 경기만으로 볼지: 리그·챔스·유로파·컨퍼런스 등은 예, 컵대회·친선은 경기 수가 적어 모든 대회
const compOnly = (Lg = L()) => Lg.scope === "all" && !!Lg.comp && !Lg.cup && Lg.slug !== "fifa.friendly";
async function loadForms(lg){
  const d = D(lg), ids = d.groups.flatMap(g => g.rows.map(r => r.id)), out = {};
  for (let i = 0; i < ids.length; i += 8)
    await Promise.all(ids.slice(i, i + 8).map(id => getTeam(id, lg).then(t => { out[id] = (compOnly(LEAGUES[lg]) ? t.past.filter(e => e.competition === LEAGUES[lg].comp) : t.past).slice(0, 5); }).catch(() => { out[id] = []; })));
  d.forms = out;
  if (S.lg === lg && S.tab === "standings") renderStandings();
  if (S.lg === lg && S.tab === "matches" && LEAGUES[lg].sport === "soccer") renderMatches();  // 라운드 표시 갱신
}

// 축구 라운드: 두 팀의 이번 시즌 같은 대회 일정 중 이 경기 전 경기 수 + 1 (ESPN이 라운드 번호를 주지 않아 계산)
function roundOf(m, lg = S.lg){
  const Lg = LEAGUES[lg];
  if (!Lg || Lg.sport !== "soccer" || !m.home || !m.away) return "";
  const d = D(lg), start = d.start ? d.start.slice(0, 10) : "0000";
  const phase = lg === "ucl" || lg === "uel" || lg === "uecl";
  const count = id => {
    const t = d.teamRes[id]; if (!t) return null;
    const seen = new Set(); let n = 0;
    for (const e of [...t.past, ...t.upcoming]){
      if (seen.has(e.id)) continue; seen.add(e.id);
      if (e.competition !== Lg.comp || dkey(e.date) < start) continue;
      if (phase && e.stype && e.stype !== "league-phase") continue;  // 챔스·유로파 예선·토너먼트 제외
      if (e.date < m.date) n++;
    }
    return n + 1;
  };
  const a = count(m.home.id), b = count(m.away.id);
  const n = a == null ? b : b == null ? a : Math.min(a, b);
  if (!n) return "";
  if (phase){ if (m.stype && m.stype !== "league-phase") return ""; return n <= 8 ? `리그 페이즈 ${n}차전` : ""; }
  if (isNL(lg)) return `${n}차전`;
  return `${n}R`;
}

// ---------------------------------------------------------------- 결과·통계
// sp: 종목(기본 = 지금 리그). 홈 응원팀 카드처럼 다른 리그 화면에서 부를 땐 꼭 넘길 것 — 안 넘기면 축구 무승부가 '패'로 바뀌던 문제
function resultFor(ev, tid, sp = L().sport){
  const isHome = ev.home.id === tid;
  const me = isHome ? ev.home : ev.away, op = isHome ? ev.away : ev.home;
  if (me.score == null || op.score == null) return null;
  let r = me.score > op.score ? "W" : me.score < op.score ? "L" : "D";
  let pk = null;
  if (r === "D" && /PEN/.test(ev.status || "")) pk = me.winner ? "승부차기 승" : "승부차기 패";
  if (r === "D" && sp !== "soccer" && me.winner != null) r = me.winner ? "W" : "L";
  return {ev, me, op, r, gf:me.score, ga:op.score, home:isHome, pk};
}
function stats(rs){
  const s = {n:rs.length, W:0, D:0, L:0, gf:0, ga:0, cs:0, fts:0, o25:0, btts:0};
  for (const r of rs){ s[r.r]++; s.gf += r.gf; s.ga += r.ga; if (!r.ga) s.cs++; if (!r.gf) s.fts++; if (r.gf + r.ga > 2) s.o25++; if (r.gf && r.ga) s.btts++; }
  s.avgGf = s.n ? s.gf / s.n : 0; s.avgGa = s.n ? s.ga / s.n : 0; s.avgTot = s.avgGf + s.avgGa; s.margin = s.avgGf - s.avgGa;
  return s;
}
const recordText = s => L().sport === "soccer" ? `${s.W}승 ${s.D}무 ${s.L}패` : `${s.W}승 ${s.L}패`;
function kpis(s, label){
  const sp = L().sport, k = (v, t) => `<div class="kpi"><div class="v">${v}</div><div class="k">${t}</div></div>`;
  const items = [k(recordText(s), label)];
  if (sp === "soccer") items.push(k(fx1(s.avgGf), "경기당 득점"), k(fx1(s.avgGa), "경기당 실점"), k(s.cs, "무실점 경기"), k(s.fts, "무득점 경기"), k(pct(s.o25, s.n), "2.5골 오버"), k(pct(s.btts, s.n), "양팀 득점"));
  else if (sp === "basketball") items.push(k(fx1(s.avgGf), "평균 득점"), k(fx1(s.avgGa), "평균 실점"), k(fx1s(s.margin), "평균 점수차"), k(fx1(s.avgTot), "평균 총점"));
  else items.push(k(fx1(s.avgGf), "경기당 득점"), k(fx1(s.avgGa), "경기당 실점"), k(fx1(s.avgTot), "경기당 총점"), k(s.cs, "무실점 경기"), k(s.fts, "무득점 경기"));
  return `<div class="kpis">${items.join("")}</div>`;
}
const badge = r => `<span class="f f-${r}">${RK[r]}</span>`;
function formStrip(tid){
  const d = D();
  if (d.forms === null) return `<span class="form">${'<span class="f f-x"></span>'.repeat(5)}</span>`;
  const evs = (d.forms[tid] || []).map(e => resultFor(e, tid)).filter(Boolean).reverse();
  if (!evs.length) return '<span class="muted">-</span>';
  return `<span class="form">${evs.map(x => `<span class="f f-${x.r}" title="${esc(dShort(x.ev.date))} ${esc(ko(x.op.name))} ${x.gf}-${x.ga} · ${esc(compKo(x.ev.competition) || L().short)}">${RK[x.r]}</span>`).join("")}</span>`;
}
const HOSTS = ["United States","USA","Mexico","Canada"];
const isNeutral = ev => ev.neutral || (/^FIFA World Cup$/.test(ev.competition || "") && !HOSTS.includes(ev.home.name));
const venueKo = (ev, home) => isNeutral(ev) ? "중립" : home ? "홈" : "원정";
