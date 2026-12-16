// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// league.js — 리그 화면: 순위표 · 일정 · 토너먼트 대진표 · 예상 대진 · 떠 있는 버튼

// ================================================================ 렌더링
const LG_TABS = ["matches", "standings", "teams", "live"];
function renderHeader(){
  const Lg = L(), d = D();
  $("#mark").textContent = Lg.mark; $("#mark").style.background = Lg.color;
  document.documentElement.style.setProperty("--lgc", Lg.color);  // 리그 색: 헤더 배경·라운드 표시
  $("#lgname").textContent = Lg.name;
  // 시즌 선택 메뉴 (현재 + 지난 시즌들)
  const cur = (ST[S.lg] || {}).curYear;
  if (Lg.disabled) $("#season").textContent = "준비 중";
  else if (!cur) $("#season").textContent = d.season || "불러오는 중…";
  else {
    const step = S.lg === "unl" ? 2 : 1, yrs = [];
    for (let y = cur, i = 0; i < 12; y -= step, i++) if (y === cur || !NO_SEASON[S.lg]?.(y)) yrs.push(y);  // ESPN에 기록 없는 시즌은 메뉴에서 뺌
    const sel = S.season || cur;
    $("#season").innerHTML = `<select id="seasonSel" class="seasonsel" aria-label="시즌 선택">${yrs.map(y => `<option value="${y}" ${y === Number(sel) ? "selected" : ""}>${esc(seasonLabel(S.lg, y))}${y === cur ? " (현재)" : ""}</option>`).join("")}</select>${S.season ? '<button class="linkbtn" data-season="">현재 시즌으로</button>' : ""}`;
  }
  document.title = Lg.name + " · SPORTS LIVE!";
  $("#lgwm").style.backgroundImage = Lg.logo ? `url("${Lg.logo}")` : "none";
  $("#lgwmd").style.backgroundImage = (Lg.logoDark || Lg.logo) ? `url("${Lg.logoDark || Lg.logo}")` : "none";
  // 리그 메뉴: [종목 선택] + 그 종목의 리그 칩 한 줄
  const grp = SPORT_GROUPS.find(g => g.keys.includes(S.lg)) || SPORT_GROUPS[0];
  const lastOf = g => { let k = null; try { k = localStorage.getItem("last." + g.keys[0]); } catch {} return g.keys.includes(k) ? k : g.keys.find(x => !LEAGUES[x].disabled) || g.keys[0]; };
  $("#lgbar").innerHTML = `<div class="sportseg" role="tablist">${SPORT_GROUPS.map(g => `<button class="${g === grp ? "on" : ""}" data-lg="${g === grp ? S.lg : lastOf(g)}" data-sgk="${g.keys.join(",")}">${g.label}</button>`).join("")}</div>
    <div class="lgchips">${grp.keys.map(k => { const x = LEAGUES[k]; return `<button class="lgc ${k === S.lg ? "on" : ""} ${x.disabled ? "off" : ""}" data-lg="${k}" style="--c:${x.color}">
      <span class="mk" style="background:${x.color}">${x.mark}</span>${esc(x.short)}${x.disabled ? "<small>준비 중</small>" : ""}</button>`; }).join("")}</div>`;
  try { localStorage.setItem("last." + grp.keys[0], S.lg); } catch {}
  lgLiveDots();
  { const box = document.querySelector("#lgbar .lgchips"), on = box && box.querySelector(".lgc.on"); if (box && on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2; }
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === S.tab));
  // 리그 화면(순위표·일정·팀 분석·LIVE)에서만 리그 머리글·리그 버튼·리그 메뉴를 보임
  const inLg = LG_TABS.includes(S.tab), g = inLg ? "league" : S.tab;
  document.querySelectorAll("#gnav button").forEach(b => b.classList.toggle("on", b.dataset.gnav === g));
  $("#lghead").hidden = !inLg; $("#lgbar").hidden = !inLg;
  $("#tabs").hidden = !inLg || !!Lg.disabled;
  if (!inLg){ $("#lgwm").style.backgroundImage = "none"; $("#lgwmd").style.backgroundImage = "none"; document.title = {home:"홈", my:"My 경기", talk:"커뮤니티"}[S.tab] ? `${({home:"홈", my:"My 경기", talk:"커뮤니티"})[S.tab]} · SPORTS LIVE!` : "SPORTS LIVE!"; }
  else S.lastLgTab = S.tab;
  const stb = document.querySelector('#tabs [data-tab="standings"]'); if (stb){ stb.hidden = !!Lg.nostand && !Lg.cup; stb.textContent = Lg.cup ? "🏆 대진표" : "순위표"; }
  updateLiveBadge();
  updateMyBadge();
  syncSbar();
}
// 새로고침(F5)해도 보던 화면 그대로: 주소 끝에 #리그/탭[/m경기번호-날짜 | /t팀번호] 기억
const TABS_ALL = ["home", "my", "talk", ...LG_TABS];
function saveHash(){
  if (/^#sync=/.test(location.hash)) return;
  const h = `#${S.lg}/${S.tab}` + (S.hm ? (S.hm.m ? `/m${S.hm.m}-${S.hm.d}` : `/t${S.hm.t}`) : "");
  if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
}
function parseHash(){
  const [lg, tab, md] = location.hash.slice(1).split("/");
  if (!LEAGUES[lg]) return null;
  const x = {lg, tab:TABS_ALL.includes(tab) ? tab : "matches"};
  let g;
  if (md && (g = md.match(/^m([\w.]+)-(\d{8})$/))) x.m = {m:g[1], d:g[2]};
  else if (md && (g = md.match(/^t(\w+)$/))) x.t = g[1];
  return x;
}
function render(){
  queueMicrotask(saveHash);
  if (L().nostand && !L().cup && S.tab === "standings") S.tab = "matches";  // 순위표가 없는 대회(친선경기)
  renderHeader();
  updateFab();
  if (S.tab !== "my"){ clearTimeout(S.myPoll); S.mySel = null; }
  if (S.tab !== "home") clearTimeout(S.homePoll);
  if (S.tab === "home") return renderHome();  // 홈: 모든 리그 오늘 경기
  if (S.tab === "my") return renderMy();  // My 경기는 리그와 상관없이 표시
  if (S.tab === "talk") return renderTalk();  // 커뮤니티도 리그와 상관없음
  if (L().disabled) return renderSoon();
  if (!D().loaded) { $("#main").innerHTML = '<div class="loading">데이터를 불러오는 중…</div>'; return; }
  if (S.tab !== "live") clearTimeout(S.livePoll);
  if (S.tab === "standings") renderStandings();
  else if (S.tab === "matches") renderMatches();
  else if (S.tab === "live") renderLive();
  else renderTeams();
}
function renderSoon(){
  $("#main").innerHTML = `<div class="card soon"><h2>${esc(L().short)}${/[136780LMNR]$/.test(L().short) || (/[가-힣]$/.test(L().short) && (L().short.charCodeAt(L().short.length - 1) - 0xac00) % 28) ? "은" : "는"} 준비 중입니다</h2>
    <div class="muted">ESPN 등 지금 쓰는 무료 공개 데이터에는 ${esc(L().short)} 기록이 없습니다.<br>쓸 수 있는 데이터 출처가 정해지면 순위표·일정·라인업을 같은 방식으로 추가할 예정입니다.</div></div>`;
}
function chipsBar(){
  if (!isNL(S.lg)) return "";
  const o = [["ALL","전체"],["A","리그 A"],["B","리그 B"],["C","리그 C"],["D","리그 D"]].filter(([k]) => k === "ALL" || D().groups.some(g => g.letter === k));
  return `<div class="chips">${o.map(([k, l]) => `<button class="chip ${S.chip === k ? "on" : ""}" data-chip="${k}">${l}</button>`).join("")}</div>`;
}
const infoOf = id => D().info[id];
const chipOk = m => !isNL(S.lg) || S.chip === "ALL" || (infoOf(m.home.id) || infoOf(m.away.id) || {}).letter === S.chip;
const groupOf = m => isNL(S.lg) ? ((infoOf(m.home.id) || infoOf(m.away.id) || {}).group || "") : "";

function matchCard(m, compact){
  const won = side => m.state === "post" && m[side].winner ? "won" : "";
  const rd = roundOf(m), rdTag = rd ? `<em class="rd">${esc(rd)}</em>` : "";
  let mid;
  if (m.state === "pre") mid = `${rdTag}<span class="vs">${timeOnly(m.date)}</span><small>예정</small>`;
  else if (m.state === "in") mid = `${rdTag}<span class="sc">${m.home.score ?? 0} : ${m.away.score ?? 0}</span><small class="live">● ${esc(liveText(m))}</small>`;
  else if (!m.completed) mid = `${rdTag}<span class="vs">-</span><small>${esc(stKo(m.detail))}</small>`;
  else {
    const tot = L().sport === "soccer" ? "" : ` · 합 ${(Number(m.home.score) || 0) + (Number(m.away.score) || 0)}`;
    mid = `${rdTag}<span class="sc">${m.home.score} : ${m.away.score}</span><small>${/PEN/.test(m.status || "") ? "승부차기" : /OT|SO/.test(m.detail || "") ? esc(stKo(m.detail)) : "종료"}${tot}</small>`;
  }
  const g = !compact && isNL(S.lg);
  const wb = side => won(side) ? `<em class="wbadge">승</em>` : "";
  const od = compact ? "" : `<span class="omw" data-odds="${S.lg}|${m.id}">${oddsCell(S.lg, m)}</span>`;
  return `<button class="match ${g ? "" : "nogrp"}${compact ? "" : " hasod"}${m.venue ? " hasvn" : ""}" data-match="${m.id}">${pickBtn(S.lg, m.id)}
    ${g ? `<span class="grp">${esc(groupOf(m))}</span>` : ""}
    <span class="side home ${won("home")}">${wb("home")}${m.neutral ? "" : '<em class="hb">홈</em>'}<span class="tn${ykc(S.lg, m, "h")}" data-s="h"><span class="tnx">${esc(ko(m.home.name))}</span></span>${logo(m.home.logo)}</span>
    <span class="mid">${mid}</span>
    <span class="side away ${won("away")}">${logo(m.away.logo)}<span class="tn${ykc(S.lg, m, "a")}" data-s="a"><span class="tnx">${esc(ko(m.away.name))}</span></span>${wb("away")}</span>
    ${m.venue ? `<span class="mvenue" title="${esc(m.venue)}">${m.neutral ? "중립 · " : ""}${esc(m.venue)}</span>` : ""}${od}
  </button>`;
}
function liveText(m, sp = L().sport){
  if (/HALFTIME/.test(m.status || "")) return "하프타임";
  if (/END_PERIOD/.test(m.status || "") && sp === "basketball") return `${m.period > 4 ? "연장" : m.period + "Q"} 종료`;
  if (sp === "soccer") return m.clock || "LIVE";
  if (sp === "basketball") return m.period ? `${m.period > 4 ? "연장" + (m.period > 5 ? m.period - 4 : "") : m.period + "Q"} ${m.clock || ""}`.trim() : "LIVE";
  const x = (m.detail || "").match(/^(Top|Bot|Bottom|Mid|End)\s+(\d+)/i);
  if (x) return `${x[2]}회${/^top/i.test(x[1]) ? "초" : /^mid/i.test(x[1]) ? "초 끝" : /^end/i.test(x[1]) ? "말 끝" : "말"}`;
  return stKo(m.detail) || "LIVE";
}
function nextStrip(){
  const pool = D().matches.filter(chipOk);
  const live = pool.filter(m => m.state === "in");
  let list, title;
  if (live.length){ list = live; title = "진행 중인 경기"; }
  else {
    const nx = pool.find(m => m.state === "pre" && new Date(m.date) > Date.now() - 3 * 3600000);
    if (!nx) return "";
    const k = dkey(nx.date);
    list = pool.filter(m => m.state === "pre" && dkey(m.date) === k);
    title = "다음 경기 · " + dayLabel(nx.date);
  }
  return `<div class="strip-h"><h3>${title}</h3><span class="muted">${list.length}경기</span></div>
    <div class="strip">${list.map(m => matchCard(m, true)).join("")}</div>`;
}

// 순위표 열 구성
function columns(){
  const sp = L().sport;
  if (sp === "soccer") return [["경기", r => r.p], ["승", r => r.w], ["무", r => r.d], ["패", r => r.l], ["득점", r => r.gf, "hide-sm"], ["실점", r => r.ga, "hide-sm"], ["득실", r => signed(r.gd)], ["승점", r => r.pts, "pts"]];
  const base = [["승", r => r.w], ["패", r => r.l], ["승률", r => r.pct, "pts"], ["게임차", r => r.gb], ["홈", r => r.home, "hide-sm"], ["원정", r => r.road, "hide-sm"], ["최근10", r => r.l10, "hide-sm"], ["연속", r => streakKo(r.streak), "hide-sm"]];
  if (sp === "basketball") base.push(["평균득점", r => r.avgFor, "hide-sm"], ["평균실점", r => r.avgAgainst, "hide-sm"]);
  else base.push(["득점", r => r.gf, "hide-sm"], ["실점", r => r.ga, "hide-sm"]);
  return base;
}
const streakKo = s => { const m = String(s || "").match(/^([WL])(\d+)$/); return m ? `${m[2]}${m[1] === "W" ? "연승" : "연패"}` : (s || "-"); };

// 실시간 순위: 진행 중 경기가 지금 점수대로 끝나면 바뀌는 순위 (경기 끝나면 ESPN 공식 순위로 돌아감)
function liveGroups(groups){
  const live = S.season ? [] : (D().matches || []).filter(m => m.state === "in" && m.home.score != null && m.away.score != null);
  if (!live.length) return {groups, n:0};
  const sp = L().sport; let n = 0;
  const out = groups.map(g => {
    const rows = g.rows.map(r => ({...r, orig:r.rank}));
    const byId = new Map(rows.map(r => [r.id, r]));
    for (const m of live){
      const H = byId.get(String(m.home.id)), A = byId.get(String(m.away.id));
      if (!H && !A) continue; n++;
      const hs = Number(m.home.score), as = Number(m.away.score);
      for (const [t, f, a] of [[H, hs, as], [A, as, hs]]){
        if (!t) continue;
        t.live = `${f}:${a}`; t.p++; t.gf += f; t.ga += a; t.gd += f - a;
        if (f > a) { t.w++; t.pts += 3; } else if (f < a) t.l++; else if (sp === "soccer") { t.d++; t.pts += 1; }
        if (sp !== "soccer"){ const gp = t.w + t.l; t.wp = gp ? t.w / gp : 0; t.pct = t.wp.toFixed(3).replace(/^0/, ""); }
      }
    }
    if (sp === "soccer") rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.orig - b.orig);
    else rows.sort((a, b) => b.wp - a.wp || b.w - a.w || a.orig - b.orig);
    rows.forEach((r, i) => { r.rank = i + 1; r.delta = r.orig - r.rank; });
    return {...g, rows};
  });
  return {groups:out, n};
}
function renderStandings(){
  if (L().cup) return renderBracket();  // 컵대회: 순위표 대신 대진표
  if (BR_KIND[S.lg] && S.stView === "bracket") return renderBracket();
  const d = D(), cols = columns();
  const LV = liveGroups(d.groups.filter(g => !isNL(S.lg) || S.chip === "ALL" || g.letter === S.chip)), groups = LV.groups;
  const zones = new Map();
  for (const g of groups) for (const r of g.rows) if (r.noteColor && r.zone) zones.set(r.zone, r.noteColor);
  $("#main").innerHTML = `${stViewBar()}${nextStrip()}
    ${LV.n ? `<div class="livest"><b>● 실시간 순위</b><span>진행 중 ${LV.n}경기를 지금 점수대로 반영했습니다 · 경기가 끝나면 공식 순위로 돌아갑니다</span></div>` : ""}
    ${chipsBar() ? `<div class="bar">${chipsBar()}</div>` : ""}
    <div class="groups ${L().wide ? "wide" : ""}">${groups.map(g => `
      <section class="card">
        <header class="card-h"><h3>${esc(g.label)}</h3>${S.lg === "unl" ? `<span class="muted">리그 ${esc(g.letter)}</span>` : ""}</header>
        <div class="tbl-wrap"><table class="st">
          <thead><tr><th>#</th><th class="tl">팀</th>${cols.map(c => `<th class="${c[2] === "hide-sm" ? "hide-sm" : ""}">${c[0]}</th>`).join("")}<th class="tl">최근 5경기</th></tr></thead>
          <tbody>${g.rows.map(r => `<tr data-team="${r.id}" tabindex="0">
            <td class="rk" style="--zone:${esc(r.noteColor || "transparent")}" title="${esc(r.zone || "")}">${r.rank}${r.delta ? `<small class="dlt ${r.delta > 0 ? "up" : "dn"}">${r.delta > 0 ? "▲" : "▼"}${Math.abs(r.delta)}</small>` : ""}</td>
            <td class="tl"><span class="tm">${logo(r.logo)}<span>${esc(ko(r.name))}</span>${r.live ? `<em class="lvsc">● ${esc(r.live)}</em>` : ""}</span></td>
            ${cols.map(c => `<td class="${c[2] || ""}">${esc(c[1](r))}</td>`).join("")}
            <td class="tl">${formStrip(r.id)}</td></tr>`).join("")}</tbody>
        </table></div>
      </section>`).join("")}</div>
    <div class="legend">${[...zones].map(([l, c]) => `<span><i style="background:${esc(c)}"></i>${esc(l)}</span>`).join("")}
      <span>최근 5경기: ${L().scope === "all" && L().comp ? L().short + " 경기만, " : ""}왼쪽이 과거 → 오른쪽이 최근 (마우스를 올리면 상세)</span></div>${adSlot("league")}`;
}

