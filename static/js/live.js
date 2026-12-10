// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// live.js — LIVE 탭 (자동 갱신)

// ================================================================ LIVE 탭 (자동 갱신)
const LV = {};            // 리그별 실시간 데이터 {events, raw, t, err, loading}
const LIVE_FAST = 30000;  // 경기 중 갱신 간격 (ESPN이 요청 많으면 막아서 20초 → 30초)
const LIVE_SLOW = 60000;  // 진행 중 경기가 없을 때

function liveCount(lg = S.lg){
  const lv = LV[lg];
  const list = lv && lv.t ? lv.events : D(lg).matches;
  return list.filter(m => m.state === "in").length;
}
function updateLiveBadge(){
  const n = L().disabled ? 0 : liveCount();
  const b = document.querySelector("#tabs .tab-live");
  if (!b) return;
  b.classList.toggle("has", n > 0);
  $("#lcnt").textContent = n ? String(n) : "";
}

async function loadLive(lg){
  const Lg = LEAGUES[lg], base = `site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard`;
  // ESPN 기준 '오늘' + 이 기기 날짜 기준 오늘 (한국은 미국보다 하루 빠름)
  const paths = [base, `${base}?dates=${ymd(new Date())}`];
  const lists = await Promise.all(paths.map(p => espn(p, 0).then(j => j.events || []).catch(() => null)));
  if (lists.every(x => x === null)) throw new Error("데이터를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.");
  const raw = {};
  for (const e of lists.filter(Boolean).flat()) raw[String(e.id)] = e;
  const events = dedupe(Object.values(raw));
  // 다른 탭(경기 일정 등)도 같은 점수를 보도록 반영
  const d = D(lg);
  for (const m of events){
    const i = d.matches.findIndex(x => x.id === m.id);
    if (i >= 0) d.matches[i] = m;
  }
  // 진행 중인 경기 배당 (경기 상세 데이터에 들어 있음, 2분마다만 새로 받기)
  const odds = {};
  // + 문자중계(카드 위 초록 글씨)용 플레이 기록: 진행 중 경기는 15초마다 새로
  await withTimeout(Promise.all(events.filter(m => m.state === "in").map(m =>
    espn(summaryPath(lg, m.id), 15).then(async s => { odds[m.id] = pickOdds(s);
      if (Lg.sport !== "soccer") await withTimeout(lookupPlayers(playerNames(s), OCC[Lg.sport]), 2500);
      PBP[lg + "|" + m.id] = pbpBuild(lg, m, s); }).catch(() => {}))), 6000);
  if (Lg.sport === "soccer"){
    const names = [];
    for (const e of Object.values(raw)) for (const x of ((e.competitions || [{}])[0].details || [])) for (const a of x.athletesInvolved || []) names.push(a.displayName);
    if (names.length) await withTimeout(lookupPlayers([...new Set(names)], OCC.soccer), 3000);
  }
  return {events, raw, odds};
}

async function refreshLive(){
  const lg = S.lg;
  if (L().disabled) return;
  const lv = LV[lg] || (LV[lg] = {events:[], raw:{}, t:0, prev:{}});
  if (lv.loading) return;
  if (document.hidden && lv.t){ scheduleLive(); return; }  // 화면이 꺼져 있으면 쉬기
  lv.loading = true;
  try {
    const r = await loadLive(lg);
    lv.prev = Object.fromEntries(lv.events.map(m => [m.id, [m.home.score, m.away.score]]));
    lv.events = r.events; lv.raw = r.raw; lv.odds = {...(lv.odds || {}), ...r.odds}; lv.t = Date.now(); lv.err = null;
  } catch (e) { lv.err = e.message; if (!lv.t) lv.t = -1; }
  finally { lv.loading = false; }
  if (S.lg === lg){
    updateLiveBadge();
    if (S.tab === "live") renderLive(true);
    updateModalScore();
  }
  scheduleLive();
}
function scheduleLive(){
  clearTimeout(S.livePoll);
  if (S.tab !== "live" || L().disabled) return;
  const lv = LV[S.lg], now = Date.now();
  const busy = lv && lv.events.some(m => m.state === "in" || (m.state === "pre" && new Date(m.date) - now < 15 * 60000 && new Date(m.date) - now > -3 * 3600000));
  S.livePoll = setTimeout(refreshLive, busy ? LIVE_FAST : LIVE_SLOW);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && S.tab === "live" && LV[S.lg] && Date.now() - LV[S.lg].t > 10000) refreshLive();
});

