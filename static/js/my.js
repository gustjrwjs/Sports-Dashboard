// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// my.js — My 경기 (담은 경기 · 픽 · 묶음 · 표)

// ================================================================ My 경기 (내가 담은 경기만 따로)
const MY_KEY = "myPicks.v1";
let PICKS = [];
try { PICKS = JSON.parse(localStorage.getItem(MY_KEY)) || []; } catch {}
// 경기일(또는 담은 날) 기준 7일 지난 경기는 자동 정리
PICKS = PICKS.filter(p => p && LEAGUES[p.lg] && Date.now() - Math.max(new Date(p.date).getTime() || 0, p.at || 0) < 7 * 864e5);
const MY = {ev:{}, raw:{}, odds:{}, prev:{}, t:0, loading:false, err:null};
// 묶음: 담은 경기마다 grp(1, 2, 3…). 빈 묶음도 유지하려고 따로 저장
PICKS.forEach(p => { if (!p.grp) p.grp = 1; });
let MYGRPS = (() => { try { return JSON.parse(localStorage.getItem("my.groups") || "[]"); } catch { return []; } })();
const grpList = () => [...new Set([1, ...MYGRPS, ...PICKS.map(p => p.grp)])].sort((a, b) => a - b);
const saveGrps = () => { try { localStorage.setItem("my.groups", JSON.stringify(MYGRPS)); } catch {} try { syncDirty(); } catch {} };
const addGrp = () => { const g = Number((() => { try { return localStorage.getItem("my.addGrp"); } catch { return 1; } })()) || 1; return grpList().includes(g) ? g : 1; };
// 새 묶음 = 아직 안 쓰인 가장 작은 번호 (My가 비어 있으면 1묶음부터)
const freeGrps = n => { const used = new Set([...MYGRPS, ...PICKS.map(p => p.grp)]), out = []; for (let g = 1; out.length < n; g++) if (!used.has(g)) out.push(g); return out; };
const newGrp = () => { const g = freeGrps(1)[0]; MYGRPS.push(g); saveGrps(); return g; };
// 묶음 삭제 뒤 1, 2, 3… 으로 다시 번호 매김
function renumberGrps(){
  const used = [...new Set([...PICKS.map(p => p.grp), ...MYGRPS])].sort((a, b) => a - b), map = {};
  used.forEach((g, i) => map[g] = i + 1);
  PICKS.forEach(p => p.grp = map[p.grp] || 1); MYGRPS = MYGRPS.map(g => map[g]).filter(Boolean);
  if (typeof S.myGrp === "number") S.myGrp = map[S.myGrp] || "all";
  saveGrps(); savePicks();
}
const savePicks = () => { try { localStorage.setItem(MY_KEY, JSON.stringify(PICKS)); } catch {} try { syncDirty(); } catch {} };
const isPicked = (lg, id) => PICKS.some(p => p.lg === lg && p.id === id);
// 같은 경기를 묶음마다 따로 담을 수 있음 → 담은 항목 하나 = 리그|경기|묶음
const pk = p => p.lg + "|" + p.id + "|" + p.grp;
// grp를 주면(My 화면) 그 묶음의 항목만 빼는 별, 아니면 지금 담는 묶음 기준으로 담기/빼기
const pickBtn = (lg, id, inline, grp) => { const on = grp != null || isPicked(lg, id);
  return `<span class="pick ${inline ? "inl" : ""} ${on ? "on" : ""}" data-pick="${lg}|${id}${grp != null ? "|" + grp : ""}" role="button" title="${grp === "all" ? "모든 묶음에서 빼기" : grp != null ? grp + "묶음에서 빼기" : on ? `${addGrp()}묶음에 담기/빼기` : "My 경기에 담기"}">${on ? "★" : "☆"}</span>`; };
