// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// home.js — 홈 화면 · 경기 검색 · 베팅내역 캡처 · 직접 검색해서 담기

// ================================================================ 🏠 홈: 오늘의 경기 (모든 리그·종목 한곳에)
const SPORTS = [["all", "전체"], ["soccer", "⚽ 축구"], ["basketball", "🏀 농구"], ["baseball", "⚾ 야구"]];
const LG_ORDER = SPORT_GROUPS.flatMap(g => g.keys);
S.homeSport = lsGet("home.sport", "all"); S.homeState = "all";
const countdown = iso => { const mi = Math.round((new Date(iso) - Date.now()) / 6e4); return mi <= 0 ? "곧 시작" : mi < 60 ? `${mi}분 후` : mi < 180 ? `${Math.floor(mi / 60)}시간 ${mi % 60 ? (mi % 60) + "분 " : ""}후` : ""; };
const DAYW = {"-1":"어제", "0":"오늘", "1":"내일"};
const dayName = off => DAYW[off] || (Number(off) > 0 ? `${off}일 후` : `${-off}일 전`);
// 어제~내일 밖의 날짜: 모든 리그에서 그날 일정을 따로 모음 (기기 날짜 기준이라 ESPN 날짜 앞뒤 하루씩 같이 받음)
const DAYX = {};
function loadDay(off){
  if (DAYX[off]) return DAYX[off];
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off);
  const ds = [-1, 0, 1].map(k => { const x = new Date(d); x.setDate(x.getDate() + k); return ymd(x); });
  DAYX[off] = Promise.all(Object.entries(LEAGUES).filter(([, x]) => !x.disabled).map(async ([lg, Lg]) => {
    const lists = await Promise.all(ds.map(dd => espn(`site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard?dates=${dd}`, off < 0 ? 3600 : 600).then(j => j.events || []).catch(() => [])));
    return dedupe(lists.flat()).map(m => { EVX[lg + "|" + m.id] = EVX[lg + "|" + m.id] || m; return {lg, m}; });
  })).then(a => a.flat()).catch(() => { delete DAYX[off]; return []; });
  return DAYX[off];
}
const STO = {in:0, pre:1, post:2};  // 홈 상자 안 순서: 진행 중 → 예정 → 종료(맨 아래)
// 홈 일정 한 줄: 시간·상태 | 리그 | 홈팀 | 점수 | 원정팀 | ☆
function lsRow({lg, m}){
  const Lg = LEAGUES[lg], live = m.state === "in", post = m.state === "post";
  const t = live ? `<b class="lv">● ${esc(liveText(m, sportOf(lg)))}</b>` : post ? "종료" : `<b>${timeOnly(m.date)}</b>${countdown(m.date) ? `<small>${countdown(m.date).replace(/시간 \d+분 후$/, "시간 후")}</small>` : ""}`;
  const sc = live || post ? `<b>${m.home.score ?? 0}</b><i>:</i><b>${m.away.score ?? 0}</b>` : `<i class="vs">vs</i>`;
  const hw = post && Number(m.home.score) > Number(m.away.score) ? "w" : "", aw = post && Number(m.away.score) > Number(m.home.score) ? "w" : "";
  return `<div class="lsr ${live ? "is-live" : ""} ${post ? "fin" : ""}" data-open="${lg}|${m.id}">
    <span class="lt">${t}</span>
    <span class="lsp" title="${{soccer:"축구", basketball:"농구", baseball:"야구"}[sportOf(lg)] || ""}">${{soccer:"⚽", basketball:"🏀", baseball:"⚾"}[sportOf(lg)] || ""}</span>
    <span class="ll" title="${esc(Lg.name)}"><span class="mk xs" style="background:${Lg.color}">${Lg.mark}</span><small>${esc(Lg.short)}</small></span>
    <span class="lh ${hw}"><span class="tn${ykc(lg, m, "h")}" data-s="h"><span class="tnx">${esc(ko(m.home.name))}</span></span>${logo(m.home.logo)}</span>
    <span class="lsc">${sc}</span>
    <span class="la ${aw}">${logo(m.away.logo)}<span class="tn${ykc(lg, m, "a")}" data-s="a"><span class="tnx">${esc(ko(m.away.name))}</span></span></span>
    <span class="lmb"><span class="${hw}">${logo(m.home.logo)}<span class="tn${ykc(lg, m, "h")}" data-s="h"><span class="tnx">${esc(ko(m.home.name))}</span></span><b>${live || post ? m.home.score ?? 0 : ""}</b></span><span class="${aw}">${logo(m.away.logo)}<span class="tn${ykc(lg, m, "a")}" data-s="a"><span class="tnx">${esc(ko(m.away.name))}</span></span><b>${live || post ? m.away.score ?? 0 : ""}</b></span></span>
    <span class="lod" data-odds="${lg}|${m.id}">${oddsCell(lg, m)}</span>
    ${pickBtn(lg, m.id, true)}</div>`;
}
function renderHome(fromTick){
  clearTimeout(S.homePoll);
  if (!IDX.list.length){
    if (IDX.fail){
      $("#main").innerHTML = `<div class="card live-empty"><b>경기 정보를 불러오지 못했습니다</b><span class="muted">ESPN 서버 응답이 없거나 인터넷(회사망 등)이 막고 있을 수 있습니다.</span><button class="btn primary" style="margin-top:10px" data-homeretry>다시 시도</button></div>`;
      return;
    }
    $("#main").innerHTML = '<div class="loading">오늘 경기를 모든 리그에서 모으는 중…</div>';
    loadIndex().then(() => { if (S.tab === "home" && (IDX.list.length || IDX.fail)) renderHome(); });
    return;
  }
  const now = Date.now();
  const sp = S.homeSport, okSp = x => sp === "all" || sportOf(x.lg) === sp;
  // 어제·오늘·내일 (이 기기 날짜 기준) — 한국은 유럽·미국 경기가 새벽이라 3일을 같이 봄
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const offOf = x => { const t = new Date(x.m.date); t.setHours(0, 0, 0, 0); return Math.round((t - d0) / 864e5); };
  const inRange = x => { const o = offOf(x); return o >= -1 && o <= 1; };
  const dy = S.homeDay || "all", far = dy !== "all" && Math.abs(Number(dy)) > 1;
  let src = IDX.list;
  if (far){  // 날짜를 넘겨 본 경우: 그날 일정을 따로 받아 옴
    if (!S.dayData || S.dayData.off !== dy){ $("#main").innerHTML = `<div class="loading">${dayName(dy)} 경기를 모든 리그에서 모으는 중…</div>`;
      loadDay(Number(dy)).then(list => { S.dayData = {off:dy, list}; if (S.tab === "home" && S.homeDay === dy) renderHome(); }); return; }
    src = S.dayData.list;
  }
  const span = src.filter(x => okSp(x) && (far ? offOf(x) === Number(dy) : inRange(x) || x.m.state === "in"));
  const dcnt = {all:span.length, "-1":0, "0":0, "1":0}; span.forEach(x => { const o = x.m.state === "in" ? 0 : offOf(x); if (o in dcnt) dcnt[o]++; });
  const dayOk = x => dy === "all" || String(x.m.state === "in" && !far ? 0 : offOf(x)) === dy;
  const all = span.filter(dayOk);
  const cnt = {all:all.length, in:0, pre:0, post:0}; all.forEach(x => cnt[x.m.state] = (cnt[x.m.state] || 0) + 1);
  const st = S.homeState, list0 = st === "all" ? all : all.filter(x => x.m.state === st);
  // 리그 선택(여러 개): 고른 날짜·종목·상태에 경기가 있는 리그만 보여 줌
  const lgCnt = new Map(); list0.forEach(x => lgCnt.set(x.lg, (lgCnt.get(x.lg) || 0) + 1));
  const lgs = [...lgCnt.keys()].sort((a, b) => LG_ORDER.indexOf(a) - LG_ORDER.indexOf(b));
  const selLg = new Set([...(S.homeLgs || [])].filter(k => lgCnt.has(k)));
  const list = selLg.size ? list0.filter(x => selLg.has(x.lg)) : list0;
  const live = list.filter(x => x.m.state === "in").sort((a, b) => a.m.date.localeCompare(b.m.date));
  const soon = list.filter(x => x.m.state === "pre" && new Date(x.m.date) - now < 36e5 && new Date(x.m.date) - now > -9e5);
  const picked = new Set(PICKS.map(p => p.lg + "|" + p.id));
  const mine = list.filter(x => picked.has(x.lg + "|" + x.m.id));
  // 리그별 묶음 (리그 메뉴 순서 → 시간 순)
  const byLg = new Map();
  for (const x of list.slice().sort((a, b) => LG_ORDER.indexOf(a.lg) - LG_ORDER.indexOf(b.lg) || a.m.date.localeCompare(b.m.date))){
    if (!byLg.has(x.lg)) byLg.set(x.lg, []);
    byLg.get(x.lg).push(x);
  }
  const row = x => miniRow(x, {today:true});
  const grid = arr => `<div class="hgrid">${arr.map(row).join("")}</div>`;
  const d = new Date(), selD = new Date(d0); if (dy !== "all") selD.setDate(selD.getDate() + Number(dy));
  let html = `<div class="hhead"><h2>📅 ${far ? `${selD.getMonth() + 1}월 ${selD.getDate()}일 (${"일월화수목금토"[selD.getDay()]}) 통합 일정` : `${d.getMonth() + 1}월 ${d.getDate()}일 (${"일월화수목금토"[d.getDay()]}) 오늘의 경기`}</h2>
    <span class="auto"><i></i>1분마다 자동 업데이트</span></div>
    <div class="bar hbar dnav">
      <div class="chips">${[["all", "3일 전체"], ["-1", "어제"], ["0", "오늘"], ["1", "내일"]].map(([k, l]) => `<button class="chip ${dy === k ? "on" : ""}" data-hday="${k}">${l}${far ? "" : `<span class="n">${dcnt[k] || 0}</span>`}</button>`).join("")}</div></div>
    <div class="bar hbar"><div class="chips">${SPORTS.map(([k, l]) => `<button class="chip ${sp === k ? "on" : ""}" data-hsp="${k}">${l}</button>`).join("")}</div>
      <span class="sep"></span>
      <div class="chips">${[["all", "전체"], ["in", "● 진행 중"], ["pre", "예정"], ["post", "종료"]].map(([k, l]) => `<button class="chip ${st === k ? "on" : ""}" data-hst="${k}">${l}<span class="n">${cnt[k] || 0}</span></button>`).join("")}</div></div>`;
  if (FAVS.length) html += `<div class="strip-h"><h3>⭐ 내 응원팀</h3><span class="muted">팀 분석에서 ☆ 응원팀 등록</span></div><div class="favgrid">${FAVS.filter(f => sp === "all" || (LEAGUES[f.lg] && LEAGUES[f.lg].sport === sp)).map(favCard).join("")}</div>`;
  html += betStats() + rankCard();
  if (mine.length) html += `<div class="strip-h"><h3><span class="mystar">★</span> ${dy === "all" ? "어제·오늘·내일" : dayName(dy)} 내가 담은 경기</h3><span class="muted">${mine.length}경기</span></div>${grid(mine)}`;
  loadBig();
  const big = (BIG.list || []).filter(x => okSp(x) && (st === "all" || x.m.state === st));
  if (big.length) html += `<div class="strip-h"><h3>🔥 오늘의 빅매치</h3><span class="muted">상위권·강팀 맞대결</span></div><div class="hgrid">${big.map(x => `<div class="bigw"><span class="bigwhy">${esc(x.why)}</span>${miniRow(x, {today:true})}</div>`).join("")}</div>`;
  if (live.length) html += `<div class="strip-h"><h3 class="live">● 지금 진행 중</h3><span class="muted">${live.length}경기 · 누르면 상세·문자중계</span></div>${grid(live)}`;
  if (soon.length) html += `<div class="strip-h"><h3>⏰ 곧 시작 (1시간 안)</h3><span class="muted">${soon.length}경기</span></div>${grid(soon)}`;
  html += `<div class="bar hbar dnav dnav2"><button class="btn dnb" data-hday="${dy === "all" ? -1 : Number(dy) - 1}" aria-label="이전 날">◀</button>
      <label class="dpick">📅 <b>${dy === "all" ? "날짜 고르기" : `${selD.getMonth() + 1}월 ${selD.getDate()}일 (${"일월화수목금토"[selD.getDay()]}) · ${dayName(dy)}`}</b><input type="date" id="hdate" value="${dy === "all" ? "" : `${selD.getFullYear()}-${pad(selD.getMonth() + 1)}-${pad(selD.getDate())}`}" aria-label="날짜 고르기"></label>
      <button class="btn dnb" data-hday="${dy === "all" ? 1 : Number(dy) + 1}" aria-label="다음 날">▶</button>
      ${lgs.length > 1 ? `<div class="chips hlgs"><button class="chip ${selLg.size ? "" : "on"}" data-hlg="all">모든 리그<span class="n">${list0.length}</span></button>${lgs.map(k => `<button class="chip lgf ${selLg.has(k) ? "on" : ""}" data-hlg="${k}" aria-pressed="${selLg.has(k)}" title="${esc(LEAGUES[k].name)}">${lgChip(k)}${esc(LEAGUES[k].short)}<span class="n">${lgCnt.get(k)}</span></button>`).join("")}</div>` : ""}</div>`;  // 날짜 넘기기 + 리그 선택: 날짜 상자 바로 위
  if (!list.length) html += `<div class="card live-empty"><b>${st === "all" ? (dy === "all" ? "어제·오늘·내일" : dayName(dy)) + " 경기가 없습니다" : "해당하는 경기가 없습니다"}</b><span class="muted">위에서 다른 종목이나 상태를 골라 보세요. 리그별 일정은 위 리그 메뉴에서 볼 수 있습니다.</span></div>`;
  else {
    // 날짜 상자: 오늘 → 내일 → 어제(결과). 상자 안은 리그 섞어서 시간순 한 줄씩 (왼쪽 끝 리그 표시)
    let di = 0;
    for (const off of (far ? [dy] : ["0", "1", "-1"]).filter(o => dy === "all" || dy === o)){
      const dd = new Date(d0); dd.setDate(dd.getDate() + Number(off));
      const rows = list.filter(x => String(x.m.state === "in" && !far ? 0 : offOf(x)) === off)
        .sort((a, b) => STO[a.m.state] - STO[b.m.state] || a.m.date.localeCompare(b.m.date) || LG_ORDER.indexOf(a.lg) - LG_ORDER.indexOf(b.lg));
      if (!rows.length) continue;
      html += `<section class="dayp d${off.replace("-", "m")}"><header><b>${dayName(off)}</b><span>${dd.getMonth() + 1}월 ${dd.getDate()}일 (${"일월화수목금토"[dd.getDay()]})</span><em>${rows.length}경기</em></header>
        <div class="lsl">${rows.map(lsRow).join("")}</div></section>`;
      if (di++ === 0) html += adSlot("home");
    }
  }
  html += `<p class="note">시간은 이 기기 시간대 기준입니다. ☆를 누르면 My 경기에 담기고, 경기를 누르면 라인업·기록·배당·문자중계를 볼 수 있습니다.</p>`;
  const y = window.scrollY;
  $("#main").innerHTML = html;
  if (fromTick) window.scrollTo(0, y);
  S.homePoll = setTimeout(async () => { if (S.tab !== "home" || document.hidden){ if (S.tab === "home") S.homePoll = setTimeout(() => renderHome(true), 60000); return; }
    try { await loadIndex(true); } catch {} if (S.tab === "home" && !modal.open) renderHome(true); else if (S.tab === "home") S.homePoll = setTimeout(() => renderHome(true), 60000); }, 60000);
}
document.addEventListener("click", e => {
  const a = e.target.closest("[data-hsp],[data-hst],[data-golg],[data-hday],[data-hlg]");
  if (!a || S.tab !== "home") return;
  if (a.dataset.hsp){ S.homeSport = a.dataset.hsp; lsSet("home.sport", S.homeSport); renderHome(); }
  else if (a.dataset.hst){ S.homeState = a.dataset.hst; renderHome(); }
  else if (a.dataset.hlg){ const k = a.dataset.hlg, set = new Set(S.homeLgs || []);
    if (k === "all") set.clear(); else if (set.has(k)) set.delete(k); else set.add(k);
    S.homeLgs = set; renderHome(); }
  else if (a.dataset.hday){ S.homeDay = a.dataset.hday === "all" ? "all" : String(Math.max(-60, Math.min(60, Number(a.dataset.hday)))); renderHome(); }
  else if (a.dataset.golg){ S.tab = LEAGUES[a.dataset.golg].nostand ? "matches" : "matches"; setLeague(a.dataset.golg); }
});
document.addEventListener("click", e => { const l = e.target.closest(".dpick"); if (l && e.target.id !== "hdate"){ try { l.querySelector("input").showPicker(); e.preventDefault(); } catch {} } });
document.addEventListener("change", e => {  // 홈 달력에서 날짜 고르기
  if (e.target.id !== "hdate" || !e.target.value) return;
  const [y, mo, da] = e.target.value.split("-").map(Number), t = new Date(y, mo - 1, da), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  S.homeDay = String(Math.max(-60, Math.min(60, Math.round((t - d0) / 864e5)))); renderHome();
});
// ---------------------------------------------------------------- 🔍 경기 검색 (예정 · 진행 중)
function openSearch(){
  openModal(`<div class="srch"><h2>🔍 경기 검색</h2>
    <input id="sq" type="search" placeholder="팀·리그 이름 (예: 토트넘, 레이커스, Arsenal, NBA)" autocomplete="off">
    <div class="chips" id="sst"><button class="chip on" data-sst="all">전체</button><button class="chip" data-sst="in">● 진행 중</button><button class="chip" data-sst="pre">예정</button></div>
    <div id="sres"><div class="loading">전체 리그 경기를 불러오는 중…</div></div></div>`);
  S.sst = "all";
  const q = document.getElementById("sq"); setTimeout(() => q.focus(), 50);
  q.addEventListener("input", () => renderSearch());
  loadIndex().then(() => renderSearch());
}
function renderSearch(){
  const box = document.getElementById("sres"), q = document.getElementById("sq");
  if (!box || !q || !IDX.list.length) return;
  const words = q.value.trim().split(/\s+/).map(normS).filter(Boolean);
  const until = Date.now() + 14 * 864e5;
  let res = IDX.list.filter(({lg, m}) => (m.state === "in" || (m.state === "pre" && new Date(m.date) < until)) && (S.sst === "all" || m.state === S.sst));
  if (words.length) res = res.filter(({lg, m}) => {
    const hay = normS([ko(m.home.name), m.home.name, m.home.abbr, ko(m.away.name), m.away.name, m.away.abbr, LEAGUES[lg].name, LEAGUES[lg].short, LEAGUES[lg].mark].join("|"));
    return words.every(w => hay.includes(w));
  });
  res.sort((a, b) => (b.m.state === "in") - (a.m.state === "in") || a.m.date.localeCompare(b.m.date));
  const n = res.length;
  box.innerHTML = n ? `<div class="muted sres-n">${n}경기${n > 80 ? " · 앞의 80경기만 표시 (검색어를 더 넣어 보세요)" : ""} · ☆ 누르면 My 경기에 담김</div><div class="mlist">${res.slice(0, 80).map(x => miniRow(x)).join("")}</div>`
    : `<div class="card empty">${words.length ? "찾는 경기가 없습니다. 다른 이름(영어·줄임말)으로도 검색해 보세요." : "예정·진행 중인 경기가 없습니다."}</div>`;
}
document.addEventListener("click", e => {
  const c = e.target.closest("[data-sst]");
  if (!c) return;
  S.sst = c.dataset.sst;
  document.querySelectorAll("[data-sst]").forEach(b => b.classList.toggle("on", b === c));
  renderSearch();
});