// ================================================================ 토너먼트 대진표
// kind별: 받아올 달, 라운드 구분, 라운드 이름
const BR_KIND = {facup:"cup", carabao:"cup", dfbpokal:"cup", copadelrey:"cup", coppaitalia:"cup", ucl:"uefa", uel:"uefa", uecl:"uefa", unl:"unl", cnl:"cnl", nba:"nba", mlb:"mlb", mls:"mls", champ:"promo", laliga2:"promo"};
const BR_ROUNDS = {
  uefa:[["round-of-16", "16강"], ["quarterfinals", "8강"], ["semifinals", "4강"], ["final", "결승"]],
  unl:[["quarterfinals", "8강"], ["semifinals", "4강"], ["final", "결승"]],
  cnl:[["quarterfinals", "8강"], ["semifinals", "4강"], ["final", "결승"]],
  cup:[["round-of-16", "16강"], ["quarterfinals", "8강"], ["semifinals", "4강"], ["final", "결승"]],
  nba:[["1st Round", "1라운드"], ["Semifinals", "콘퍼런스 준결승"], ["Finals", "콘퍼런스 결승"], ["NBA Finals", "NBA 파이널"]],
  mlb:[["WC", "와일드카드"], ["DS", "디비전시리즈"], ["CS", "챔피언십시리즈"], ["World Series", "월드시리즈"]],
  mls:[["one", "1라운드"], ["semi", "콘퍼런스 준결승"], ["cf", "콘퍼런스 결승"], ["cup", "MLS컵"]],
  promo:[["semi", "준결승"], ["final", "결승"]],
};
const BR_TITLE = {nba:"플레이오프", mlb:"플레이오프", mls:"플레이오프", promo:"승격 PO"};
const PRE_TITLE = {uefa:["녹아웃 플레이오프", "리그 페이즈 9~24위 · 이긴 팀이 16강 진출"], mls:["와일드카드", "8위 vs 9위 단판 · 이긴 팀이 1위와 1라운드"], promo:["엘리미네이터", "5위 vs 8위, 6위 vs 7위 단판 · 이긴 팀이 준결승 진출"]};
const BR = {};  // lg → {state, yr, last, ties, rounds, extra}
function stViewBar(){
  if (!BR_KIND[S.lg] || L().cup) return "";
  const v = S.stView === "bracket" ? "bracket" : "table";
  return `<div class="tkseg sm stview"><button class="${v === "table" ? "on" : ""}" data-stview="table">📊 순위표</button><button class="${v === "bracket" ? "on" : ""}" data-stview="bracket">🏆 ${BR_TITLE[BR_KIND[S.lg]] || "토너먼트"}</button></div>`;
}
// 경기 하나의 라운드 번호 (BR_ROUNDS 순서), 해당 없으면 -1. 'po' = 챔스·유로파 녹아웃 PO
function brRound(kind, ev){
  const slug = (ev.season || {}).slug || "", note = ((ev.competitions || [{}])[0].notes || [{}])[0]?.headline || "";
  if (kind === "uefa" || kind === "unl" || kind === "cnl"){
    if (slug === "knockout-round-playoffs") return "po";
    if (slug === "3rd-place-match") return "3rd";
    return BR_ROUNDS[kind].findIndex(([s]) => s === slug);
  }
  if (kind === "cup"){  // FA컵 5라운드 = 16강
    if (slug === "round-of-16" || slug === "fifth-round") return 0;
    return ["", "quarterfinals", "semifinals", "final"].indexOf(slug);
  }
  if (kind === "mls"){
    if (/wild-card/.test(slug)) return "po";
    if (/round-one/.test(slug)) return 0;
    if (/semifinal/.test(slug)) return 1;
    if (/mls-cup/.test(slug)) return 3;
    if (/final/.test(slug)) return 2;
    return -1;
  }
  if (kind === "promo"){
    if (/eliminator/.test(slug)) return "po";
    if (/semifinal/.test(slug)) return 0;
    if (/final/.test(slug)) return 1;
    return -1;
  }
  const head = note.split(" - ")[0];
  if (kind === "nba"){
    if (/^NBA Finals/.test(head)) return 3;
    if (/Finals$/.test(head)) return 2;
    if (/Semifinals$/.test(head)) return 1;
    if (/1st Round$/.test(head)) return 0;
    return -1;
  }
  if (/^World Series/.test(head)) return 3;
  if (/^(AL|NL)CS$/.test(head)) return 2;
  if (/^(AL|NL)DS$/.test(head)) return 1;
  if (/^(AL|NL)WC$/.test(head)) return 0;
  return -1;
}
async function brFetch(lg, yr){
  const Lg = LEAGUES[lg], kind = BR_KIND[lg];
  // MLB 와일드카드는 9월 말이라 9월 전체를 받으면 정규시즌에 밀려 잘림 → 9/27~30은 하루씩
  const months = kind === "cup" ? [`${yr - 1}12`, "01", "02", "03", "04", "05"] : kind === "uefa" ? ["02", "03", "04", "05", "06"] : kind === "unl" ? ["03", "06"] : kind === "cnl" ? [`${yr - 1}11`, "03", "06"] : kind === "nba" ? ["04", "05", "06"] : kind === "mls" ? ["10", "11", "12"] : kind === "promo" ? ["05", "06"] : ["0927", "0928", "0929", "0930", "10", "11"];
  const st = kind === "nba" || kind === "mlb" ? "&seasontype=3" : "";
  const lists = await Promise.all(months.map(m => espn(`site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard?dates=${m.length === 6 ? m : yr + m}${st}&limit=300`, 600).then(j => j.events || []).catch(() => [])));
  return lists.flat();
}
// 같은 두 팀의 경기(1·2차전 또는 시리즈)를 하나의 '대결'로 묶음
function brTies(kind, events){
  const map = new Map();
  for (const ev of events){
    const r = brRound(kind, ev); if (r === -1) continue;
    const comp = (ev.competitions || [{}])[0], cs = comp.competitors || [];
    if (cs.length !== 2) continue;
    if (cs.every(c => /^TBD\b/.test(c.team?.displayName || ""))) continue;  // 두 팀 다 미정인 자리는 대진표 빈칸으로
    const ids = cs.map(c => String(c.team.id)).sort(), key = r + "|" + ids.join("-");
    let t = map.get(key);
    if (!t){ t = {key, round:r, teams:{}, games:[], order:[]}; map.set(key, t); }
    for (const c of cs){
      const id = String(c.team.id);
      if (!t.teams[id]){ t.teams[id] = {id, name:c.team.displayName, logo:c.team.logo || (c.team.logos || [{}])[0]?.href, goals:0, wins:0, seed:c.curatedRank?.current}; t.order.push(id); }
    }
    t.games.push({ev, comp, date:ev.date, done:!!comp.status?.type?.completed, state:comp.status?.type?.state});
  }
  for (const t of map.values()){
    t.games.sort((a, b) => a.date.localeCompare(b.date));
    const last = t.games[t.games.length - 1];
    for (const g of t.games) if (g.done || g.state === "in") for (const c of g.comp.competitors) t.teams[String(c.team.id)].goals += Number(c.score) || 0;
    const ser = last.comp.series;
    if (ser && Array.isArray(ser.competitors)){
      for (const sc of ser.competitors){ const tm = t.teams[String(sc.id)]; if (!tm) continue; if (sc.wins != null) tm.wins = sc.wins; if (sc.aggregateScore != null) tm.agg = sc.aggregateScore; if (sc.winner) t.winner = String(sc.id); }
      if (ser.completed && !t.winner && (kind === "nba" || kind === "mlb")){ const [a, b] = t.order.map(id => t.teams[id]); t.winner = a.wins > b.wins ? a.id : b.id; }
    }
    if (!t.winner){
      const adv = last.comp.competitors.find(c => c.advance === true) || (last.done && (t.games.length === 1 || kind === "uefa" || kind === "unl" || kind === "cnl" || kind === "cup") ? last.comp.competitors.find(c => c.winner === true) : null);
      if (adv && last.done && (t.games.length === 1 || adv.advance === true || (ser && ser.completed))) t.winner = String(adv.team.id);
    }
    t.done = !!t.winner;
    t.live = t.games.some(g => g.state === "in");
    t.series = kind === "nba" || kind === "mlb" || (kind === "mls" && t.round === 0);
    if (kind === "mls" && t.round === 0 && !t.winner){
      // MLS 1라운드: 3판 2선승(무승부는 승부차기). ESPN 시리즈 정보가 없으면 경기별 승리로 셈
      for (const id of t.order) t.teams[id].wins = 0;
      for (const g of t.games) if (g.done){ const w = g.comp.competitors.find(c => c.winner === true); if (w && t.teams[String(w.team.id)]) t.teams[String(w.team.id)].wins++; }
      const w2 = t.order.find(id => t.teams[id].wins >= 2); if (w2) t.winner = w2;
      t.done = !!t.winner;
    }
    const note = ((last.comp.notes || [{}])[0] || {}).headline || "";
    t.pens = /penalt/i.test(note);
    t.next = t.games.find(g => !g.done);
  }
  return [...map.values()];
}
// 결승에서 거꾸로 따라가며 대진표 트리를 만듦 (부전승 자리는 null)
function brTree(ties, nRounds){
  const byRound = r => ties.filter(t => t.round === r);
  const finals = byRound(nRounds - 1);
  const build = (tie, r) => {
    if (!tie) return null;
    const kids = r === 0 ? [] : tie.order.map(id => build(byRound(r - 1).find(t => t.teams[id]) || null, r - 1));
    return {tie, kids};
  };
  if (finals.length === 1) return build(finals[0], nRounds - 1);
  // 결승 전이면: 가장 늦은 라운드의 대결들을 맨 오른쪽에 놓고 앞 라운드를 붙임
  for (let r = nRounds - 1; r >= 0; r--){
    const cur = byRound(r);
    if (!cur.length) continue;
    return {tie:null, kids:cur.map(t => build(t, r)), partial:r};
  }
  return null;
}
async function loadBracket(lg){
  const kind = BR_KIND[lg], d = D(lg), bk = dkeyOf(lg), past = !!seasonOf(lg);
  const y = Number(d.year) || new Date().getFullYear();
  // 지난 시즌을 고른 경우엔 그 시즌 대진표만
  const cands = kind === "uefa" || kind === "promo" || kind === "cnl" || kind === "cup" ? (past ? [y + 1] : [y + 1, y]) : kind === "unl" ? (past ? [y + 1] : [y + 1, y - 1]) : (past ? [y] : [y, y - 1]);
  if (BR[bk] && BR[bk].loading) return;
  const prev = BR[bk];
  BR[bk] = prev && prev.state === "ok" ? {...prev, loading:true} : {state:"loading", loading:true};
  let found = false, curTies = [];
  for (let i = 0; i < cands.length; i++){
    const evs = await brFetch(lg, cands[i]);
    const ties = brTies(kind, evs);
    if (i === 0) curTies = ties;  // 이번 시즌 경기(예상 대진에 덮어 씀)
    if (ties.some(t => t.round !== "po" && t.round !== "3rd")){
      BR[bk] = {state:"ok", yr:cands[i], last:i > 0, ties, curTies, curYr:cands[0], nextYr:i > 0 ? cands[0] : null, t:Date.now(), past};
      found = true;
      break;
    }
  }
  // ESPN이 다음 시즌으로 넘어갔어도 지난 연도 토너먼트가 아직 진행 중이면(예: MLS 11~12월) 그걸 이번 대진으로 씀
  const nb = BR[bk];
  if (found && nb.last && !past && !nb.ties.some(t => t.round === BR_ROUNDS[kind].length - 1 && t.done)){ nb.curTies = nb.ties; nb.curYr = nb.yr; nb.ongoing = true; }
  if (!found) BR[bk] = prev && prev.state === "ok" ? {...prev, loading:false, t:Date.now()} : {state:"empty", nextYr:cands[0], curYr:cands[0], curTies, past, t:Date.now()};
  if (S.lg === lg && S.tab === "standings" && (S.stView === "bracket" || LEAGUES[lg].cup)) renderBracket();
}
const brName = n => /^TBD\b/.test(n || "") ? "미정" : ko(n);
function brTieCard(t, kind){
  if (!t) return `<div class="btie bye"><span class="muted">부전승·시드</span></div>`;
  if (t.ph){
    // 아직 정해지지 않은 대결: 예상 팀(현재 순위 기준) 또는 '미정'
    const row = sl => sl.team ? `<div class="brow">${logo(sl.team.logo)}<span class="bn">${esc(brName(sl.team.name))}</span><small class="bsd ${sl.fixed ? "" : "proj"}">${esc(sl.label || "")}</small></div>`
      : `<div class="brow"><span class="lg"></span><span class="bn muted">${esc(sl.label || "미정")}</span></div>`;
    return `<div class="btie ph">${row(t.slots[0])}${row(t.slots[1])}<div class="binfo"><span class="muted">${t.slots.some(x => x.team && !x.fixed) ? "예상 · 확정되면 업데이트" : "확정되면 업데이트"}</span></div></div>`;
  }
  const ids = t.order, sc = id => { const tm = t.teams[id]; return t.series ? tm.wins : (tm.agg ?? tm.goals); };
  const started = t.games.some(g => g.done || g.state === "in");
  // 1·2차전으로 치르는 대결: 차전별 점수(홈/원정) + 합계
  if (!t.series && t.games.length > 1){
    // 위: 팀별 합계 / 아래: 차전별 결과를 '홈팀 점수 : 원정팀 점수'로 한 줄씩
    const top = id => { const tm = t.teams[id], w = t.winner === id, l = t.winner && !w;
      return `<div class="brow ${w ? "w" : ""} ${l ? "l" : ""}">${logo(tm.logo)}<span class="bn">${esc(brName(tm.name))}</span>${w ? '<em class="wbadge">승</em>' : ""}<b class="bs">${started ? esc(tm.agg ?? tm.goals) : ""}</b></div>`; };
    const leg = (g, i) => {
      const cs = g.comp.competitors, h = cs.find(x => x.homeAway === "home") || cs[0], a = cs.find(x => x !== h) || cs[1];
      const played = g.done || g.state === "in";
      const hn = ko(t.teams[String(h.team.id)]?.name || h.team.displayName);
      const em = c => { const u = c.team.logo || t.teams[String(c.team.id)]?.logo; return u ? logo(u) : `<span class="ab">${esc(c.team.abbreviation || "")}</span>`; };
      const venue = (g.comp.venue || g.ev.venue || {}).fullName || "";
      return `<div class="bleg ${g.state === "in" ? "live" : ""}"><span class="lk">${i + 1}차전</span>
        <span class="hb" title="${esc(hn)} 홈">홈</span>${em(h)}<b>${played ? esc(h.score) : ""}</b><span class="col">${played ? ":" : "vs"}</span><b>${played ? esc(a.score) : ""}</b>${em(a)}
        <span class="hn" title="${esc(venue)}">${played ? esc(venue) : esc(md(g.date)) + (venue ? " · " + esc(venue) : "")}</span></div>`;
    };
    const info = t.live ? '<span class="live">● 진행 중</span>' : t.pens ? '<span class="muted">승부차기</span>' : "";
    return `<div class="btie legs ${t.live ? "live" : ""}">${top(ids[0])}${top(ids[1])}<div class="blegbox">${t.games.map(leg).join("")}</div>${info ? `<div class="binfo">${info}</div>` : ""}</div>`;
  }
  const row = id => { const tm = t.teams[id], w = t.winner === id, l = t.winner && !w;
    return `<div class="brow ${w ? "w" : ""} ${l ? "l" : ""}">${logo(tm.logo)}<span class="bn">${esc(brName(tm.name))}</span>${w ? '<em class="wbadge">승</em>' : ""}<b class="bs">${started ? sc(id) : ""}</b></div>`; };
  const info = t.live ? '<span class="live">● 진행 중</span>' : !t.done && t.next ? `<span class="muted">${esc(md(t.next.date))} ${t.series ? `${t.games.filter(g => g.done).length + 1}차전` : t.games.length > 1 ? `${t.games.indexOf(t.next) + 1}차전` : ""}</span>` :
    t.done ? `<span class="muted">${t.series ? `${t.games.length}경기` : t.games.length > 1 ? "합계" : ""}${t.pens ? " · 승부차기" : ""}</span>` : "";
  return `<div class="btie ${t.live ? "live" : ""}">${row(ids[0])}${row(ids[1])}${info ? `<div class="binfo">${info}</div>` : ""}</div>`;
}
function renderBracket(){
  const lg = S.lg, kind = BR_KIND[lg], b = BR[dkeyOf(lg)], rounds = BR_ROUNDS[kind];
  let html = stViewBar();
  if (!b || b.state === "loading"){ if (!b) loadBracket(lg); $("#main").innerHTML = html + '<div class="loading">대진표를 불러오는 중…</div>'; return; }
  if (b.t && Date.now() - b.t > 300000) setTimeout(() => loadBracket(lg), 0);  // 5분마다 새로 (예상 대진 → 실제 대진 자동 교체)
  if (!b.past && usePlan(lg, b)) return renderPlan(lg, b);
  if (b.state === "empty"){ $("#main").innerHTML = html + (b.past ? `<div class="card live-empty"><b>이 시즌의 토너먼트 기록이 ESPN에 없습니다</b><span class="muted">다른 시즌을 골라 보세요.</span></div>`
    : `<div class="card live-empty"><b>아직 토너먼트 경기가 없습니다</b><span class="muted">${b.nextYr}년에 토너먼트가 시작되면 여기에 대진표가 나옵니다.</span></div>`); return; }
  const seasonLabel = kind === "promo" ? `${b.yr - 1}-${String(b.yr).slice(2)} 승격 플레이오프` : kind === "mls" ? `${b.yr} MLS컵 플레이오프` : kind === "uefa" || kind === "cnl" || kind === "cup" ? `${b.yr - 1}-${String(b.yr).slice(2)} 시즌` : kind === "unl" ? `${b.yr - 1}-${String(b.yr).slice(2)} 네이션스리그` : `${b.yr} ${kind === "nba" ? "플레이오프" : "포스트시즌"}`;
  html += `<div class="live-bar"><h2>🏆 ${esc(seasonLabel)}</h2>${b.last ? `<span class="auto">지난 시즌 · 이번 시즌 ${kind === "nba" ? "플레이오프" : kind === "mlb" ? "포스트시즌" : "토너먼트"}는 ${b.nextYr}년 시작</span>` : ""}</div>`;
  const tree = brTree(b.ties.filter(t => typeof t.round === "number"), rounds.length);
  if (tree){
    // 트리를 라운드별 열로 펼침 (왼쪽 = 첫 라운드). 깊이 우선으로 돌면 각 열의 위→아래 순서가 맞음
    const nCols = tree.tie ? rounds.length : tree.partial + 1;
    const cols = [...Array(nCols)].map(() => []);
    const collect = (n, col) => {
      cols[col].push(n ? n.tie : null);
      if (col === 0) return;
      const kids = n && n.kids.length === 2 ? n.kids : [null, null];
      kids.forEach(k => collect(k, col - 1));
    };
    if (tree.tie) collect(tree, nCols - 1); else tree.kids.forEach(k => collect(k, nCols - 1));
    // 맨 왼쪽 열이 전부 빈칸(부전승)이면 그 열은 빼기
    while (cols.length > 1 && cols[0].every(x => !x)) cols.shift();
    const offset = nCols - cols.length;
    // 아직 열리지 않은 다음 라운드는 빈 대진(확정되면 업데이트)으로 미리 채움
    if (!tree.tie && !b.past && !b.last) for (let r = nCols; r < rounds.length; r++){
      const n = Math.max(1, Math.ceil(cols[cols.length - 1].length / 2));
      cols.push([...Array(n)].map(() => ({ph:true, slots:[{label:"승자 대기"}, {label:"승자 대기"}]})));
    }
    const two = kind === "uefa" || kind === "unl" || kind === "cnl" || kind === "cup", slotH = two ? 118 : 86, rows = cols[0].length;
    html += `<div class="bwrap"><div class="bracket ${two ? "two" : ""}" style="height:${rows * slotH + 30}px">${cols.map((c, ci) => {
      const label = rounds[ci + offset] ? rounds[ci + offset][1] : "";
      const items = c.map(x => brTieCard(x, kind));
      let inner = "";
      if (ci < cols.length - 1) for (let i = 0; i < items.length; i += 2) inner += `<div class="bpair"><div class="bslot">${items[i]}</div><div class="bslot">${items[i + 1] ?? ""}</div></div>`;
      else inner = items.map(x => `<div class="bslot">${x}</div>`).join("");
      return `<div class="bcol ${ci ? "lnk" : ""} ${ci === cols.length - 1 && tree.tie ? "fin" : ""}"><div class="bhead">${esc(label)}</div><div class="bbody">${inner}</div></div>`;
    }).join("")}</div></div>`;
  }
  const extra = [];
  const po = b.ties.filter(t => t.round === "po"), third = b.ties.filter(t => t.round === "3rd");
  if (third.length) extra.push(`<div class="strip-h"><h3>3·4위전</h3></div><div class="bgrid">${third.map(t => brTieCard(t, kind)).join("")}</div>`);
  if (po.length) extra.push(`<div class="strip-h"><h3>녹아웃 플레이오프</h3><span class="muted">리그 페이즈 9~24위 · 이긴 팀이 16강 진출</span></div><div class="bgrid">${po.map(t => brTieCard(t, kind)).join("")}</div>`);
  html += extra.join("");
  html += `<p class="note">${kind === "nba" || kind === "mlb" ? "숫자는 시리즈 승수입니다." : "두 경기로 치르는 라운드는 1·2차전 합계 점수입니다."} 진행 중인 토너먼트는 경기가 끝날 때마다 자동으로 반영됩니다.</p>`;
  $("#main").innerHTML = html;
}

