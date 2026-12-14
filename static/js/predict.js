// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// predict.js — 오늘의 빅매치 · 나의 예측 · 예측 랭킹

// ================================================================ 🔥 오늘의 빅매치 (상위권 맞대결 · 선두 경쟁 · FIFA 상위 · 고승률 팀끼리)
const BIG = {day:"", list:null, loading:false};
async function loadBig(){
  const today = dkey(new Date().toISOString());
  if (BIG.day === today && (BIG.list || BIG.loading)) return;
  BIG.day = today; BIG.loading = true;
  const games = IDX.list.filter(x => dkey(x.m.date) === today && x.m.state !== "post");
  const lgs = [...new Set(games.map(x => x.lg))];
  if (lgs.some(lg => LEAGUES[lg].national)) await withTimeout(loadFifa(), 3000);
  const ranks = {};
  await Promise.all(lgs.filter(lg => !LEAGUES[lg].national).map(async lg => {
    try { const st = await loadStandings(lg); const r = {}; for (const g of st.groups) for (const row of g.rows) r[row.id] = {...row, n:g.rows.length}; ranks[lg] = r; } catch {}
  }));
  const out = [];
  for (const x of games){
    const Lg = LEAGUES[x.lg], sp = Lg.sport;
    if (Lg.national){
      const a = fifaOf(x.m.home.name), b = fifaOf(x.m.away.name);
      if (a && b && a.rank <= 40 && b.rank <= 40) out.push({...x, sc:100 - a.rank - b.rank, why:`FIFA ${a.rank}위 vs ${b.rank}위`});
      continue;
    }
    const R = ranks[x.lg] || {}, a = R[x.m.home.id], b = R[x.m.away.id];
    if (!a || !b || (!a.p && !a.w && !a.l)) continue;
    if (sp === "soccer"){
      const top = Math.max(4, Math.round(a.n / 3));
      if (a.rank <= top && b.rank <= top) out.push({...x, sc:90 - (a.rank + b.rank) * 3, why:`${a.rank}위 vs ${b.rank}위 ${Math.min(a.rank, b.rank) <= 2 && Math.abs(a.rank - b.rank) <= 2 ? "선두 경쟁" : "상위권 맞대결"}`});
    } else if (a.wp >= .58 && b.wp >= .58) out.push({...x, sc:(a.wp + b.wp) * 50, why:`승률 ${a.pct} vs ${b.pct} 강팀 맞대결`});
  }
  BIG.list = out.sort((p, q) => q.sc - p.sc).slice(0, 5);
  BIG.loading = false;
  if (S.tab === "home") renderHome(true);
}