// ---------------------------------------------------------------- 📷 베팅내역 캡처 → My 경기 자동 담기
// 이미지는 서버로 보내지 않고 이 브라우저 안에서 글자를 읽음 (Tesseract.js OCR)
const OCR = {worker:null, loading:null};
// 국내 배팅 사이트에서 흔히 쓰는 줄임 이름
const ALIAS = {"Manchester City":["맨시티","맨체스터C","맨체스C"],"Manchester United":["맨유","맨체스터U","맨체스U"],"Tottenham Hotspur":["토트넘"],"Paris Saint-Germain":["PSG","파리SG","파리생제"],
  "Real Madrid":["레알","레알마드"],"Atlético Madrid":["AT마드리드","아틀레티코","AT마드리"],"Atletico Madrid":["AT마드리드","아틀레티코"],"Barcelona":["바르사","바르셀로"],"Bayern Munich":["뮌헨","바이에른"],
  "Borussia Dortmund":["도르트문트","도르트문"],"Bayer Leverkusen":["레버쿠젠"],"Internazionale":["인테르","인터밀란"],"AC Milan":["AC밀란"],"Juventus":["유벤투스"],"Wolverhampton Wanderers":["울버햄튼","울버햄"],
  "Brighton & Hove Albion":["브라이턴"],"Newcastle United":["뉴캐슬"],"West Ham United":["웨스트햄"],"Aston Villa":["A빌라","애스턴빌라"],"Nottingham Forest":["노팅엄"],"Crystal Palace":["C팰리스","크리스탈팰리스"]};