// ================================================================ 예상 대진 (확정 전 미리 보기)
// 대진이 정해지기 전에는 현재 순위로 자리를 채운 '예상 대진'을 보여주고,
// 실제 경기가 생기면 그 자리를 실제 대결로 바꿔 끼움(5분마다 다시 확인)
const FIXED_BR = {nba:1, mlb:1, mls:1, promo:1};  // 순위로 대진이 정해지는 대회 (추첨 없음)
function usePlan(lg, b){
  const kind = BR_KIND[lg];
  if (!buildPlan(lg)) return false;
  const main = (b.curTies || []).filter(t => typeof t.round === "number");
  if (main.some(t => t.round === BR_ROUNDS[kind].length - 1 && t.done)) return false;  // 끝난 토너먼트는 실제 대진표
  if (FIXED_BR[kind]) return true;
  return !main.length;  // 챔스·네이션스리그: 추첨으로 본선 대진이 나오기 전까지만 예상
}
function buildPlan(lg){
  const kind = BR_KIND[lg], gs = D(lg).groups || [];
  const sd = (row, label) => ({seed:true, team:row ? {id:row.id, name:row.name, logo:row.logo} : null, label});
  const N = (r, a, b) => ({r, slots:[a, b]}), P = (a, b) => ({pre:true, slots:[a, b]});
  const byRank = (rows, k) => rows.find(r => r.rank === k) || rows[k - 1];
  const better = (a, b) => b.wp - a.wp || b.w - a.w;
  if (kind === "uefa"){
    const rows = (gs[0] || {}).rows || []; if (rows.length < 24) return null;
    const rk = k => sd(byRank(rows, k), `${k}위`), pre = [];
    const r16 = k => { const p = P(rk(17 - k), rk(16 + k)); pre.push(p); return N(0, rk(k), p); };
    const R = [1, 8, 4, 5, 2, 7, 3, 6].map(r16);
    return {root:N(3, N(2, N(1, R[0], R[1]), N(1, R[2], R[3])), N(2, N(1, R[4], R[5]), N(1, R[6], R[7]))), pre,
      note:"녹아웃 PO·16강 상대는 순위 구간별 추첨으로 정해집니다. 지금은 현재 순위로 자리를 채운 예상입니다."};
  }
  if (kind === "unl"){
    const A = [1, 2, 3, 4].map(i => gs.find(g => g.code === "A" + i));
    if (A.some(g => !g || g.rows.length < 2)) return null;
    const W = i => sd(A[i - 1].rows[0], `A${i}조 1위`), R = i => sd(A[i - 1].rows[1], `A${i}조 2위`);
    return {root:N(2, N(1, N(0, W(1), R(2)), N(0, W(3), R(4))), N(1, N(0, W(2), R(1)), N(0, W(4), R(3)))), pre:[],
      note:"8강은 리그 A 각 조 1위 vs 다른 조 2위(추첨, 1·2차전). 지금은 현재 조 순위로 채운 예상입니다."};
  }
  if (kind === "nba"){
    const E = gs.find(g => /East/i.test(g.name)), W = gs.find(g => /West/i.test(g.name));
    if (!E || !W || E.rows.length < 8 || W.rows.length < 8) return null;
    const side = g => { const s = k => sd(g.rows.find(x => x.seed === k) || g.rows[k - 1], k >= 7 ? `${k}번·플레이-인` : `${k}번 시드`);
      return N(2, N(1, N(0, s(1), s(8)), N(0, s(4), s(5))), N(1, N(0, s(3), s(6)), N(0, s(2), s(7)))); };
    return {root:N(3, side(E), side(W)), pre:[], note:"7·8번 시드는 플레이-인 토너먼트(7~10위)로 정해집니다. 모든 라운드 7판 4선승."};
  }
  if (kind === "mlb"){
    const side = pfx => {
      const divs = gs.filter(g => String(g.code || "").startsWith(pfx)); if (divs.length !== 3) return null;
      const wins = divs.map(g => [...g.rows].sort(better)[0]).sort(better);
      const seeds = [...wins, ...divs.flatMap(g => g.rows).filter(r => !wins.includes(r)).sort(better).slice(0, 3)];
      const s = k => sd(seeds[k - 1], `${pfx} ${k}번 시드`);
      return N(2, N(1, s(1), N(0, s(4), s(5))), N(1, s(2), N(0, s(3), s(6))));
    };
    const al = side("AL"), nl = side("NL"); if (!al || !nl) return null;
    return {root:N(3, al, nl), pre:[], note:"리그별 지구 1위 3팀 + 와일드카드 3팀. 1·2번 시드는 디비전시리즈로 바로 올라갑니다."};
  }
  if (kind === "mls"){
    const E = gs.find(g => /East/i.test(g.name)), W = gs.find(g => /West/i.test(g.name));
    if (!E || !W || E.rows.length < 9 || W.rows.length < 9) return null;
    const pre = [];
    const side = (g, nm) => { const s = k => sd(byRank(g.rows, k), `${nm} ${k}위`);
      const wc = P(s(8), s(9)); pre.push(wc);
      return N(2, N(1, N(0, s(1), wc), N(0, s(4), s(5))), N(1, N(0, s(2), s(7)), N(0, s(3), s(6)))); };
    return {root:N(3, side(E, "동부"), side(W, "서부")), pre, note:"1라운드는 3판 2선승(무승부면 승부차기), 그 뒤는 단판. 순위가 높은 팀이 홈."};
  }
  if (kind === "promo"){
    const rows = (gs[0] || {}).rows || []; if (rows.length < 8) return null;
    const rk = k => sd(byRank(rows, k), `${k}위`);
    if (LEAGUES[lg].elim){
      const e1 = P(rk(5), rk(8)), e2 = P(rk(6), rk(7));
      return {root:N(1, N(0, rk(3), e2), N(0, rk(4), e1)), pre:[e1, e2],
        note:"3위는 엘리미네이터 승자 중 순위가 낮은 팀과 준결승(1·2차전)을 치릅니다. 결승은 웸블리 단판. 1·2위는 자동 승격."};
    }
    return {root:N(1, N(0, rk(3), rk(6)), N(0, rk(4), rk(5))), pre:[], note:"3위 vs 6위, 4위 vs 5위 준결승과 결승 모두 1·2차전. 1·2위는 자동 승격."};
  }
  return null;
}
// 예상 대진의 각 자리에 실제 경기(있으면)를 끼워 넣음
function planResolve(plan, ties, kind){
  const rounds = BR_ROUNDS[kind], used = new Set(), pre = [];
  const find = (r, ids) => {
    ids = ids.filter(Boolean); if (!ids.length) return null;
    const c = ties.filter(t => t.round === r && !used.has(t) && ids.some(id => t.teams[id]));
    return c.find(t => ids.every(id => t.teams[id])) || c[0] || null;
  };
  const slot = sl => {
    if (sl.seed) return {team:sl.team, label:sl.label, view:null};
    const x = node(sl);
    return {team:x.win, fixed:true, label:x.label, view:sl.pre ? null : x.view};
  };
  function node(n){
    const kids = n.slots.map(slot), real = find(n.pre ? "po" : n.r, kids.map(k => k.team && k.team.id));
    let tie, win = null;
    if (real){
      used.add(real);
      const ord = kids.map(k => k.team && real.teams[k.team.id] ? k.team.id : null), rest = real.order.filter(id => !ord.includes(id));
      const order = ord.map(id => id || rest.shift());
      tie = {...real, order:order.every(Boolean) ? order : real.order};
      if (real.winner){ const w = real.teams[real.winner]; win = {id:real.winner, name:w.name, logo:w.logo}; }
    } else tie = {ph:true, slots:kids.map(k => ({team:k.team, label:k.label, fixed:k.fixed}))};
    if (n.pre) pre.push(tie);
    const label = n.pre ? kids.map(k => k.label).join("·") + " 승자" : rounds[n.r][1] + " 승자";
    return {view:{tie, kids:kids.map(k => k.view)}, win, label};
  }
  const root = node(plan.root);
  return {root:root.view, pre};
}
function renderPlan(lg, b){
  const kind = BR_KIND[lg], rounds = BR_ROUNDS[kind], plan = buildPlan(lg), d = D(lg), ties = b.curTies || [];
  const res = planResolve(plan, ties, kind), cy = (ST[lg] || {}).curYear;
  let html = stViewBar();
  const yl = b.ongoing ? seasonLabel(lg, kind === "uefa" || kind === "unl" || kind === "cnl" || kind === "promo" || kind === "cup" ? b.curYr - 1 : b.curYr) + " 시즌" : d.season || "";
  html += `<div class="live-bar"><h2>🏆 ${esc(yl)} ${esc(BR_TITLE[kind] || "토너먼트")}</h2></div>`;
  html += `<div class="planban"><span>📌 ${ties.length ? "열린 경기는 실제 결과, 나머지는 " : ""}현재 순위 기준 <b>예상 대진</b>입니다. 대진이 확정되면 자동으로 업데이트됩니다.</span>
    ${cy ? `<button class="btn" data-season="${b.ongoing ? b.curYr - 1 : cy - 1}">지난 시즌 대진표 보기</button>` : ""}</div>`;
  // 트리를 라운드별 열로 펼침 (왼쪽 = 첫 라운드)
  const cols = rounds.map(() => []);
  const collect = (n, col) => {
    cols[col].push(n ? n.tie : null);
    if (col === 0) return;
    (n && n.kids.length === 2 ? n.kids : [null, null]).forEach(k => collect(k, col - 1));
  };
  collect(res.root, rounds.length - 1);
  const two = kind === "uefa" || kind === "unl" || kind === "promo", slotH = two ? 118 : 86;
  html += `<div class="bwrap"><div class="bracket ${two ? "two" : ""}" style="height:${cols[0].length * slotH + 30}px">${cols.map((c, ci) => {
    const items = c.map(x => brTieCard(x, kind));
    let inner = "";
    if (ci < cols.length - 1) for (let i = 0; i < items.length; i += 2) inner += `<div class="bpair"><div class="bslot">${items[i]}</div><div class="bslot">${items[i + 1] ?? ""}</div></div>`;
    else inner = items.map(x => `<div class="bslot">${x}</div>`).join("");
    return `<div class="bcol ${ci ? "lnk" : ""} ${ci === cols.length - 1 ? "fin" : ""}"><div class="bhead">${esc(rounds[ci][1])}</div><div class="bbody">${inner}</div></div>`;
  }).join("")}</div></div>`;
  if (res.pre.length && PRE_TITLE[kind]) html += `<div class="strip-h"><h3>${PRE_TITLE[kind][0]}</h3><span class="muted">${PRE_TITLE[kind][1]}</span></div><div class="bgrid">${res.pre.map(t => brTieCard(t, kind)).join("")}</div>`;
  html += `<p class="note">${esc(plan.note)} 점선 칸은 아직 확정되지 않은 자리입니다.</p>`;
  $("#main").innerHTML = html;
}