// ================================================================ 🎯 오늘 나의 예측 (재미용) — My 경기에서 승패·언오버를 고르고 적중률을 홈에 표시
const BETLOG_KEY = "betLog.v1";
let BETLOG = lsJson(BETLOG_KEY, []);  // [{k, lg, date, home, away, res, ou, line, rHit, oHit}]
const saveBet = () => { lsSet(BETLOG_KEY, JSON.stringify(BETLOG.slice(-500))); try { syncDirty(); } catch {} };
function setBet(sk, field, val){
  const p = PICKS.find(x => pk(x) === sk); if (!p) return;
  const k = p.lg + "|" + p.id;  // 경기 정보·배당·적중 기록은 경기 단위
  // 베팅내역을 경기 뒤에 올릴 수도 있어서, 경기 중·끝난 뒤에도 내 픽을 고르고 바꿀 수 있음 (2026-12-01 소유자 요청 · 랭킹 등록은 시작 전만)
  p.bet = p.bet || {};
  p.bet[field] = p.bet[field] === val ? null : val;
  if (field === "ou") p.bet.line = p.bet.ou ? (p.bet.ouLine ?? Number((MY.odds[k] || {}).overUnder)) : null;
  if (field === "hc") p.bet.hcl = p.bet.hc ? (p.bet.hcLine ?? Number((MY.odds[k] || {}).spread)) : null;
  savePicks();
  if (field === "res") predPush(p);
  const i = BETLOG.findIndex(b => b.k === k);
  betLogSync(p);
}
// 이 경기 예측을 적중 기록(BETLOG)에 반영 · 기준점을 바꾸면 다시 채점
function betLogSync(p){
  const k = p.lg + "|" + p.id, b = p.bet || {}, i = BETLOG.findIndex(x => x.k === k);
  if (!b.res && !b.ou && !b.hc){ if (i >= 0) BETLOG.splice(i, 1); }
  else { const e = {k, lg:p.lg, date:p.date, home:p.home, away:p.away, res:b.res || null, ou:b.ou || null, line:b.line ?? null, hc:b.hc || null, hcl:b.hcl ?? null, rHit:null, oHit:null, hHit:null}; if (i >= 0) BETLOG[i] = e; else BETLOG.push(e); }
  saveBet();
}
// ✎ 기준점 직접 넣기 (사이트마다 언오버·핸디 기준이 다름) — 칸을 누르면 그 자리에서 입력, Enter·밖 누르기 = 저장, Esc = 취소, 비우면 ESPN
function applyMyLine(p, f, v){
  p.bet = p.bet || {};
  const t = String(v ?? "").trim(), n = parseFloat(t.replace(",", ".").replace("−", "-"));
  if (t === "") { if (f === "ou") delete p.bet.ouLine; else delete p.bet.hcLine; }
  else if (!isFinite(n)) { toast("숫자로 넣어 주세요 (예: 2.5, -1.5)"); return false; }
  else if (f === "ou") p.bet.ouLine = n; else p.bet.hcLine = n;
  const k = p.lg + "|" + p.id, o = MY.odds[k] || {};
  if (f === "ou" && p.bet.ou) p.bet.line = p.bet.ouLine ?? Number(o.overUnder);
  if (f === "hc" && p.bet.hc) p.bet.hcl = p.bet.hcLine ?? Number(o.spread);
  savePicks(); betLogSync(p); gradeBets();
  return true;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-myline]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const [lg, id, grp, f] = b.dataset.myline.split("|"), p = PICKS.find(x => x.lg === lg && x.id === id && String(x.grp) === grp); if (!p) return;
  if (f === "hc" || f === "res" || f === "ou") return grpEdit(b, p, f);
  const cur = f === "ou" ? p.bet?.ouLine : p.bet?.hcLine, shown = b.firstChild?.textContent?.trim();
  const inp = document.createElement("input");
  inp.className = "lninp"; inp.inputMode = "decimal"; inp.enterKeyHint = "done"; inp.autocomplete = "off";
  inp.value = cur ?? (shown && shown !== "-" ? shown.replace(/^\+/, "") : "");
  inp.placeholder = f === "ou" ? "예 2.5" : "홈 -1.5";
  inp.title = f === "ou" ? "언오버 기준 (Enter 저장 · Esc 취소 · 비우면 ESPN)" : "핸디 기준, 홈팀 기준 (Enter 저장 · Esc 취소 · 비우면 ESPN)";
  b.replaceWith(inp); inp.focus(); inp.select();
  let done = false;
  const finish = save => { if (done) return; done = true;
    if (save && inp.value.trim() !== String(cur ?? (shown || "").replace(/^\+/, "")) && applyMyLine(p, f, inp.value)) toast(inp.value.trim() === "" ? "ESPN 기준으로 돌렸습니다" : `${f === "ou" ? "언오버" : "핸디"} 기준 ${inp.value.trim()} 로 판단합니다`);
    if (document.activeElement === inp) inp.blur();
    renderMy(true); };
  inp.addEventListener("keydown", ev => { if (ev.key === "Enter"){ ev.preventDefault(); finish(true); } else if (ev.key === "Escape"){ ev.preventDefault(); finish(false); } });
  inp.addEventListener("blur", () => finish(true));
  ["click", "mousedown", "pointerdown"].forEach(t => inp.addEventListener(t, ev => ev.stopPropagation()));
}, true);
// 내가 넣은 배당 (✎ 또는 캡처) {res:{home,draw,away}, ou:{over,under}, hc:{home,draw,away}} · 예전 hcOdds도 읽음
function myOdds(bet){ const o = (bet && bet.odds) || {}; return {res:o.res || {}, ou:o.ou || {}, hc:o.hc || (bet && bet.hcOdds) || {}}; }
function setMyOdds(p, f, v, n){
  p.bet = p.bet || {}; const all = {...myOdds(p.bet)}; delete p.bet.hcOdds;
  const g = {...all[f]}; if (n != null && isFinite(n) && n > 1) g[v] = Math.round(n * 100) / 100; else delete g[v]; all[f] = g;
  for (const k of Object.keys(all)) if (!Object.keys(all[k]).length) delete all[k];
  if (Object.keys(all).length) p.bet.odds = all; else delete p.bet.odds;
}
// ✎ 기준 칸(승무패는 ✎ 칸)을 누르면 같은 줄의 그 묶음 기준·배당이 한꺼번에 입력칸으로 바뀜 (Tab 이동 · Enter·밖 누르기 = 저장 · Esc = 취소 · 비우면 ESPN)
function grpEdit(b, p, f){
  const tr = b.closest("tr"); if (!tr) return;
  const num = s => { const n = parseFloat(String(s ?? "").trim().replace(",", ".").replace("−", "-")); return isFinite(n) ? n : null; };
  const mk = (val, ph, title) => { const i = document.createElement("input"); i.className = "lninp hcinp"; i.inputMode = "decimal"; i.enterKeyHint = "done"; i.autocomplete = "off"; i.value = val; i.placeholder = ph; i.title = title; return i; };
  const fields = [];
  let lineIn = null;
  if (f !== "res"){
    const shownLine = (b.firstChild?.textContent || "").trim().replace(/^\+/, "");
    lineIn = mk((f === "ou" ? p.bet?.ouLine : p.bet?.hcLine) ?? (shownLine === "-" ? "" : shownLine), f === "ou" ? "예 2.5" : "홈 -1", f === "ou" ? "언오버 기준 (비우면 ESPN)" : "핸디 기준, 홈팀 기준 (비우면 ESPN)");
    fields.push(["line", lineIn, lineIn.value]); b.replaceWith(lineIn);
  } else b.style.visibility = "hidden";
  const NM = {home:f === "hc" ? "핸승" : "승", draw:f === "hc" ? "핸무" : "무", away:f === "hc" ? "핸패" : "패", over:"오버", under:"언더"};
  const uo = myOdds(p.bet)[f];
  for (const td of tr.querySelectorAll(`td[data-oc^="${f}:"]`)){
    const v = td.dataset.oc.split(":")[1], shown = (td.querySelector(".ob")?.firstChild?.textContent || "").trim();
    const i = mk(uo[v] ?? (shown === "-" ? "" : shown), NM[v], NM[v] + " 배당 (비우면 ESPN)");
    td.replaceChildren(i); fields.push([v, i, i.value]);
  }
  if (!fields.length) return;
  fields[0][1].focus(); fields[0][1].select();
  let done = false;
  const finish = save => { if (done) return; done = true;
    if (save && fields.some(([, i, v0]) => i.value.trim() !== v0)){
      for (const [k, i, v0] of fields){ if (k === "line" || i.value.trim() === v0) continue; setMyOdds(p, f, k, num(i.value)); }
      if (lineIn && lineIn.value.trim() !== fields[0][2]) applyMyLine(p, f, lineIn.value); else savePicks();
      toast(`${f === "res" ? "승무패 배당" : f === "ou" ? "언오버 기준·배당" : "핸디 기준·배당"}을 저장했습니다`);
    }
    if (fields.some(([, i]) => document.activeElement === i)) document.activeElement.blur();
    renderMy(true); };
  for (const [, i] of fields){
    i.addEventListener("keydown", ev => { if (ev.key === "Enter"){ ev.preventDefault(); finish(true); } else if (ev.key === "Escape"){ ev.preventDefault(); finish(false); } });
    i.addEventListener("blur", () => setTimeout(() => { if (!fields.some(([, x]) => x === document.activeElement)) finish(true); }, 0));
    ["click", "mousedown", "pointerdown"].forEach(t => i.addEventListener(t, ev => ev.stopPropagation()));
  }
}
// 끝난 경기 채점
function gradeBets(){
  let ch = false;
  for (const b of BETLOG){
    if (b.done) continue;
    const [lg, id] = b.k.split("|"), m = MY.ev[b.k] || (IDX.list.find(x => x.lg === lg && x.m.id === id) || {}).m;
    if (!m || m.state !== "post") continue;
    const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0;
    let w = hs > as ? "home" : hs < as ? "away" : "draw";
    // 캡처로 담아 기준을 못 읽었으면 ESPN 기준으로 채점
    const oo = MY.odds[b.k] || {};
    if (b.ou && (b.line == null || isNaN(b.line)) && oo.overUnder != null && isFinite(+oo.overUnder)) b.line = +oo.overUnder;
    if (b.hc && (b.hcl == null || isNaN(b.hcl)) && oo.spread != null && isFinite(+oo.spread)) b.hcl = +oo.spread;
    if (w === "draw" && sportOf(lg) !== "soccer") w = m.home.winner ? "home" : m.away.winner ? "away" : "draw";
    if (b.res) b.rHit = b.res === w;
    if (b.ou && b.line != null && !isNaN(b.line)){ const t = hs + as; b.oHit = t === b.line ? null : (b.ou === "over") === (t > b.line); if (b.oHit === null) b.ou = null; }
    if (!b.res) b.rHit = null;
    if (b.hc && b.hcl != null && !isNaN(b.hcl)){ const adj = hs + Number(b.hcl) - as; b.hHit = b.hc === "draw" ? adj === 0 : adj !== 0 && (b.hc === "home") === (adj > 0); }  // 0 = 핸무(프로토: 홈·원정 픽은 미적중)
    b.done = true; ch = true;
  }
  if (ch) saveBet();
}
function betRow(it){
  const p = it.p, m = it.m, k = it.k, sk = it.sk; if (!m) return "";
  const sp = sportOf(p.lg), bet = p.bet || {}, pre = m.state === "pre", post = m.state === "post";
  const o = MY.odds[k] || {}, ho = o.homeTeamOdds || {}, ao = o.awayTeamOdds || {};
  const nm = t => { const s = ko(t.name).split(" "); return sp === "soccer" ? ko(t.name) : s[s.length - 1]; };
  const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0;
  const actual = post ? (hs > as ? "home" : hs < as ? "away" : sp === "soccer" ? "draw" : m.home.winner ? "home" : "away") : null;
  const line = bet.ouLine ?? (pre ? Number(o.overUnder) : (bet.line ?? Number(o.overUnder)));
  const ouAct = post && line != null && !isNaN(line) && hs + as !== line ? (hs + as > line ? "over" : "under") : null;
  // 한 칸 = 선택지 이름 + 배당. 고른 칸은 파란색, 끝난 경기는 실제 결과 칸에 테두리 + 내 선택에 ✅/❌
  const cell = (f, v, lab, odd, act) => { const on = bet[f] === v, hit = post && act ? act === v : null;
    return `<button class="bcell ${on ? "on" : ""} ${act === v ? "act" : ""}" data-bet="${esc(pk(p))}|${f}|${v}">
      <span class="bn">${esc(lab)}</span>${odd && odd !== "-" ? `<small>${odd}</small>` : ""}${on && post ? `<em>${hit === true ? "✅" : hit === false ? "❌" : ""}</em>` : ""}</button>`; };
  const res = [["home", `${nm(m.home)} 승`, fOdds(ho.moneyLine)], ...(sp === "soccer" ? [["draw", "무승부", fOdds((o.drawOdds || {}).moneyLine)]] : []), ["away", `${nm(m.away)} 승`, fOdds(ao.moneyLine)]];
  const hasOU = line != null && !isNaN(line);
  return `<div class="betbox"><div class="bh"><b>🎯 내 예측</b><small>${pre ? "누르면 고르기 · 다시 누르면 취소" : m.state === "in" ? "경기 중에도 고르기 가능 · 끝나면 채점" : "끝난 뒤에도 고르기 가능 · 테두리 = 실제 결과"}</small></div>
    <div class="bgrid c${res.length}"><span class="bk">승패</span>${res.map(([v, l, od]) => cell("res", v, l, od, actual)).join("")}</div>
    ${hasOU ? `<div class="bgrid c2"><span class="bk">언오버<b>${line}</b></span>${cell("ou", "over", "오버", fOdds(o.overOdds), ouAct)}${cell("ou", "under", "언더", fOdds(o.underOdds), ouAct)}</div>` : ""}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-bet]"); if (!b || S.mySel) return;
  e.preventDefault(); e.stopPropagation();
  const [lg, id, g, f, v] = b.dataset.bet.split("|"); setBet(lg + "|" + id + "|" + g, f, v); renderMy(true);
}, true);
// ---------------------------------------------------------------- 🏆 모두 함께 예측 랭킹 (주간 적중왕, supabase_rank.sql)
// 승패 예측만 참가. 서버가 ESPN 결과로 직접 채점하고, 경기 시작 뒤 바꾼 예측은 무효
const RANK = {on:lsGet("rank.on", "") === "1", t:0, rows:null, off:false, busy:false};
// 랭킹 전용 비밀값 (게시판 비밀값과 별개 · 기기 연동으로 같은 사람으로 이어짐)
function rankSecret(){
  let v = lsGet("rank.sec", "");
  if (v.length < 32){ const a = new Uint8Array(20); crypto.getRandomValues(a); v = [...a].map(x => x.toString(16).padStart(2, "0")).join(""); lsSet("rank.sec", v); }
  return v;
}
function weekRange(){  // 월요일 0시(한국 시간) ~ 다음 월요일
  const k = new Date(Date.now() + 9 * 36e5), dow = (k.getUTCDay() + 6) % 7;
  const mon = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - dow) - 9 * 36e5;
  return [new Date(mon).toISOString(), new Date(mon + 7 * 864e5).toISOString()];
}
function predPush(p, quiet){
  if (!RANK.on || !sbOn() || !myNick() || RANK.off) return Promise.resolve();
  if (new Date(p.date) <= Date.now()) return Promise.resolve();
  const Lg = LEAGUES[p.lg];
  return rpc("pred_put", {p_secret:rankSecret(), p_nick:myNick(), p_sport:Lg.sport, p_slug:Lg.slug, p_event:String(p.id), p_pick:(p.bet || {}).res || null, p_kickoff:p.date})
    .catch(e => { if (/pred_put|404|PGRST202/.test(e.message)) RANK.off = true; else if (!quiet) toast("랭킹 저장 실패: " + e.message); });
}
async function rankJoin(){
  if (!sbOn()) return toast("서버가 아직 준비되지 않았습니다");
  if (!myNick()) return nickForm("rank");
  RANK.on = true; lsSet("rank.on", "1"); syncDirty?.();
  const pre = PICKS.filter(p => (p.bet || {}).res && new Date(p.date) > Date.now());
  await Promise.all(pre.map(p => predPush(p, true)));
  toast(`랭킹에 참가했습니다${pre.length ? ` · 예측 ${pre.length}개 등록` : ""}`); RANK.t = 0; if (S.tab === "home") renderHome(true);
}
function loadRank(){
  if (RANK.off || RANK.busy || !sbOn() || Date.now() - RANK.t < 60000) return;
  RANK.busy = true; const [f, to] = weekRange();
  rpc("pred_rank", {p_from:f, p_to:to, p_secret:RANK.on ? rankSecret() : null})
    .then(r => { RANK.rows = Array.isArray(r) ? r : []; })
    .catch(e => { if (/pred_rank|404|PGRST202/.test(e.message)) RANK.off = true; })
    .finally(() => { RANK.busy = false; RANK.t = Date.now(); if (S.tab === "home" && RANK.rows) renderHome(true); });
}
function rankCard(){
  loadRank();
  if (RANK.off || !sbOn()) return "";
  const rows = RANK.rows || [], top = rows.filter(r => r.rank <= 10), me = rows.find(r => r.is_me);
  const medal = n => n === 1 ? "🥇" : n === 2 ? "🥈" : n === 3 ? "🥉" : n;
  const tr = r => `<tr class="${r.is_me ? "me" : ""}"><td class="rk">${medal(r.rank)}</td><td class="tl">${esc(r.nickname)}${r.is_me ? ' <em class="me">나</em>' : ""}</td><td>${r.hits}</td><td>${r.total}</td><td>${r.pct}%</td></tr>`;
  const join = RANK.on ? `<span class="muted">${esc(myNick())} 님 참가 중 · My 경기에서 고른 승패 예측이 자동 등록</span>`
    : `<button class="btn tkbtn" data-rank="join">🏆 랭킹 참가하기</button>`;
  return `<div class="rankc"><div class="bsh"><b>🏆 이번 주 적중왕</b><span class="muted">월요일 0시 시작 · 승패 예측 · 서버가 ESPN 결과로 채점</span></div>
    ${RANK.rows == null ? '<div class="muted" style="padding:8px 2px">순위를 불러오는 중…</div>' : top.length ? `<table class="rankt"><thead><tr><th>#</th><th class="tl">닉네임</th><th>적중</th><th>예측</th><th>적중률</th></tr></thead><tbody>${top.map(tr).join("")}${me && me.rank > 10 ? tr(me) : ""}</tbody></table>` : '<div class="muted" style="padding:8px 2px">이번 주 채점된 예측이 아직 없습니다. 첫 적중왕이 되어 보세요!</div>'}
    <div class="rankj">${join}</div></div>`;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-rank]"); if (b){ e.preventDefault(); rankJoin(); } });
// 홈 적중률 카드
function betStats(){
  gradeBets();
  if (!BETLOG.length) return "";
  const today = dkey(new Date().toISOString()), wk = Date.now() - 7 * 864e5;
  const calc = list => { let h = 0, n = 0; for (const b of list){ for (const x of [b.rHit, b.oHit, b.hHit]) if (x === true || x === false){ n++; if (x) h++; } } return {h, n, pct:n ? Math.round(h / n * 100) : null}; };
  const pend = BETLOG.filter(b => !b.done).length;
  const T = calc(BETLOG.filter(b => dkey(b.date) === today)), W = calc(BETLOG.filter(b => new Date(b.date) > wk)), A = calc(BETLOG);
  // 종목별 (승패·언오버 합쳐서)
  const SP = [["soccer", "⚽ 축구"], ["basketball", "🏀 농구"], ["baseball", "⚾ 야구"]].map(([k, l]) => [l, calc(BETLOG.filter(b => LEAGUES[b.lg] && LEAGUES[b.lg].sport === k))]);
  const box = (lab, s) => `<div class="bsbox"><small>${lab}</small><b>${s.pct == null ? "-" : s.pct + "%"}</b><span>${s.h}/${s.n}</span></div>`;
  return `<div class="betstat"><div class="bsh"><b>🎯 나의 예측 적중률</b><span class="muted">재미용 · 승패·언오버 합산 · My 경기에서 고른 예측 기준${pend ? ` · 결과 대기 ${pend}경기` : ""}</span></div>
    <div class="bsrow">${box("오늘", T)}${box("최근 7일", W)}${box("전체", A)}${SP.map(([l, x]) => box(l, x)).join("")}</div></div>`;
}