function findMatch(lg, id){
  return D(lg).matches.find(x => x.id === id) || ((LV[lg] || {}).events || []).find(x => x.id === id) || MY.ev[lg + "|" + id] || (IDX.list.find(x => x.lg === lg && x.m.id === id) || {}).m || EVX[lg + "|" + id] || null;
}
function togglePick(lg, id, grp){
  if (grp === "all"){
    const n = PICKS.filter(p => p.lg === lg && p.id === id).length;
    PICKS = PICKS.filter(p => !(p.lg === lg && p.id === id));
    if (n > 1) toast(`${n}개 묶음에서 모두 뺐습니다`);
    savePicks(); updateMyBadge(); if (S.tab === "my") renderMy(true); return;
  }
  const g = grp != null && grp !== "" ? Number(grp) : addGrp();
  const i = PICKS.findIndex(p => p.lg === lg && p.id === id && p.grp === g);
  const others = PICKS.filter(p => p.lg === lg && p.id === id && p.grp !== g).length;
  if (i >= 0){ PICKS.splice(i, 1); if (others || grp != null) toast(`${g}묶음에서 뺐습니다`); }
  else {
    const m = findMatch(lg, id);
    if (!m) return;
    PICKS.push({lg, id, date:m.date, home:m.home.name, away:m.away.name, at:Date.now(), grp:g});
    MY.t = 0;  // 다음에 My 탭을 열 때 새로 받기
    if (others) toast(`${g}묶음에도 담았습니다 (다른 묶음 ${others}곳에도 있음)`);
  }
  savePicks();
  if (S.tab === "my" && grp != null) renderMy(true);
  const on = isPicked(lg, id);
  document.querySelectorAll(`[data-pick="${lg}|${id}"]`).forEach(el => {
    el.classList.toggle("on", on);
    el.title = on ? "My 경기에서 빼기" : "My 경기에 담기";
    el.textContent = on ? "★" : "☆";
  });
  updateMyBadge();
  if (S.tab === "my") renderMy(true);
}
function updateMyBadge(){
  const el = $("#mycnt"); if (!el) return;
  const uniq = [...new Map(PICKS.map(p => [p.lg + "|" + p.id, p])).values()];
  el.textContent = uniq.length ? String(uniq.length) : "";
  const liveN = uniq.filter(p => (MY.ev[p.lg + "|" + p.id] || findMatch(p.lg, p.id) || {}).state === "in").length;
  document.querySelector("#tabs .tab-my")?.classList.toggle("has", liveN > 0);
}
// 미국 동부 날짜 + UTC 날짜 (ESPN 일정 날짜 기준이 리그마다 달라 둘 다 조회)
const espnDates = iso => { const d = new Date(iso);
  return [...new Set([d.toLocaleDateString("en-CA", {timeZone:"America/New_York"}), d.toISOString().slice(0, 10)].map(s => s.replace(/-/g, "")))]; };