function weekNav(){
  const d = D();
  if (L().sched !== "week" || !d.week) return "";
  const end = new Date(d.week); end.setDate(end.getDate() + 6);
  const thisWeek = weekStart(new Date()).getTime() === d.week.getTime();
  return `<div class="weeknav"><button class="btn" data-week="-1">◀ 이전 주</button><span class="rng">${mdLabel(d.week)} – ${mdLabel(end)}</span>
    <button class="btn" data-week="1">다음 주 ▶</button><button class="btn" data-week="0" ${thisWeek ? "disabled" : ""}>이번 주</button></div>`;
}
function renderMatches(){
  const d = D();
  const base = d.matches.filter(chipOk);
  const cnt = {ALL:base.length, pre:0, in:0, post:0};
  base.forEach(m => cnt[m.state] = (cnt[m.state] || 0) + 1);
  const list = S.mStatus === "ALL" ? base : base.filter(m => m.state === S.mStatus);
  const days = [];
  for (const m of list){ const k = dkey(m.date); if (!days.length || days[days.length - 1].k !== k) days.push({k, iso:m.date, ms:[]}); days[days.length - 1].ms.push(m); }
  const today = dkey(new Date().toISOString());
  const st = [["ALL","전체"],["pre","예정"],["in","진행 중"],["post","종료"]];
  $("#main").innerHTML = `<div class="bar">${weekNav()}${chipsBar() ? chipsBar() + '<span class="sep"></span>' : ""}
      <div class="chips">${st.map(([k, l]) => `<button class="chip ${S.mStatus === k ? "on" : ""}" data-mstatus="${k}">${l}<span class="n">${cnt[k] || 0}</span></button>`).join("")}</div></div>
    ${days.length ? days.map((x, i) => `<div class="day" data-day="${x.k}"><h4>${dayLabel(x.iso)}${x.k === today ? '<span class="today">오늘</span>' : ""}</h4>
      <div class="mlist">${x.ms.map(m => matchCard(m)).join("")}</div></div>${i === 1 || (i === 0 && days.length === 1) ? adSlot("matches") : ""}`).join("") : `<div class="card empty">${L().sched === "week" ? "이 주에는 경기가 없습니다. 이전 주·다음 주를 눌러 보세요." : "해당하는 경기가 없습니다."}</div>`}
    <p class="note">시간은 이 컴퓨터의 시간대 기준입니다. 경기를 누르면 라인업·기록, 두 팀 비교, 최근 5경기, 맞대결을 볼 수 있습니다.</p>`;
  if (!d.scrolled){
    d.scrolled = true;
    const target = days.find(x => x.ms.some(m => m.state !== "post"));
    if (target){ document.querySelector(`[data-day="${target.k}"]`)?.scrollIntoView({block:"start"}); window.scrollBy(0, -12); }
  }
}
// ---------------------------------------------------------------- 스크롤하면 위에 따라오는 얇은 메뉴 (로고·홈/리그/My/커뮤니티 + 리그 화면이면 순위표/일정/팀 분석/LIVE)
// 원래 머리글은 고정하지 않음(소유자 요청) → 메뉴가 화면 밖으로 나가면 이 줄만 보임. 버튼은 같은 data-gnav/data-tab이라 누르면 똑같이 동작
let SBAR = null;
function syncSbar(){
  if (SBAR && document.activeElement && document.activeElement.id === "sblgSel") return;  // 리그 고르는 중엔 다시 그리지 않음
  if (!SBAR){
    SBAR = document.createElement("div"); SBAR.id = "sbar"; document.body.appendChild(SBAR);
    SBAR.addEventListener("change", e => { if (e.target.id === "sblgSel"){ const v = e.target.value; if (!LG_TABS.includes(S.tab)) S.tab = S.lastLgTab || "matches"; window.scrollTo(0, 0); setLeague(v); } });
    SBAR.addEventListener("click", e => { if (e.target.closest(".sbrand")){ e.preventDefault(); document.querySelector('#gnav [data-gnav="home"]')?.click(); } });
    window.addEventListener("scroll", sbarShow, {passive:true}); window.addEventListener("resize", sbarShow);
    const mo = new MutationObserver(() => syncSbar());  // 배지 숫자·선택 표시가 바뀌면 따라 바꿈
    ["gnav", "tabs", "lgbar"].forEach(id => { const el = document.getElementById(id); if (el) mo.observe(el, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:["class", "hidden"]}); });
  }
  const strip = el => el.innerHTML.replace(/\sid="[^"]*"/g, "");
  const tabs = document.getElementById("tabs");
  SBAR.innerHTML = `<div class="sbin"><div class="sbtop"><a class="sbrand" href="./" aria-label="홈으로"><img src="icons/favicon-64.png" alt="" width="22" height="22"><span>SPORTS <b>LIVE!</b></span></a>
    <nav class="gnav sbg">${strip(document.getElementById("gnav"))}</nav></div>${tabs && !tabs.hidden ? `<div class="sbtrow"><nav class="tabs sbt">${strip(tabs)}</nav>${sbarLgSel()}</div>` : ""}</div>`;
  sbarShow();
}
// 따라오는 줄 오른쪽: 리그 바로 바꾸기 (종목별 묶음, ● = 진행 중 경기 있음)
function sbarLgSel(){
  const live = new Set(IDX.list.filter(x => x.m.state === "in").map(x => x.lg));
  return `<label class="sblg" title="리그 바꾸기"><span class="mk" style="background:${L().color}">${esc(L().mark)}</span><select id="sblgSel" aria-label="리그 선택">${SPORT_GROUPS.map(g => `<optgroup label="${esc(g.label)}">${g.keys.filter(k => LEAGUES[k] && !LEAGUES[k].disabled).map(k => `<option value="${k}"${k === S.lg ? " selected" : ""}>${live.has(k) ? "● " : ""}${esc(LEAGUES[k].short || LEAGUES[k].name)}</option>`).join("")}</optgroup>`).join("")}</select></label>`;
}
function sbarShow(){
  if (!SBAR) return;
  const tabs = document.getElementById("tabs"), ref = tabs && !tabs.hidden ? tabs : document.getElementById("gnav");
  const on = !!ref && ref.getBoundingClientRect().bottom < 0;
  SBAR.classList.toggle("show", on);
  document.documentElement.style.scrollPaddingTop = on ? (SBAR.offsetHeight + 8) + "px" : "";
}
// ---------------------------------------------------------------- 리그 버튼·종목 버튼에 ● 빨간 점 = 지금 진행 중인 경기 있음 (전체 리그 목록 IDX 기준, 1분마다)
function lgLiveDots(){
  const paint = () => {
    const live = new Set(IDX.list.filter(x => x.m.state === "in").map(x => x.lg));
    document.querySelectorAll("#lgbar .lgc[data-lg]").forEach(b => b.classList.toggle("haslive", live.has(b.dataset.lg)));
    document.querySelectorAll("#lgbar [data-sgk]").forEach(b => b.classList.toggle("haslive", b.dataset.sgk.split(",").some(k => live.has(k))));
  };
  paint();
  if (Date.now() - IDX.t > 60000) loadIndex().then(paint).catch(() => {});
}
setInterval(() => { if (!document.hidden && LG_TABS.includes(S.tab)) lgLiveDots(); }, 60000);
document.addEventListener("click", e => { if (e.target.closest("[data-homeretry]")){ IDX.fail = false; IDX.p = null; renderHome(); } });
// ---------------------------------------------------------------- 떠 있는 버튼: ▲ 맨 위로(모든 화면, 300px 넘게 내리면) · 📅 오늘(경기 일정만)
function updateFab(){
  let f = document.getElementById("fab");
  if (!f){
    f = document.createElement("div"); f.id = "fab";
    f.innerHTML = `<button class="fbtn" id="fabTop" title="맨 위로" aria-label="맨 위로">▲<span>맨 위</span></button><button class="fbtn" id="fabToday" title="오늘 경기로" aria-label="오늘 경기로">📅<span>오늘</span></button>`;
    document.body.appendChild(f);
    f.querySelector("#fabTop").onclick = () => window.scrollTo({top:0, behavior:"smooth"});
    f.querySelector("#fabToday").onclick = goToday;
    window.addEventListener("scroll", () => f.classList.toggle("scrolled", window.scrollY > 300), {passive:true});
  }
  f.hidden = false;
  f.querySelector("#fabToday").hidden = !(S.tab === "matches" && !L().disabled) || !!S.season;  // 지난 시즌 보기 중엔 '오늘'이 없음
  f.classList.toggle("scrolled", window.scrollY > 300);
}
async function goToday(){
  const d = D();
  if (L().sched === "week" && d.week && weekStart(new Date()).getTime() !== new Date(d.week).getTime()) await moveWeek(0);
  const today = dkey(new Date().toISOString());
  const find = () => [...document.querySelectorAll("#main .day[data-day]")].find(x => x.dataset.day >= today);
  // 이번 주에 남은 경기가 없으면(A매치 휴식기 등) 다음 경기가 있는 주까지 최대 4주 넘겨 봄
  let el = find();
  for (let i = 0; !el && L().sched === "week" && i < 4; i++){ await moveWeek(1); el = find(); }
  if (!el){ const days = [...document.querySelectorAll("#main .day[data-day]")]; el = days[days.length - 1]; }
  if (!el){ toast("가까운 경기 일정이 없습니다"); return; }
  window.scrollTo({top:el.getBoundingClientRect().top + window.scrollY - 12, behavior:"smooth"});
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  if (el.dataset.day !== today) toast("오늘은 경기가 없어 가장 가까운 경기일로 이동했습니다");
}
async function moveWeek(dir){
  const d = D(), lg = S.lg;
  if (dir === 0) d.week = weekStart(new Date());
  else { const w = new Date(d.week); w.setDate(w.getDate() + 7 * dir); d.week = w; }
  $("#main").querySelectorAll(".day,.empty").forEach(e => e.style.opacity = .4);
  try { d.matches = await loadWeek(lg, d.week); } catch (e) { d.matches = []; }
  if (S.lg === lg && S.tab === "matches"){ d.scrolled = true; renderMatches(); }
}