function teamKeys(lg, t){
  const k = ko(t.name), en = t.name || "", strong = new Set([normS(k), normS(en), ...(ALIAS[en] || []).map(normS)]), weak = new Set();
  const kw = k.split(/\s+/), ew = en.split(/\s+/);
  if (sportOf(lg) !== "soccer"){  // 농구·야구: 별명이나 도시 이름만 써도 인식 (레이커스, Lakers, 필라델피아)
    if (kw.length > 1 && kw[kw.length - 1].length >= 2) weak.add(normS(kw[kw.length - 1]));
    if (ew.length > 1 && ew[ew.length - 1].length >= 4) weak.add(normS(ew[ew.length - 1]));
    if (kw.length > 1 && /[가-힣]/.test(kw[0]) && kw[0].length >= 2) weak.add(normS(kw[0]));
    if (ew.length > 1 && ew[0].length >= 5) weak.add(normS(ew[0]));
  } else {
    const kn = normS(k);
    if (kn.length >= 4) weak.add(kn.slice(0, 4));          // 5글자 줄임 (울버햄튼 → 울버햄)
    if (kn.length >= 3 && ew.length > 1) weak.add(kn.slice(0, 3) + ew[ew.length - 1][0].toLowerCase());  // 맨체스C · 레스터C
    if (kw.length > 1 && kw[0].length >= 3 && !/^(FC|AC|SC|CF|SV|1\.)$/i.test(kw[0])) weak.add(normS(kw[0]));
    if (ew[0] && ew[0].length >= 5) weak.add(normS(ew[0]));
  }
  for (const s of strong) weak.delete(s);
  return {strong:[...strong].filter(s => s.length >= 2), weak:[...weak].filter(s => s.length >= 3)};
}
// 캡처에서 경기를 찾은 줄 근처(그 줄 + 아래 2줄)의 언오버·핸디 기준점 읽기
//   언더오버 2.5 / U/O 2.5 / 언더 2.5 / 2.5 오버 · 핸디 -1.5 / H -1.0 / 팀이름(-1.5)
function slipLines(text, normLine, x){
  const raw = text.split(/\n+/).filter(l => normS(l).length > 1);
  const i = raw.findIndex(l => normS(l) === normLine); if (i < 0) return {};
  const t = raw.slice(i, i + 3).join(" ").replace(/,(\d)/g, ".$1");
  const out = {}, num = "(\\d{1,3}\\.\\d{1,2}|\\d{1,3})";
  let m = t.match(new RegExp(`(?:언더\\s*오버|언오버|언\\s*/\\s*오|오버\\s*/\\s*언더|U\\s*/\\s*O|O\\s*/\\s*U)\\s*[:(\\[]?\\s*${num}`, "i"))
       || t.match(new RegExp(`(언더|오버|under|over)\\s*[:(\\[]?\\s*${num}`, "i")) || t.match(new RegExp(`${num}\\s*(언더|오버)`));
  if (m){ const v = parseFloat(m[m.length === 3 && /언더|오버/.test(m[2] || "") ? 1 : m.length - 1] ?? m[1]); const n = parseFloat((m[0].match(/\d{1,3}(?:\.\d{1,2})?/) || [])[0]);
    if (isFinite(n) && n > 0 && n < 400) out.ouLine = n; }
  const sel = t.replace(/언더\s*오버|언오버|오버\s*\/\s*언더|언\s*\/\s*오/g, "");
  if (/언더|under/i.test(sel) && !/오버|over/i.test(sel)) out.ou = "under"; else if (/오버|over/i.test(sel) && !/언더|under/i.test(sel)) out.ou = "over";
  const h = t.match(/(?:핸디캡|핸디|핸|\bH)\s*[:(\[]?\s*([+\-−]\s*\d{1,2}(?:\.\d{1,2})?)/i) || t.match(/\(\s*([+\-−]\d{1,2}(?:\.\d{1,2})?)\s*\)/);
  if (h){ let v = parseFloat(h[1].replace(/\s/g, "").replace("−", "-"));
    // 괄호 숫자가 원정팀 이름 바로 뒤에 붙어 있으면 원정 기준 → 홈 기준으로 바꿈
    const ai = t.search(new RegExp(ko(x.m.away.name).slice(0, 2))), hi2 = t.indexOf(h[0]);
    if (h[0].startsWith("(") && ai >= 0 && hi2 > ai && hi2 - ai < 14) v = -v;
    if (isFinite(v) && Math.abs(v) < 60) out.hcLine = v; }
  // 고른 픽: 핸승·핸무·핸패 / 승·무·패(무승부·원정승) / 오버·언더(위에서 읽음)
  const t2 = t.replace(/승\s*무\s*패|승\s*[\/·]\s*패|언더\s*오버|언오버|오버\s*\/\s*언더/g, " ");
  const PK = {승:"home", 무:"draw", 패:"away", 무승부:"draw"};
  // 선택지가 하나만 보일 때만 픽으로 봄 (승 2.05 무 3.40 패 3.30 처럼 다 적혀 있으면 배당만 읽음)
  const one = arr => { const u = [...new Set(arr)]; return u.length === 1 ? u[0] : null; };
  const hp = one([...t2.matchAll(/핸\s*(승|무|패)/g)].map(q => PK[q[1]]));
  if (hp) out.hc = hp;
  else { const rp = one([...t2.matchAll(/(?:^|[\s\[(:|·\/])(?:홈\s*)?(무승부|승|무|패)(?=$|[\s\])|·@x×\/\d])/g)].map(q => PK[q[1]]));
    if (rp){ if (h || /핸디/.test(t)) out.hc = rp; else out.res = rp; }
    else if (/원정\s*승/.test(t2)) out.res = "away"; }
  // 배당: 소수 둘째 자리 숫자(1.01~99.99) · 기준점 숫자는 뺌
  const odds = [...t.matchAll(/(?<![\d.+\-−])(\d{1,2}\.\d{2})(?!\d)/g)].map(q => parseFloat(q[1])).filter(n => n > 1 && n < 100 && n !== out.ouLine && n !== Math.abs(out.hcLine ?? -999));
  const kind = out.hc ? "hc" : out.ou ? "ou" : out.res ? "res" : out.hcLine != null ? "hc" : out.ouLine != null ? "ou" : "res";
  const pick = out[kind], soccer = sportOf(x.lg) === "soccer";
  let g = null;
  if (odds.length === 3 && kind !== "ou") g = {home:odds[0], draw:odds[1], away:odds[2]};
  else if (odds.length === 2) g = kind === "ou" ? {over:odds[0], under:odds[1]} : !soccer && kind === "res" ? {home:odds[0], away:odds[1]} : pick ? {[pick]:odds[0]} : null;
  else if (odds.length >= 1 && pick) g = {[pick]:odds[0]};
  if (g) out.odds = {[kind]:g};
  return out;
}
// 캡처에서 읽은 기준·픽·배당을 담은 경기에 미리 적용
function applySlip(p, x){
  if (x.ouLine == null && x.hcLine == null && !x.res && !x.ou && !x.hc && !x.odds) return;
  p.bet = p.bet || {}; const o = MY.odds[p.lg + "|" + p.id] || {}, n = v => v != null && isFinite(+v) ? +v : null;
  if (x.ouLine != null) p.bet.ouLine = x.ouLine; if (x.hcLine != null) p.bet.hcLine = x.hcLine;
  for (const [f, g] of Object.entries(x.odds || {})) for (const [v, val] of Object.entries(g)) setMyOdds(p, f, v, val);
  if (x.res) p.bet.res = x.res;
  if (x.ou){ p.bet.ou = x.ou; p.bet.line = p.bet.ouLine ?? n(o.overUnder); }
  if (x.hc){ p.bet.hc = x.hc; p.bet.hcl = p.bet.hcLine ?? n(o.spread); }
  savePicks();
  if (x.res || x.ou || x.hc){ betLogSync(p); if (x.res) try { predPush(p, true); } catch {} }
}
const slipDesc = x => { const P = {home:"승", draw:"무", away:"패"}, HP = {home:"핸승", draw:"핸무", away:"핸패"}, OU = {over:"오버", under:"언더"};
  const od = (f, v) => x.odds?.[f]?.[v] != null ? ` @${x.odds[f][v].toFixed(2)}` : "";
  return [x.res ? `승무패 ${P[x.res]}${od("res", x.res)}` : "", x.ouLine != null || x.ou ? `언오버 ${x.ouLine ?? ""}${x.ou ? ` ${OU[x.ou]}${od("ou", x.ou)}` : ""}` : "",
    x.hcLine != null || x.hc ? `핸디 홈 ${x.hcLine != null ? sgn(x.hcLine) : ""}${x.hc ? ` ${HP[x.hc]}${od("hc", x.hc)}` : ""}` : "",
    x.odds && !Object.entries(x.odds).some(([f]) => x[f]) ? "배당 " + Object.values(x.odds).flatMap(g => Object.values(g)).map(v => v.toFixed(2)).join(" / ") : ""].filter(Boolean).join(" · ").replace(/\s+/g, " "); };
function slipMatch(text){
  const from = Date.now() - 2 * 864e5, until = Date.now() + 10 * 864e5;
  // 한 줄(+다음 줄) 안에 두 팀이 같이 나와야 한 경기로 봄 → 다른 줄의 팀끼리 잘못 엮이지 않음
  const lines = text.split(/\n+/).map(normS).filter(x => x.length > 1);
  const wins = lines.map((l, i) => l + (lines[i + 1] || ""));
  const ALL = normS(text);
  // 한 글자만 다른 표기도 인정 (선즈↔선스, 호네츠↔호니츠): 한글 3글자 이상, 앞 글자 또는 뒤 글자가 같아야 함
  const near = (T, k) => { if (k.length < 3 || !/[가-힣]/.test(k)) return false;
    for (let i = 0; i <= T.length - k.length; i++){ let d = 0; for (let j = 0; j < k.length && d < 2; j++) if (T[i + j] !== k[j]) d++; if (d < 2 && (T[i] === k[0] || T[i + k.length - 1] === k[k.length - 1])) return true; }
    return false; };
  const keys = new Map();
  const hit = (T, lg, t) => { const id = lg + t.id; let k = keys.get(id); if (!k){ k = teamKeys(lg, t); keys.set(id, k); }
    return k.strong.some(s => T.includes(s)) ? 2 : k.weak.some(s => T.includes(s)) || [...k.strong, ...k.weak].some(s => near(T, s)) ? 1 : 0; };
  const both = [], one = [];
  for (const x of IDX.list){
    const d = new Date(x.m.date).getTime(); if (d < from || d > until) continue;
    if (!hit(ALL, x.lg, x.m.home) && !hit(ALL, x.lg, x.m.away)) continue;
    let best = 0, at = -1;
    wins.forEach((w, i) => { const h = hit(w, x.lg, x.m.home), a = hit(w, x.lg, x.m.away); if (h && a && h + a > best){ best = h + a; at = i; } });
    if (best) both.push({...x, sc:best, both:true, ...slipLines(text, lines[at], x)});
    else { const h = hit(ALL, x.lg, x.m.home), a = hit(ALL, x.lg, x.m.away); if (Math.max(h, a) === 2) one.push({...x, sc:1, both:false}); }
  }
  // 같은 두 팀 경기가 여러 개면(홈·원정 2연전 등) 지금과 가장 가까운 경기만 (진행 중 우선)
  const dist = x => x.m.state === "in" ? -1 : Math.abs(new Date(x.m.date) - Date.now());
  const pairKey = x => x.lg + [x.m.home.id, x.m.away.id].sort().join("-");
  const pick = list => { const m = new Map(); for (const x of list.sort((a, b) => b.sc - a.sc || dist(a) - dist(b))) if (!m.has(pairKey(x))) m.set(pairKey(x), x); return [...m.values()]; };
  // 점수 높은(더 확실한) 경기부터 담고, 이미 쓴 팀이 들어간 경기는 버림 → 한 줄의 팀이 두 경기에 쓰이지 않음
  const used = new Set(), strong = [];
  for (const x of pick(both).sort((a, b) => b.sc - a.sc || dist(a) - dist(b))){
    const ks = [x.lg + x.m.home.id, x.lg + x.m.away.id];
    if (ks.some(k => used.has(k))) continue;
    ks.forEach(k => used.add(k)); strong.push(x);
  }
  // 한 팀만 읽힌 경우: 그 팀의 가장 가까운 경기 하나만 후보로
  const byTeam = new Map();
  for (const x of one.sort((a, b) => dist(a) - dist(b))){
    if (used.has(x.lg + x.m.home.id) || used.has(x.lg + x.m.away.id)) continue;
    const ks = [x.lg + x.m.home.id, x.lg + x.m.away.id].filter(k => !byTeam.has(k));
    if (ks.length === 2) { byTeam.set(ks[0], x); byTeam.set(ks[1], x); }
  }
  const weak = [...new Set(byTeam.values())];
  return [...strong.sort((a, b) => dist(a) - dist(b)), ...weak];
}
// 작은 글씨도 잘 읽히게: 3배 확대 + 흑백 + 대비 올리기
async function prepImage(file){
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(3, Math.max(1, 2400 / bmp.width));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.filter = "grayscale(1) contrast(1.4)"; x.drawImage(bmp, 0, 0, c.width, c.height);
    return c;
  } catch { return file; }
}
function loadOcr(){
  if (OCR.loading) return OCR.loading;
  OCR.loading = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    s.onload = res; s.onerror = () => rej(new Error("글자 인식 도구를 불러오지 못했습니다."));
    document.head.appendChild(s);
  }).then(() => Tesseract.createWorker(["kor", "eng"])).then(w => (OCR.worker = w));
  OCR.loading.catch(() => { OCR.loading = null; });
  return OCR.loading;
}
async function importSlips(files){
  files = [...files].filter(f => f && /^image\//.test(f.type));
  if (!files.length) return;
  const st = msg => { const el = document.getElementById("ocrst"); if (el) el.innerHTML = msg; };
  openModal(`<div class="srch"><h2>📷 베팅내역에서 경기 찾기</h2>${PRIVACY_NOTE}<div id="ocrst" class="loading">글자 인식 준비 중… (처음 한 번은 한국어 인식 자료를 받느라 10~30초 걸릴 수 있어요)</div><div id="ocrres"></div></div>`);
  try {
    const [w] = await Promise.all([loadOcr(), loadIndex()]);
    // 캡처마다 따로 읽고 따로 찾음 → 담을 때 캡처마다 새 묶음
    const per = [];
    for (let i = 0; i < files.length; i++){
      st(`캡처 ${files.length > 1 ? `${i + 1}/${files.length} ` : ""}글자 읽는 중…`);
      const text = (await w.recognize(await prepImage(files[i]))).data.text, found = slipMatch(text);
      per.push({i, text, url:URL.createObjectURL(files[i]), strong:found.filter(x => x.both), weak:found.filter(x => !x.both).slice(0, 6)});
    }
    S.ocrFound = []; S.ocrUrls = per.map(x => x.url);
    const row = (x, on) => { const idx = S.ocrFound.push(x) - 1, had = isPicked(x.lg, x.m.id);
      const ln = slipDesc(x);
      return `<label class="ocr-it"><input type="checkbox" data-oi="${idx}" data-of="${x.fi}" ${on ? "checked" : ""}>${miniRow(x, {noPick:true})}${ln ? `<small class="ocrln">📏 캡처에서 읽음: ${esc(ln)} · 담으면 자동 적용 (나중에 ✎로 수정)</small>` : ""}${had ? '<small class="muted">다른 묶음에도 있음</small>' : ""}</label>`; };
    const total = per.reduce((a, x) => a + x.strong.length, 0), multi = per.length > 1;
    st(total ? `<b>${total}경기</b>를 찾았습니다.${multi ? ` 캡처 ${per.length}장 → 캡처마다 새 묶음으로 담깁니다.` : ""} 확인하고 담기를 누르세요.` : "두 팀이 모두 맞는 경기를 찾지 못했습니다. 아래 후보에서 골라 주세요.");
    const nextG = freeGrps(per.length);
    document.getElementById("ocrres").innerHTML = per.map((f, n) => {
      const sx = f.strong.map(x => ({...x, fi:f.i})), wx = f.weak.map(x => ({...x, fi:f.i}));
      return `<section class="ocrf"><div class="ocrfh"><img src="${f.url}" alt="캡처 ${n + 1}"><div><b>캡처 ${n + 1}</b><span class="muted"> → <b class="ocrg" data-ofg="${f.i}">${nextG[n]}묶음(새)</b> · ${f.strong.length}경기 찾음</span></div></div>
        ${sx.length ? sx.map(x => row(x, true)).join("") : '<div class="muted" style="font-size:12px;margin:4px 0 8px">두 팀이 모두 맞는 경기가 없습니다.</div>'}
        ${wx.length ? `<div class="muted" style="font-size:11.5px;margin:6px 0 4px">후보 (한 팀만 읽힘 · 맞으면 체크)</div>${wx.map(x => row(x, false)).join("")}` : ""}
        <details class="ocr-txt"><summary>읽은 글자 보기</summary><pre>${esc(f.text.trim())}</pre></details></section>`;
    }).join("") + (S.ocrFound.length ? `<label class="nck ocrnew"><input type="checkbox" id="ocrNewGrp" checked> 캡처마다 새 묶음으로 담기 <span class="muted">(끄면 지금 ☆ 담기 묶음인 ${addGrp()}묶음에 모두 담김)</span></label>
      <div class="ocr-act"><button class="btn primary" id="ocrAdd">선택한 경기 My에 담기</button></div>` : '<div class="card empty">경기를 찾지 못했습니다. 팀 이름이 잘 보이게 캡처하거나, 🔍 검색으로 직접 담아 주세요.</div>')
      + `<p class="note">지난 2일 ~ 앞으로 10일 경기 중에서 찾습니다.</p>`;
  } catch (e) { st(`<span class="live">오류: ${esc(e.message || e)}</span>`); }
}
// 붙여넣기 칸(채팅 입력창처럼): Ctrl+V → 썸네일 → Enter/↵로 경기 찾기
const SLIPQ = [];  // 아직 검색 안 한 캡처 (이 페이지 메모리에만, 저장 안 함)
function queueSlips(files){
  files = [...files].filter(f => f && /^image\//.test(f.type));
  if (!files.length) return false;
  for (const f of files) if (SLIPQ.length < 6) SLIPQ.push({f, url:URL.createObjectURL(f)});
  drawSlipQ();
  document.getElementById("pastebox")?.focus();
  return true;
}
function clearSlipQ(){ for (const x of SLIPQ) URL.revokeObjectURL(x.url); SLIPQ.length = 0; drawSlipQ(); }
function drawSlipQ(){
  const th = document.getElementById("slipthumbs"), go = document.getElementById("slipgo");
  if (th) th.innerHTML = SLIPQ.map((x, i) => `<span class="sth"><img src="${x.url}" alt="캡처 ${i + 1}"><button data-slipdel="${i}" title="빼기" aria-label="빼기">✕</button></span>`).join("");
  if (go) go.disabled = !SLIPQ.length;
  document.getElementById("pastewrap")?.classList.toggle("has", SLIPQ.length > 0);
}
function runSlipQ(){
  if (!SLIPQ.length) return;
  const files = SLIPQ.map(x => x.f);
  clearSlipQ();
  importSlips(files);
}
let IMP_EL = null, IMP_FOCUS = false;
const TOUCH = matchMedia("(pointer:coarse)").matches;  // 화면이 자동 새로고침돼도 같은 붙여넣기 칸(썸네일·커서)을 유지
// ---------------------------------------------------------------- 🔍 직접 검색해서 담기 + 담을 묶음 고르기
function drawIsGrp(){
  const b = document.getElementById("isgrp"); if (!b) return;
  const cur = addGrp();
  b.innerHTML = `<span class="isgl">담을 묶음</span>${grpList().map(g => `<button class="chip ${g === cur ? "on" : ""}" data-isg="${g}">${g}묶음</button>`).join("")}<button class="chip isnew" data-isg="new" title="새 묶음 만들기">＋ 새 묶음</button>`;
}
function impSearch(){
  const q = document.getElementById("impq"), box = document.getElementById("isres"); if (!q || !box) return;
  const words = q.value.trim().split(/\s+/).map(normS).filter(Boolean);
  if (!words.length){ box.innerHTML = ""; return; }
  if (!IDX.list.length){ box.innerHTML = '<div class="muted isnote">전체 리그 경기를 불러오는 중…</div>'; loadIndex().then(() => impSearch()); return; }
  const until = Date.now() + 14 * 864e5;
  const res = IDX.list.filter(({lg, m}) => (m.state === "in" || (m.state === "pre" && new Date(m.date) < until)) &&
      words.every(w => normS([ko(m.home.name), m.home.name, m.home.abbr, ko(m.away.name), m.away.name, m.away.abbr, LEAGUES[lg].name, LEAGUES[lg].short].join("|")).includes(w)))
    .sort((a, b) => (b.m.state === "in") - (a.m.state === "in") || a.m.date.localeCompare(b.m.date)).slice(0, 8);
  const SPI = {soccer:"⚽", basketball:"🏀", baseball:"⚾"};
  box.innerHTML = res.length ? `<ul class="isl">${res.map(({lg, m}) => { const p = PICKS.find(x => x.lg === lg && x.id === m.id && x.grp === addGrp());
      return `<li><span class="isw">${m.state === "in" ? '<b class="live">● 진행 중</b>' : `${md(m.date)} ${timeOnly(m.date)}`}</span><span class="ist">${SPI[sportOf(lg)] || ""} <small>${esc(LEAGUES[lg].short)}</small> ${esc(ko(m.home.name))} <i>vs</i> ${esc(ko(m.away.name))}</span>
        ${p ? `<span class="isdone">✓ ${p.grp}묶음</span>` : `<button class="btn primary isadd" data-isadd="${lg}|${esc(m.id)}">＋ ${addGrp()}묶음에 담기</button>`}</li>`; }).join("")}</ul>`
    : '<div class="muted isnote">찾는 경기가 없습니다 (예정 2주 안·진행 중 경기만). 다른 이름·영어로도 해 보세요.</div>';
}
document.addEventListener("click", e => {
  const g = e.target.closest("[data-isg]");
  if (g){
    // ＋ 새 묶음: 지금 보이는 묶음 다음 번호 (빈 My에서도 1묶음 다음 = 2묶음)
    const v = g.dataset.isg === "new" ? (() => { const used = new Set(grpList()); let n = 1; while (used.has(n)) n++; MYGRPS.push(n); saveGrps(); return n; })() : Number(g.dataset.isg);
    lsSet("my.addGrp", String(v)); try { syncDirty(); } catch {}
    if (g.dataset.isg === "new") { toast(`${v}묶음을 만들었습니다 · 이제 담는 경기는 ${v}묶음으로`); if (S.tab === "my") render(); }
    drawIsGrp(); impSearch(); return;
  }
  const a = e.target.closest("[data-isadd]");
  if (a){
    const [lg, id] = a.dataset.isadd.split("|"), x = IDX.list.find(z => z.lg === lg && z.m.id === id); if (!x) return;
    const grp = addGrp();
    if (addPickFrom(lg, x.m, grp)) toast(`${ko(x.m.home.name)} vs ${ko(x.m.away.name)} → ${grp}묶음에 담았습니다`);
    if (S.tab === "my") render(); impSearch();
  }
});
function mountImp(){
  const slot = document.getElementById("myimpSlot"); if (!slot) return;
  let el = IMP_EL;
  if (!el){
    el = IMP_EL = document.createElement("div");
    el.id = "myimp"; el.className = "myimp";
    el.innerHTML = `<div class="impsearch">
        <div class="isgrp" id="isgrp"></div>
        <input id="impq" type="search" autocomplete="off" placeholder="🔍 팀 이름을 입력해서 경기 찾기 (예: 토트넘, 레이커스, Arsenal)">
        <div id="isres"></div></div>
      <div class="pastewrap" id="pastewrap">
        <div class="slipthumbs" id="slipthumbs"></div>
        <div class="pasterow">
          <div class="pastebox" id="pastebox" contenteditable="true" role="textbox" aria-label="베팅내역 캡처 붙여넣기" data-ph="${TOUCH ? "🖼️ 눌러서 갤러리에서 캡처 고르기 · 길게 누르면 붙여넣기" : "📋 베팅내역 캡처를 여기에 붙여넣기 (Ctrl+V) · 여러 장 가능 · Enter로 찾기"}"></div>
          <button class="slipfile ${TOUCH ? "gal" : ""}" data-myimg title="갤러리·파일에서 고르기" aria-label="갤러리에서 고르기">${TOUCH ? "🖼️ 갤러리" : "📎"}</button>
          <button class="slipgo" id="slipgo" title="경기 찾기 (Enter)" aria-label="경기 찾기" disabled>↵</button>
        </div></div>${PRIVACY_NOTE}`;
    const box = el.querySelector("#pastebox");
    box.addEventListener("paste", e => {
      e.preventDefault(); e.stopPropagation();
      const fs = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith("image/")).map(i => i.getAsFile());
      if (!queueSlips(fs)) toast("이미지를 복사한 뒤 붙여넣어 주세요 (캡처: Win+Shift+S)");
    });
    box.addEventListener("beforeinput", e => { if (e.inputType !== "insertFromPaste") e.preventDefault(); });  // 글자 입력은 막음
    box.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); runSlipQ(); } });
    box.addEventListener("input", () => { box.textContent = ""; });
    box.addEventListener("focus", () => { IMP_FOCUS = true; });
    box.addEventListener("blur", () => setTimeout(() => { if (box.isConnected) IMP_FOCUS = false; }, 0));
    const wrap = el.querySelector("#pastewrap");
    wrap.addEventListener("dragover", e => { e.preventDefault(); wrap.classList.add("drag"); });
    wrap.addEventListener("dragleave", () => wrap.classList.remove("drag"));
    wrap.addEventListener("drop", e => { e.preventDefault(); e.stopPropagation(); wrap.classList.remove("drag"); queueSlips(e.dataTransfer?.files || []); });
    // 휴대폰: 칸을 짧게 누르면 바로 갤러리(사진 선택) 열기, 길게 누르면 붙여넣기 메뉴
    wrap.addEventListener("click", e => { if (e.target.closest("button")) return; if (TOUCH && !SLIPQ.length) document.getElementById("myimgIn").click(); else box.focus(); });
  }
  el.dataset.moving = 1; slot.replaceWith(el); setTimeout(() => delete el.dataset.moving, 0);
  const iq = el.querySelector("#impq");
  if (!el.dataset.isOn){ el.dataset.isOn = 1; iq.addEventListener("input", () => impSearch());
    iq.addEventListener("focus", () => { el.dataset.isf = 1; }); iq.addEventListener("blur", () => setTimeout(() => { if (iq.isConnected && document.activeElement !== iq && !el.dataset.moving) delete el.dataset.isf; }, 0)); }
  drawIsGrp(); if (iq.value) impSearch();
  if (el.dataset.isf && !modal.open){ const n = iq.value.length; iq.focus({preventScroll:true}); try { iq.setSelectionRange(n, n); } catch {} }  // 화면이 새로 그려져도 입력 이어서
  drawSlipQ();
  if (IMP_FOCUS && !modal.open) el.querySelector("#pastebox").focus({preventScroll:true});
}
document.addEventListener("click", e => {
  if (e.target.closest("[data-myimg]")){ document.getElementById("myimgIn").click(); return; }
  const d = e.target.closest("[data-slipdel]");
  if (d){ const i = Number(d.dataset.slipdel); URL.revokeObjectURL(SLIPQ[i].url); SLIPQ.splice(i, 1); drawSlipQ(); return; }
  if (e.target.closest("#slipgo")){ runSlipQ(); return; }
  if (e.target.id === "ocrAdd"){
    const byFile = new Map();
    document.querySelectorAll("[data-oi]:checked:not(:disabled)").forEach(c => { const x = S.ocrFound[Number(c.dataset.oi)]; if (!x) return; if (!byFile.has(x.fi)) byFile.set(x.fi, []); byFile.get(x.fi).push(x); });
    const sep = document.getElementById("ocrNewGrp")?.checked !== false;
    let n = 0; const made = [];
    for (const [, list] of [...byFile].sort((a, b) => a[0] - b[0])){
      const g = sep ? newGrp() : addGrp(); let k = 0;
      for (const x of list) if (addPickFrom(x.lg, x.m, g)){ n++; k++;
        const p = PICKS.find(q => q.lg === x.lg && q.id === x.m.id && q.grp === g);
        if (p) applySlip(p, x); }
      if (sep){ if (k) made.push(g); else { MYGRPS = MYGRPS.filter(y => y !== g); saveGrps(); } }
    }
    (S.ocrUrls || []).forEach(u => URL.revokeObjectURL(u)); S.ocrUrls = [];
    modal.close();
    S.tab = "my"; S.myGrp = made.length === 1 ? made[0] : "all"; render();
    toast(n ? `${n}경기를 담았습니다${made.length ? ` · ${made.map(g => g + "묶음").join(", ")}` : ""}` : "새로 담은 경기가 없습니다");
  }
});
document.addEventListener("change", e => { if (e.target.id === "myimgIn"){ queueSlips(e.target.files); e.target.value = ""; } });
// My 탭 어디서든 Ctrl+V 하면 붙여넣기 칸에 담김
document.addEventListener("paste", e => {
  if (S.tab !== "my" || modal.open) return;
  const fs = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith("image/")).map(i => i.getAsFile());
  if (fs.length){ e.preventDefault(); queueSlips(fs); }
});
document.addEventListener("dragover", e => { if (S.tab === "my") e.preventDefault(); });
document.addEventListener("drop", e => { if (S.tab === "my" && e.dataTransfer?.files?.length){ e.preventDefault(); queueSlips(e.dataTransfer.files); } });
function toast(msg){
  let t = document.getElementById("toast");
  if (!t){ t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2600);
}
const PRIVACY_NOTE = `<div class="privnote">🔒 캡처 이미지는 <b>경기 검색에만</b> 쓰이고, 서버나 별도 저장소에 <b>저장·전송되지 않습니다.</b> 글자 인식은 이 기기 브라우저 안에서만 이뤄지고, 끝나면 이미지는 바로 버려집니다.</div>`;