async function loadMy(){
  const reqs = new Map();
  const fresh = new Set();  // 경기 중·곧 시작(±3시간)인 날짜만 자주, 끝난 날짜는 10분
  for (const p of PICKS){ const Lg = LEAGUES[p.lg], near = Math.abs(new Date(p.date) - Date.now()) < 3 * 36e5 || MY.ev[p.lg + "|" + p.id]?.state === "in";
    for (const dd of espnDates(p.date)){ const path = `site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard?dates=${dd}`; reqs.set(path, p.lg); if (near) fresh.add(path); } }
  const raw = {};
  const res = await Promise.all([...reqs].map(([path, lg]) => espn(path, fresh.has(path) ? 25 : 600).then(j => { for (const e of j.events || []) raw[lg + "|" + e.id] = e; return true; }).catch(() => false)));
  if (res.length && !res.some(Boolean)) throw new Error("데이터를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.");
  const ev = {};
  for (const p of PICKS){ const k = p.lg + "|" + p.id; if (raw[k]){ const n = dedupe([raw[k]])[0]; if (n) ev[k] = n; } }
  // 다른 화면에도 반영
  for (const [k, m] of Object.entries(ev)){ const lg = k.split("|")[0], d = D(lg), i = d.matches.findIndex(x => x.id === m.id); if (i >= 0) d.matches[i] = m; }
  const odds = {};
  await withTimeout(Promise.all(Object.entries(ev).map(([k, m]) => espn(summaryPath(k.split("|")[0], m.id), m.state === "post" ? 3600 : m.state === "in" ? 15 : 120)
    .then(async s => { odds[k] = pickOdds(s); const lg = k.split("|")[0];
      if (m.state === "in" && LEAGUES[lg].sport !== "soccer") await withTimeout(lookupPlayers(playerNames(s), OCC[LEAGUES[lg].sport]), 2500);
      if (m.state !== "pre") PBP[k] = pbpBuild(lg, m, s); }).catch(() => {}))), 7000);
  const names = [];
  for (const [k, e] of Object.entries(raw)) if (ev[k] && LEAGUES[k.split("|")[0]].sport === "soccer")
    for (const x of ((e.competitions || [{}])[0].details || [])) for (const a of x.athletesInvolved || []) names.push(a.displayName);
  if (names.length) await withTimeout(lookupPlayers([...new Set(names)], OCC.soccer), 3000);
  return {ev, raw, odds};
}
async function refreshMy(){
  if (MY.loading) return;
  if (document.hidden && MY.t){ scheduleMy(); return; }
  MY.loading = true;
  try {
    const r = await loadMy();
    MY.prev = Object.fromEntries(Object.entries(MY.ev).map(([k, m]) => [k, [m.home.score, m.away.score]]));
    MY.ev = r.ev; MY.raw = r.raw; MY.odds = {...MY.odds, ...r.odds}; MY.t = Date.now(); MY.err = null;
  } catch (e) { MY.err = e.message; if (!MY.t) MY.t = -1; }
  finally { MY.loading = false; }
  updateMyBadge();
  if (S.tab === "my") renderMy(true);
  scheduleMy();
}
function scheduleMy(){
  clearTimeout(S.myPoll);
  if (S.tab !== "my" || !PICKS.length) return;
  const now = Date.now();
  const busy = Object.values(MY.ev).some(m => m.state === "in" || (m.state === "pre" && new Date(m.date) - now < 15 * 60000));
  S.myPoll = setTimeout(refreshMy, busy ? LIVE_FAST : LIVE_SLOW);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && S.tab === "my" && Date.now() - MY.t > 10000) refreshMy();
});