// 경기 상세 창이 열려 있으면 점수만 바꿔 줌
function updateModalScore(){
  if (!modal.open || !S.modalMatch) return;
  const m = (LV[S.lg] || {events:[]}).events.find(x => x.id === S.modalMatch);
  const sc = document.querySelector("#mbody .mh .sc");
  if (!m || !sc || m.state === "pre") return;
  sc.textContent = `${m.home.score ?? "-"} : ${m.away.score ?? "-"}`;
  const w = document.querySelector("#mbody .mh .when .live");
  if (w) w.textContent = "● " + (m.state === "in" ? liveText(m) : "경기 종료");
}

// 축구 득점·퇴장 [홈[], 원정[]]
function soccerEvents(m, comp){
  const cols = [[], []];
  for (const x of comp.details || []){
    const id = String((x.team || {}).id), s = id === m.home.id ? 0 : id === m.away.id ? 1 : -1;
    if (s < 0) continue;
    const who = (x.athletesInvolved || [])[0], nm = who ? koShort(who.displayName, OCC.soccer) : "", t = (x.clock || {}).displayValue || "";
    if (x.scoringPlay) cols[s].push(`⚽${esc(nm)} ${esc(t)}${x.penaltyKick ? "(PK)" : ""}${x.ownGoal ? "(자책)" : ""}`);
    else if (x.redCard) cols[s].push(`🟥${esc(nm)} ${esc(t)}`);
  }
  return cols;
}
// 배당 한 줄 요약 (LIVE 카드용)
function oddsLine(m, o, sp = L().sport){
  if (!o) return "";
  const soccer = sp === "soccer", ho = o.homeTeamOdds || {}, ao = o.awayTeamOdds || {};
  const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0;
  const live = m.state !== "pre";
  const td = (txt, hit) => `<td class="${hit && live ? "hit" : ""}">${txt}</td>`;
  const rows = [];
  if (ho.moneyLine != null || ao.moneyLine != null)
    rows.push(`<tr><th>${soccer ? "승무패" : "승패"}</th><td class="ln">-</td>${td(fOdds(ho.moneyLine), hs > as)}${soccer ? td(fOdds((o.drawOdds || {}).moneyLine), hs === as) : ""}${td(fOdds(ao.moneyLine), hs < as)}</tr>`);
  if (o.spread != null && !isNaN(Number(o.spread))){
    const adj = hs + Number(o.spread) - as;
    rows.push(`<tr><th>핸디</th><td class="ln">홈 ${sgn(o.spread)}</td>${td(fOdds(ho.spreadOdds), adj > 0)}${soccer ? "<td></td>" : ""}${td(fOdds(ao.spreadOdds), adj < 0)}</tr>`);
  }
  if (o.overUnder != null && !isNaN(Number(o.overUnder))){
    const line = Number(o.overUnder), tot = hs + as;
    rows.push(`<tr><th>언오버</th><td class="ln">${line}</td>${td(`<small>오버</small> ${fOdds(o.overOdds)}`, tot > line)}${soccer ? "<td></td>" : ""}${td(`<small>언더</small> ${fOdds(o.underOdds)}`, tot < line)}</tr>`);
  }
  if (!rows.length) return "";
  return `<table class="otab"><thead><tr><th></th><th>기준</th><th>홈</th>${soccer ? "<th>무</th>" : ""}<th>원정</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

// ctx: {lg, raw, odds, prev, my} — My 경기 탭에서는 다른 리그 경기도 그림
function liveCard(m, ctx){
  if (!ctx || typeof ctx !== "object"){ const lv = LV[S.lg]; ctx = {lg:S.lg, raw:lv.raw, odds:lv.odds || {}, prev:lv.prev || {}}; }
  const Lg = LEAGUES[ctx.lg], sp = Lg.sport;
  const e = ctx.raw[m.id], comp = (e && (e.competitions || [{}])[0]) || {};
  const prev = (ctx.prev || {})[m.id];
  const up = [prev && prev[0] !== m.home.score, prev && prev[1] !== m.away.score];
  const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0;
  const cOf = side => (comp.competitors || []).find(c => c.homeAway === side) || {};
  const ev = sp === "soccer" ? soccerEvents(m, comp) : [[], []];
  const qs = side => sp === "basketball" ? (cOf(side).linescores || []).map(x => x.value) : [];
  // 좁은 화면에서는 NBA·MLB 팀을 애칭만 (골든스테이트 워리어스 → 워리어스)
  const nm = t => { const full = ko(t.name), parts = full.split(" ");
    return sp !== "soccer" && parts.length > 1 ? `<span class="fulln">${esc(full)}</span><span class="shortn">${esc(parts[parts.length - 1])}</span>` : esc(full); };
  const fin = m.state === "post", pre = m.state === "pre";
  const team = (t, side, i) => {
    const q = qs(side), lead = !pre && (i === 0 ? hs > as : as > hs);
    const win = fin && lead ? `<em class="wbadge">승</em>` : "";
    const sub = [ ev[i].length ? `<small>${ev[i].join(" ")}</small>` : ""].join("");
    return `<div class="lt ${i ? "away" : "home"} ${lead || pre ? "lead" : ""}">
      <div class="nmrow">${i ? logo(t.logo) : win}<span class="nm">${nm(t)}</span>${i ? win : logo(t.logo)}</div>${sub}</div>`;
  };
  let extra = "";
  // 쿼터(농구)·이닝(야구)별 점수표
  if (!pre && sp !== "soccer"){
    const row = (t, side) => { const c = cOf(side); return {name:t.name, logo:t.logo, ls:(c.linescores || []).map(x => x.value), total:side === "home" ? hs : as, hits:c.hits, errors:c.errors}; };
    const rs = [row(m.home, "home"), row(m.away, "away")];
    if (rs.some(r => r.ls.length)) extra += periodTable(sp, rs, m.state === "in", m.period, true);
  }
  if (sp === "baseball" && comp.situation && m.state === "in"){
    const s = comp.situation;
    const dia = `<span class="dia"><i class="${s.onSecond ? "on" : ""}" style="left:10px;top:0"></i><i class="${s.onThird ? "on" : ""}" style="left:2px;top:8px"></i><i class="${s.onFirst ? "on" : ""}" style="left:18px;top:8px"></i></span>`;
    const outs = `<span class="outs">아웃${[0, 1, 2].map(i => `<i class="${i < (s.outs || 0) ? "on" : ""}"></i>`).join("")}</span>`;
    const bat = s.batter?.athlete?.shortName, pit = s.pitcher?.athlete?.shortName;
    extra = `<div class="lx">${dia}${outs}${s.balls != null ? `<span>B-S ${s.balls}-${s.strikes}</span>` : ""}${bat ? `<span>타자 ${esc(bat)}</span>` : ""}${pit ? `<span>투수 ${esc(pit)}</span>` : ""}</div>`;
  }
  const sum = sp === "soccer" || pre ? "" : `<span class="ltot">합 ${hs + as}</span>`;
  const center = pre
    ? `<div class="lsc"><b style="font-size:.8em">${timeOnly(m.date)}</b></div><div class="lclk muted">${esc(new Date(m.date).toLocaleDateString("ko-KR", {month:"numeric", day:"numeric", weekday:"short"}))} 예정</div>`
    : `<div class="lsc"><b class="${up[0] ? "up" : ""}">${hs}</b><span>:</span><b class="${up[1] ? "up" : ""}">${as}</b>${sum}</div>
        <div class="lclk ${fin ? "muted" : "live"}">${fin ? "경기 종료" : "● " + esc(liveText(m, sp))}</div>`;
  const head = ctx.my ? `<div class="myhd">${pickBtn(ctx.lg, m.id, true, ctx.grp)}<span class="mk" style="background:${Lg.color}">${Lg.mark}</span>${Lg.short !== Lg.mark ? esc(Lg.short) : ""}</div>` : pickBtn(ctx.lg, m.id);
  const open = ctx.my ? `data-mymatch="${ctx.lg}|${m.id}"` : `data-match="${m.id}"`;
  return `<div class="lcard ${fin ? "fin" : pre ? "pre" : ""} ${up[0] || up[1] ? "flash" : ""}" ${open} role="button" tabindex="0">
    ${head}
    ${pbpTicker(ctx.lg, m)}
    <div class="lmain">
      ${team(m.home, "home", 0)}
      <div class="lc">${center}</div>
      ${team(m.away, "away", 1)}
    </div>
    ${extra}${oddsLine(m, (ctx.odds || {})[m.id], sp)}</div>`;
}

function renderLive(fromRefresh){
  const lv = LV[S.lg];
  if (!lv || !lv.t){
    $("#main").innerHTML = '<div class="loading">실시간 경기를 불러오는 중…</div>';
    refreshLive();
    return;
  }
  if (!fromRefresh && Date.now() - lv.t > 15000) refreshLive();  // 탭을 다시 열면 바로 새로 받기
  else if (!fromRefresh) scheduleLive();
  const now = Date.now(), evs = lv.events.filter(chipOk);
  const live = evs.filter(m => m.state === "in");
  const soon = evs.filter(m => m.state === "pre" && new Date(m.date) - now < 24 * 3600000 && new Date(m.date) - now > -3 * 3600000);
  const done = evs.filter(m => m.state === "post" && now - new Date(m.date) < 30 * 3600000).reverse();
  const upd = lv.t > 0 ? new Date(lv.t).toLocaleTimeString("ko-KR", {hour:"2-digit", minute:"2-digit", second:"2-digit"}) : "-";
  const sec = live.length ? LIVE_FAST / 1000 : LIVE_SLOW / 1000;
  let html = chipsBar() + `<div class="live-bar"><h2><span class="ldot"></span><span class="live">LIVE</span> 진행 중인 경기 <span class="muted" style="font-size:14px">${live.length}경기</span></h2>
    <span class="auto"><i></i>${sec}초마다 자동 업데이트 · ${upd}</span></div>`;
  if (lv.err) html += `<div class="card empty" style="margin-bottom:10px">업데이트 실패: ${esc(lv.err)} · 잠시 후 다시 시도합니다.</div>`;
  const hasOdds = live.some(m => (lv.odds || {})[m.id]);
  html += live.length ? `<div class="lgrid">${live.map(liveCard).join("")}</div>${hasOdds ? `<div class="muted" style="font-size:11px;margin:-12px 0 16px;text-align:right">배당: DraftKings 경기 전 기준 · 소수점 · 프로토와 다를 수 있음 · 초록색은 현재 점수 기준 맞는 쪽</div>` : ""}`
    : `<div class="card live-empty" style="margin-bottom:18px"><b>지금 진행 중인 경기가 없습니다</b><span class="muted">경기가 시작되면 이 화면에 점수가 자동으로 나타납니다.</span></div>`;
  const list = (title, ms) => {
    if (!ms.length) return "";
    let last = "", body = "";
    for (const m of ms){
      const k = dkey(m.date);
      if (k !== last){ body += `<div class="muted" style="font-size:12px;margin:4px 0 0 2px;grid-column:1/-1">${esc(dayLabel(m.date))}</div>`; last = k; }
      body += matchCard(m, true);
    }
    return `<div class="strip-h"><h3>${title}</h3><span class="muted">${ms.length}경기</span></div>
      <div class="lmini">${body}</div>`;
  };
  html += list("곧 시작하는 경기", soon);
  if (!live.length && !soon.length) html += nextStrip();  // 오늘 경기가 없으면 다음 경기 일정
  html += list("최근 끝난 경기", done);
  $("#main").innerHTML = html;
}