function renderTeams(){
  const d = D();
  if (L().nostand){
    // 순위표가 없는 대회: 이번 주 경기에 나오는 팀 (FIFA 랭킹 순)
    const tm = new Map(); for (const m of d.matches) for (const t of [m.home, m.away]) if (t && !tm.has(t.id)) tm.set(t.id, t);
    const list = [...tm.values()].sort((a, b) => (fifaOf(a.name)?.rank || 999) - (fifaOf(b.name)?.rank || 999));
    $("#main").innerHTML = list.length ? `<div class="lsec"><h3>이번 주 경기 팀 <small class="muted">FIFA 랭킹 순 · 다른 주는 경기 일정에서 주를 바꾸세요</small></h3><div class="tgrid">${list.map(t => `
      <button class="tbtn" data-team="${t.id}">${logo(t.logo, "mid")}<span><b>${esc(ko(t.name))}</b><div class="meta">${fifaOf(t.name) ? `FIFA ${fifaOf(t.name).rank}위` : "FIFA 랭킹 없음"}</div></span></button>`).join("")}</div></div>`
      : '<div class="card empty">이 주에는 경기가 없습니다. 경기 일정에서 다른 주로 이동해 보세요.</div>';
    return;
  }
  const groups = d.groups.filter(g => !isNL(S.lg) || S.chip === "ALL" || g.letter === S.chip);
  const meta = r => L().sport === "soccer" ? `${r.rank}위 · 승점 ${r.pts}${L().national && fifaOf(r.name) ? ` · FIFA ${fifaOf(r.name).rank}위` : ""}` : `${r.rank}위 · ${r.w}승 ${r.l}패`;
  $("#main").innerHTML = (chipsBar() ? `<div class="bar">${chipsBar()}</div>` : "") + groups.map(g => `
    <div class="lsec"><h3>${esc(g.label)}</h3><div class="tgrid">${g.rows.map(r => `
      <button class="tbtn" data-team="${r.id}">${logo(r.logo, "mid")}<span><b>${esc(ko(r.name))}</b><div class="meta">${meta(r)}</div></span></button>`).join("")}
    </div></div>`).join("");
}