function renderMy(fromRefresh){
  if (fromRefresh && document.activeElement?.classList?.contains("lninp")) return;  // 기준점 입력 중이면 다시 그리지 않음
  const bar = n => `<div class="live-bar"><h2><span class="mystar">★</span> My 경기 <span class="live">LIVE</span> <span class="muted" style="font-size:14px">${n}경기</span></h2>${MY.t > 0
    ? `<span class="auto"><i></i>${Object.values(MY.ev).some(m => m.state === "in") ? LIVE_FAST / 1000 : LIVE_SLOW / 1000}초마다 자동 업데이트 · ${new Date(MY.t).toLocaleTimeString("ko-KR", {hour:"2-digit", minute:"2-digit", second:"2-digit"})}</span>` : ""}</div>`;
  if (!PICKS.length){
    clearTimeout(S.myPoll);
    $("#main").innerHTML = bar(0) + '<div id="myimpSlot"></div>' + `<div class="mytools"><span class="mtsp"></span>${syncBtn(false)}</div><div class="card live-empty"><b>아직 담은 경기가 없습니다</b>
      <span class="muted">경기 카드 오른쪽 위의 <b class="mystar">☆</b>를 누르거나, 위 칸에 베팅내역 캡처를 붙여넣으면 여기에 모입니다.<br>여러 리그 경기를 섞어서 담을 수 있고, 진행 중인 경기는 점수가 자동으로 바뀝니다.</span></div>`;
    mountImp();
    return;
  }
  if (!MY.t){ $("#main").innerHTML = bar(new Set(PICKS.map(p => p.lg + "|" + p.id)).size) + '<div id="myimpSlot"></div><div class="loading">담은 경기를 불러오는 중…</div>'; mountImp(); refreshMy(); return; }
  if (!fromRefresh && Date.now() - MY.t > 15000) refreshMy();
  else if (!fromRefresh) scheduleMy();
  const grps = grpList();
  if (S.myGrp !== "all" && !grps.includes(S.myGrp)) S.myGrp = "all";
  const gsel = S.myGrp ?? "all";
  const itemsAll = PICKS.map(p => ({p, k:p.lg + "|" + p.id, sk:pk(p), m:MY.ev[p.lg + "|" + p.id]}))
    .sort((a, b) => new Date(a.p.date) - new Date(b.p.date));
  // 전체 보기: 같은 경기는 한 줄로 합치고 묶음 번호만 모아 표시 (예측 칸은 가장 앞 묶음 것)
  const items = gsel !== "all" ? itemsAll.filter(x => x.p.grp === gsel) : (() => {
    const by = new Map();
    for (const x of itemsAll.slice().sort((a, b) => a.p.grp - b.p.grp)){
      const f = by.get(x.k); if (f){ f.grps.push(x.p.grp); continue; }
      by.set(x.k, {...x, sk:x.k, all:true, grps:[x.p.grp]});
    }
    return itemsAll.filter(x => by.get(x.k) && by.get(x.k).p === x.p).map(x => by.get(x.k));
  })();
  S.myVisible = items.map(x => x.sk);
  const sel = S.mySel;  // 선택 삭제 모드면 Set
  const tag = it => gsel === "all" && grps.length > 1 ? `<span class="grptag">${(it.grps || [it.p.grp]).join("·")}묶음</span>` : "";
  const wrap = (it, html) => `<div class="mywrap ${sel ? "selm" : ""} ${sel && sel.has(it.sk) ? "on" : ""}" data-mysel="${esc(it.sk)}">${sel ? `<span class="mychk" aria-hidden="true">${sel.has(it.sk) ? "✓" : ""}</span>` : ""}${tag(it)}${html}</div>`;
  const card = it => wrap(it, card0(it) + betRow(it));
  gradeBets();
  const card0 = it => {
    if (!it.m) return `<div class="lcard"><div class="myhd"><span class="mk" style="background:${LEAGUES[it.p.lg].color}">${LEAGUES[it.p.lg].mark}</span>${esc(LEAGUES[it.p.lg].short)}${pickBtn(it.p.lg, it.p.id, true, it.all ? "all" : it.p.grp)}</div>
      <div class="muted" style="text-align:center;padding:6px 0">${esc(ko(it.p.home))} vs ${esc(ko(it.p.away))} · 정보를 불러오지 못했습니다</div></div>`;
    const id = it.m.id;
    return liveCard(it.m, {lg:it.p.lg, raw:{[id]:MY.raw[it.k]}, odds:{[id]:MY.odds[it.k]}, prev:MY.prev[it.k] ? {[id]:MY.prev[it.k]} : {}, my:true, grp:it.all ? "all" : it.p.grp});
  };
  const live = items.filter(x => x.m && x.m.state === "in"), soon = items.filter(x => !x.m || x.m.state === "pre"), done = items.filter(x => x.m && x.m.state === "post").reverse();
  const listView = S.myView !== "card";
  const sec = (title, list) => !list.length ? "" : `<div class="strip-h"><h3>${title}</h3><span class="muted">${list.length}경기</span></div>` +
    (listView ? myTable(list, sel, gsel === "all" && grps.length > 1) : `<div class="lgrid">${list.map(card).join("")}</div>`);
  let html = bar(new Set(PICKS.map(p => p.lg + "|" + p.id)).size) + '<div id="myimpSlot"></div>';
  // 묶음 탭 + 삭제 도구
  const cnt = g => PICKS.filter(p => p.grp === g).length;
  const gbar = `<div class="grpbar"><button class="gchip ${gsel === "all" ? "on" : ""}" data-grp="all">전체 <span>${new Set(PICKS.map(p => p.lg + "|" + p.id)).size}</span></button>${grps.map(g => `<button class="gchip ${gsel === g ? "on" : ""}" data-grp="${g}">${g}묶음 <span>${cnt(g)}</span></button>`).join("")}<button class="gchip add" data-grp="new" title="빈 묶음 만들기">＋ 새 묶음</button></div>`;
  html += sel ? `<div class="mytools sel"><b>${sel.size}경기 선택됨</b><button class="btn" data-myact="all">${items.every(x => sel.has(x.k)) && items.length ? "선택 해제" : "모두 선택"}</button>
      <select class="btn gmove" data-myact-move ${sel.size ? "" : "disabled"}><option value="">📦 묶음 이동…</option>${grps.map(g => `<option value="${g}">${g}묶음으로</option>`).join("")}<option value="new">새 묶음으로</option></select>
      <button class="btn danger" data-myact="delsel" ${sel.size ? "" : "disabled"}>🗑 선택 삭제</button><button class="btn" data-myact="cancel">취소</button></div>`
    : `<div class="mytools">${gbar}<span class="mtsp"></span><span class="vseg"><button class="${listView ? "on" : ""}" data-myview="list" title="한 경기 한 줄">☰<span class="tl-long"> 한 줄</span></button><button class="${listView ? "" : "on"}" data-myview="card" title="카드">▦<span class="tl-long"> 카드</span></button></span>${syncBtn(true)}<button class="btn" data-myact="select">☑ 선택</button><button class="btn danger" data-myact="clear">🗑 전체<span class="tl-long"> </span>삭제</button></div>`;
  // 묶음을 골랐을 때: 요약(예측 조합 배당) + 이 묶음 삭제
  if (!sel && gsel !== "all"){
    let odd = 1, n = 0;
    for (const it of items){ const b = it.p.bet || {}, o = MY.odds[it.k] || {};
      const pick = b.res === "home" ? o.homeTeamOdds?.moneyLine : b.res === "away" ? o.awayTeamOdds?.moneyLine : b.res === "draw" ? o.drawOdds?.moneyLine : null;
      for (const ml of [pick, b.ou === "over" ? o.overOdds : b.ou === "under" ? o.underOdds : null]) { const d = ml != null ? decOdds(ml) : null; if (d){ odd *= d; n++; } } }
    html += `<div class="grpsum"><b>${gsel}묶음</b><span>${items.length}경기</span>${n ? `<span>🎯 예측 ${n}개 조합 배당 <b class="godd">×${odd.toFixed(2)}</b></span>` : '<span class="muted">카드 아래에서 예측을 고르면 조합 배당이 나옵니다</span>'}
      <span class="mtsp"></span><span class="muted gadd">☆로 담는 경기 → ${addGrp()}묶음</span><button class="btn danger" data-myact="delgrp">🗑 ${gsel}묶음 삭제</button></div>`;
  }
  if (!items.length && gsel !== "all") html += `<div class="card live-empty"><b>${gsel}묶음이 비어 있습니다</b><span class="muted">다른 화면에서 ☆를 누르면 이 묶음에 담깁니다. 베팅내역 캡처를 붙여넣으면 캡처마다 새 묶음이 생깁니다.</span></div>`;
  if (MY.err) html += `<div class="card empty" style="margin-bottom:10px">업데이트 실패: ${esc(MY.err)} · 잠시 후 다시 시도합니다.</div>`;
  if (done.length){
    const w = done.filter(x => x.m.home.winner || x.m.away.winner).length;
    html += `<div class="muted" style="font-size:12px;margin:-4px 0 10px">끝난 경기 ${done.length} · 진행 중 ${live.length} · 예정 ${soon.length}${w < done.length ? ` · 무승부 ${done.length - w}` : ""}</div>`;
  }
  html += sec("● 진행 중", live) + sec("예정", soon) + sec("결과", done);
  html += adSlot("my");
  html += `<div class="muted" style="font-size:11px;margin:-8px 0 16px">담은 경기는 ${SYNC.code ? "연동된 기기끼리 함께 저장되고" : "이 기기에만 저장되고(🔗 기기 연동으로 폰·PC 함께 쓰기)"}, 경기(또는 담은 날) 후 7일이 지나면 자동으로 빠집니다. ★를 다시 누르면 뺄 수 있습니다.${Object.keys(MY.odds).some(k => MY.odds[k]) ? " · 배당: DraftKings 경기 전 기준 · 초록색은 현재(최종) 점수 기준 맞는 쪽" : ""}</div>`;
  $("#main").innerHTML = html;
  mountImp();
}
// My 경기 삭제: 선택 모드에선 카드를 누르면 선택/해제 (경기 열기·☆ 대신)
document.addEventListener("click", e => {
  if (S.tab !== "my") return;
  const gb = e.target.closest("[data-grp]");
  if (gb){
    let g = gb.dataset.grp;
    if (g === "new"){ g = newGrp(); toast(`${g}묶음을 만들었습니다 · ☆로 담는 경기가 여기에 들어갑니다`); }
    S.myGrp = g === "all" ? "all" : Number(g);
    if (S.myGrp !== "all"){ lsSet("my.addGrp", String(S.myGrp)); try { syncDirty(); } catch {} }
    renderMy(true); return;
  }
  const a = e.target.closest("[data-myact]");
  if (a){
    const act = a.dataset.myact;
    if (act === "select") S.mySel = new Set();
    else if (act === "cancel") S.mySel = null;
    else if (act === "all"){ const vis = S.myVisible || []; S.mySel = S.mySel && vis.length && vis.every(k => S.mySel.has(k)) ? new Set() : new Set(vis); }
    else if (act === "delgrp" && S.myGrp !== "all"){
      const g = S.myGrp, n = PICKS.filter(p => p.grp === g).length;
      if (!confirm(`${g}묶음${n ? `(${n}경기)` : ""}을 지울까요? 되돌릴 수 없습니다.`)) return;
      PICKS = PICKS.filter(p => p.grp !== g); MYGRPS = MYGRPS.filter(x => x !== g); S.myGrp = "all";
      renumberGrps(); savePicks(); updateMyBadge(); toast(`${g}묶음을 지웠습니다`);
    }
    else if (act === "delsel" && S.mySel && S.mySel.size){
      const n = S.mySel.size;
      if (!confirm(`선택한 ${n}경기를 My 경기에서 뺄까요?`)) return;
      PICKS = PICKS.filter(p => !S.mySel.has(pk(p)) && !S.mySel.has(p.lg + "|" + p.id)); S.mySel = null; savePicks(); updateMyBadge(); toast(`${n}경기를 뺐습니다`);
    }
    else if (act === "clear"){
      if (!confirm(`담은 ${PICKS.length}경기를 전부 지울까요? 되돌릴 수 없습니다.`)) return;
      PICKS = []; S.mySel = null; MYGRPS = []; S.myGrp = "all"; saveGrps(); lsSet("my.addGrp", "1"); savePicks(); updateMyBadge(); toast("My 경기를 모두 비웠습니다");
    }
    renderMy(true); return;
  }
  if (!S.mySel) return;
  const w = e.target.closest("[data-mysel]");
  if (!w) return;
  e.preventDefault(); e.stopPropagation();
  const k = w.dataset.mysel;
  if (S.mySel.has(k)) S.mySel.delete(k); else S.mySel.add(k);
  renderMy(true);
}, true);
// ---------------------------------------------------------------- My 경기 한 줄 보기 (표)
S.myView = (() => { try { return localStorage.getItem("my.view") || "list"; } catch { return "list"; } })();  // lsGet은 아래에서 정의돼 여기선 직접 읽음
document.addEventListener("click", e => { const v = e.target.closest("[data-myview]"); if (!v || S.tab !== "my") return; S.myView = v.dataset.myview; try { localStorage.setItem("my.view", S.myView); } catch {} renderMy(true); });
function myTable(list, sel, showGrp){
  const row = it => {
    const p = it.p, m = it.m, k = it.k, sk = it.sk, Lg = LEAGUES[p.lg], sp = Lg.sport, bet = p.bet || {};
    const chk = sel ? `<td class="mtc"><span class="mychk2 ${sel.has(sk) ? "on" : ""}">${sel.has(sk) ? "✓" : ""}</span></td>` : "";
    const grp = showGrp ? `<td class="mtg">${(it.grps || [p.grp]).map(g => `<span class="grpb">${g}</span>`).join("")}</td>` : "";
    const pg = it.all ? "all" : p.grp;
    if (!m) return `<tr class="mrw" data-mysel="${esc(sk)}"><td class="mtp">${pickBtn(p.lg, p.id, true, pg)}</td>${chk}${grp}<td class="mtl"><span class="mk" style="background:${Lg.color}">${Lg.mark}</span></td><td colspan="10" class="muted">${esc(ko(p.home))} vs ${esc(ko(p.away))} · 정보를 불러오지 못했습니다</td></tr>`;
    const o = MY.odds[k] || {}, ho = o.homeTeamOdds || {}, ao = o.awayTeamOdds || {};
    const pre = m.state === "pre", live = m.state === "in", post = m.state === "post";
    const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0;
    const act = post ? (hs > as ? "home" : hs < as ? "away" : sp === "soccer" ? "draw" : m.home.winner ? "home" : "away") : live ? (hs > as ? "home" : hs < as ? "away" : "draw") : null;
    // 기준점: 내가 넣은 값(사이트마다 다름) → 고를 때 저장한 값 → ESPN 값
    const line = bet.ouLine ?? (pre ? Number(o.overUnder) : (bet.line ?? Number(o.overUnder)));
    const hasLine = line != null && !isNaN(line);
    const ouAct = (post || live) && hasLine && hs + as !== line ? (hs + as > line ? "over" : "under") : null;
    const hcl = bet.hcLine ?? (pre ? Number(o.spread) : (bet.hcl ?? Number(o.spread)));
    const hasHc = hcl != null && !isNaN(hcl), adj = hs + hcl - as;
    const hcAct = (post || live) && hasHc ? (adj > 0 ? "home" : adj < 0 ? "away" : "draw") : null;  // 0 = 핸무(프로토: 핸디 무승부)
    const hcDraw = hasHc && Number.isInteger(hcl);  // 핸무는 정수 기준(예: -1.0)일 때만 나올 수 있음
    const lnBtn = (f, v, mine) => `<td class="ln"><button class="lnb ${mine ? "mine" : ""}" data-myline="${esc(pk(p))}|${f}" title="눌러서 내 사이트 ${f === "res" ? "승무패 배당" : f === "ou" ? "언오버 기준·배당" : "핸디 기준·배당"} 넣기">${f === "res" ? "" : v == null || isNaN(v) ? "-" : f === "hc" ? sgn(v) : v}<i>✎</i></button></td>`;
    // 배당 칸 = 예측 고르기 버튼. 고른 칸 파랑, 실제(진행 중이면 현재) 결과 칸 초록 테두리, 끝나면 ✅/❌
    const cell = (f, v, ml, a, lab, td = "") => { const d = lab || (ml != null ? fOdds(ml) : "-"), on = bet[f] === v, hit = post && a ? a === v : null;  // 채점은 이 묶음의 예측 기준
      return `<td class="moc"${td}><button class="ob ${on ? "on" : ""} ${a === v ? "act" : ""}" data-bet="${esc(pk(p))}|${f}|${v}">${d}${on && post && hit != null ? `<i>${hit ? "✅" : "❌"}</i>` : ""}</button></td>`; };
    // 배당: 내가 넣은 값(✎ 또는 캡처) → ESPN 값 · 핸무는 ESPN에 없어서 안 넣으면 "-"
    const uo = myOdds(bet), oc = (f, v, ml, a, empty = "") => cell(f, v, ml, a, uo[f][v] != null ? Number(uo[f][v]).toFixed(2) : empty, ` data-oc="${f}:${v}"`);
    const hcCell = (v, ml) => oc("hc", v, ml, hcAct, v === "draw" ? "-" : "");
    const when = live ? `<span class="live">● ${esc(liveText(m, sp))}</span>` : post ? "종료" : `${md(m.date)} <b>${timeOnly(m.date)}</b>`;
    const sc = pre ? '<span class="vs">vs</span>' : `<b class="msc2 ${live ? "lv" : ""}">${hs} : ${as}</b>${sp !== "soccer" ? `<small class="mtot">합 ${hs + as}</small>` : ""}`;  // 농구·야구: 점수 아래 합산(언오버 볼 때)
    const nm = t => { const n = ko(t.name), q = n.split(" "); return sp === "soccer" ? n : q[q.length - 1]; };
    return `<tr class="mrw ${live ? "is-live" : ""} ${sel && sel.has(sk) ? "selon" : ""}" data-mysel="${esc(sk)}"><td class="mtp">${pickBtn(p.lg, p.id, true, pg)}</td>${chk}${grp}
      <td class="mtl" title="${esc(Lg.name)}"><span class="mk" style="background:${Lg.color}">${Lg.mark}</span></td>
      <td class="mtw">${when}</td>
      <td class="mth" data-mymatch="${esc(p.lg)}|${esc(p.id)}"><span>${esc(nm(m.home))}</span>${logo(m.home.logo)}</td>
      <td class="mts" data-mymatch="${esc(p.lg)}|${esc(p.id)}">${sc}</td>
      <td class="mta" data-mymatch="${esc(p.lg)}|${esc(p.id)}">${logo(m.away.logo)}<span>${esc(nm(m.away))}</span></td>
      <td class="mtx" data-mymatch="${esc(p.lg)}|${esc(p.id)}">${(() => { if (live){ const x = pbpLatest(k); return x ? `<span class="${x.big ? "big" : ""}" title="${x.t} ${x.txt.replace(/"/g, "&quot;")}">${x.txt}</span>` : '<span class="muted">중계 준비 중…</span>'; }
        if (pre){ const cd = countdown(m.date); return cd ? `<span class="cdx">⏰ ${cd}</span>` : ""; } return ""; })()}</td>
      ${lnBtn("res", null, false)}${oc("res", "home", ho.moneyLine, act)}${sp === "soccer" ? oc("res", "draw", (o.drawOdds || {}).moneyLine, act) : '<td class="moc"><span class="na">-</span></td>'}${oc("res", "away", ao.moneyLine, act)}
      ${lnBtn("ou", line, bet.ouLine != null)}${hasLine ? oc("ou", "over", o.overOdds, ouAct) + oc("ou", "under", o.underOdds, ouAct) : '<td class="moc"><span class="na">-</span></td><td class="moc"><span class="na">-</span></td>'}
      ${lnBtn("hc", hcl, bet.hcLine != null)}${hasHc ? hcCell("home", ho.spreadOdds) + (hcDraw ? hcCell("draw", null) : '<td class="moc" data-oc="hc:draw"><span class="na" title="기준이 .5면 핸무가 없음">-</span></td>') + hcCell("away", ao.spreadOdds) : '<td class="moc"><span class="na">-</span></td><td class="moc"><span class="na">-</span></td><td class="moc"><span class="na">-</span></td>'}</tr>`;
  };
  // 머리줄 2단: 위 = 묶음 이름(승무패·언오버·핸디), 아래 = 칸 이름
  const rs = 'rowspan="2"';
  return `<div class="mtwrap"><table class="mytab"><thead><tr><th class="mtp" ${rs}>★</th>${sel ? `<th ${rs}></th>` : ""}${showGrp ? `<th ${rs}>묶음</th>` : ""}<th ${rs}>리그</th><th ${rs}>시간</th><th class="r" ${rs}>홈</th><th ${rs}></th><th class="l" ${rs}>원정</th><th class="l mtxh" ${rs}>중계</th>
    <th colspan="4" class="gh">승무패</th><th colspan="3" class="gh gsep">언오버</th><th colspan="4" class="gh gsep">핸디 <small>(홈 기준)</small></th></tr>
    <tr class="sub"><th title="눌러서 내 사이트 배당 넣기">✎</th><th>승</th><th>무</th><th>패</th><th class="gsep" title="눌러서 내 사이트 기준 넣기">기준 ✎</th><th>오버</th><th>언더</th><th class="gsep" title="눌러서 내 사이트 기준 넣기">기준 ✎</th><th>홈</th><th title="핸디 적용 후 동점 (프로토 핸무)">무</th><th>원정</th></tr></thead><tbody>${list.map(row).join("")}</tbody></table></div>`;
}
async function openMyMatch(lg, id){
  if (S.lg !== lg){ setLeague(lg); }
  if (!D(lg).loaded){ await (D(lg).loading || loadLeague(lg)); }
  openMatch(id);
}
