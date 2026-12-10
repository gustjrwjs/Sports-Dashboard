// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// fav.js — 응원팀 · 경기 알림

// ================================================================ ⭐ 응원팀
const FAV_KEY = "favTeams.v1";
let FAVS = lsJson(FAV_KEY, []);  // [{lg, id, name, logo}]
const isFav = (lg, id) => FAVS.some(f => f.lg === lg && f.id === String(id));
const favBtn = (lg, id, name, logo) => { const on = isFav(lg, id);
  return `<button class="btn favbtn ${on ? "on" : ""}" data-fav="${esc(lg)}|${esc(id)}" data-fname="${esc(name || "")}" data-flogo="${esc(logo || "")}">${on ? "⭐ 응원팀" : "☆ 응원팀 등록"}</button>`; };
function toggleFav(lg, id, name, logo){
  id = String(id);
  const i = FAVS.findIndex(f => f.lg === lg && f.id === id);
  if (i >= 0) FAVS.splice(i, 1); else FAVS.push({lg, id, name, logo});
  lsSet(FAV_KEY, JSON.stringify(FAVS)); try { syncDirty(); } catch {}
  const on = isFav(lg, id);
  document.querySelectorAll(`[data-fav="${lg}|${id}"]`).forEach(b => { b.classList.toggle("on", on); b.textContent = on ? "⭐ 응원팀" : "☆ 응원팀 등록"; });
  toast(on ? `${ko(name)}을(를) 응원팀으로 등록했습니다 · 홈 맨 위에 나옵니다` : `${ko(name)} 응원팀 해제`);
  delete FAVC[lg + "|" + id];
  if (S.tab === "home") renderHome(true);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-fav]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const [lg, id] = b.dataset.fav.split("|"); toggleFav(lg, id, b.dataset.fname, b.dataset.flogo); }, true);
// 홈의 응원팀 카드: 다음 경기 + 최근 결과 (10분마다 새로)
const FAVC = {};
function favCard(f){
  const k = f.lg + "|" + f.id, c = FAVC[k], Lg = LEAGUES[f.lg];
  if (!c || Date.now() - c.t > 6e5){
    if (!c || !c.loading){
      FAVC[k] = {...(c || {}), loading:true, t:(c || {}).t || 0};
      getTeam(f.id, f.lg).then(t => { FAVC[k] = {t:Date.now(), team:t}; if (S.tab === "home") renderHome(true); })
        .catch(() => { FAVC[k] = {t:Date.now(), err:true}; });
    }
  }
  const t = c && c.team;
  const live = IDX.list.find(x => x.lg === f.lg && (x.m.home.id === f.id || x.m.away.id === f.id) && (x.m.state === "in" || dkey(x.m.date) === dkey(new Date().toISOString())));
  let body = "";
  if (live) body = miniRow(live, {today:true});
  else if (t){
    const nx = t.upcoming[0], last = t.past[0] && resultFor(t.past[0], f.id, LEAGUES[f.lg]?.sport);
    body = `<div class="favln">${nx ? `<span class="muted">다음</span> ${dFull(nx.date)} · ${nx.home.id === f.id ? "홈" : "원정"} vs ${logo((nx.home.id === f.id ? nx.away : nx.home).logo)}<b>${esc(ko((nx.home.id === f.id ? nx.away : nx.home).name))}</b>` : '<span class="muted">예정된 경기 없음</span>'}</div>
      ${last ? `<div class="favln"><span class="muted">최근</span> ${badge(last.r)} ${last.gf} : ${last.ga} vs ${esc(ko(last.op.name))} <span class="muted">${md(last.ev.date)}</span></div>` : ""}`;
  } else body = `<div class="favln muted">${c && c.err ? "불러오지 못했습니다" : "불러오는 중…"}</div>`;
  return `<div class="favcard"><div class="favh">${logo(f.logo)}<b>${esc(ko(f.name))}</b><span class="muted">${esc(Lg ? Lg.short : "")}</span>${favBtn(f.lg, f.id, f.name, f.logo)}</div>${body}</div>`;
}

// ================================================================ 🔔 경기 알림 (기본 꺼짐) — 앱이 열려 있을 때 My 경기·응원팀 경기의 득점·역전·쿼터 종료
const NOTI_DEF = {on:false, soccer:{goal:true, lead:true}, baseball:{goal:true, lead:true}, basketball:{q:true, lead:true}};
let NOTI = (() => { const v = lsJson("noti.v1", null); return v ? {...NOTI_DEF, ...v} : JSON.parse(JSON.stringify(NOTI_DEF)); })();
const NSNAP = {};
const saveNoti = () => { lsSet("noti.v1", JSON.stringify(NOTI)); updateNotiBtn(); };
function updateNotiBtn(){ const b = document.getElementById("notiBtn"); if (!b) return; b.textContent = NOTI.on ? "🔔" : "🔕"; b.classList.toggle("on", NOTI.on); b.title = NOTI.on ? "경기 알림 켜짐 (눌러서 설정)" : "경기 알림 꺼짐 (눌러서 켜기)"; }
function openNoti(){
  const perm = !("Notification" in window) ? "unsupported" : Notification.permission;
  const ck = (sp, k, lab) => `<label class="nck"><input type="checkbox" data-nset="${sp}.${k}" ${NOTI[sp][k] ? "checked" : ""} ${NOTI.on ? "" : "disabled"}> ${lab}</label>`;
  openModal(`<div class="srch"><h2>🔔 경기 알림</h2>
    <label class="nsw"><input type="checkbox" id="notiOn" ${NOTI.on ? "checked" : ""}><span class="track"><span class="knob"></span></span><b>${NOTI.on ? "알림 켜짐" : "알림 꺼짐"}</b></label>
    <p class="muted" style="font-size:13px">대상: <b>★ My 경기</b>와 <b>⭐ 응원팀 경기</b> · 진행 중일 때 아래 상황이 생기면 알려 줍니다.</p>
    <div class="nset"><div><b>⚽ 축구</b>${ck("soccer", "goal", "득점")}${ck("soccer", "lead", "역전")}</div>
      <div><b>⚾ 야구</b>${ck("baseball", "goal", "득점")}${ck("baseball", "lead", "역전")}</div>
      <div><b>🏀 농구</b>${ck("basketball", "q", "쿼터 종료")}${ck("basketball", "lead", "역전")}</div></div>
    ${NOTI.on ? `<button class="btn" id="notiTest">테스트 알림 보내기</button>` : ""}
    <p class="note">${perm === "denied" ? "⚠️ 브라우저에서 이 사이트 알림이 차단돼 있어, 앱 화면 안의 알림만 나옵니다. 브라우저 주소창 왼쪽 자물쇠 → 알림 허용으로 바꿀 수 있습니다.<br>" : perm === "unsupported" ? "⚠️ 이 브라우저는 알림을 지원하지 않아 앱 화면 안의 알림만 나옵니다. (아이폰은 홈 화면에 앱을 설치하면 알림을 받을 수 있습니다)<br>" : ""}
      알림은 이 앱(또는 브라우저 탭)이 열려 있을 때 30초마다 점수를 확인해서 보냅니다. 앱을 완전히 닫으면 오지 않습니다.</p></div>`);
}
document.addEventListener("change", async e => {
  if (e.target.id === "notiOn"){
    NOTI.on = e.target.checked;
    if (NOTI.on && "Notification" in window && Notification.permission === "default") { try { await Notification.requestPermission(); } catch {} }
    saveNoti(); openNoti(); if (NOTI.on) notiTick(); return;
  }
  const s = e.target.dataset && e.target.dataset.nset;
  if (s){ const [sp, k] = s.split("."); NOTI[sp][k] = e.target.checked; saveNoti(); }
});
document.addEventListener("click", e => { if (e.target.id === "notiTest") pushNoti("🔔 테스트 알림", "경기 알림이 이렇게 옵니다", "test"); });
async function pushNoti(title, body, tag, open){
  toast(`${title} ${body}`);
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const opt = {body, icon:"icons/icon-192.png", badge:"icons/favicon-64.png", tag, renotify:true, data:{url:location.href.split("#")[0] + (open ? "#" + open : "")}};
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { await reg.showNotification(title, opt); return; } } catch {}
  try { new Notification(title, opt); } catch {}
}
// 알림 대상 경기: My 경기 + 응원팀의 오늘 경기
function notiTargets(){
  const today = dkey(new Date().toISOString()), keys = new Set(PICKS.map(p => p.lg + "|" + p.id));
  for (const x of IDX.list) if (FAVS.some(f => f.lg === x.lg && (x.m.home.id === f.id || x.m.away.id === f.id)) && (x.m.state === "in" || dkey(x.m.date) === today)) keys.add(x.lg + "|" + x.m.id);
  return keys;
}
async function notiTick(){
  clearTimeout(NOTI.timer);
  if (!NOTI.on) return;
  try {
    if (!IDX.list.length) await loadIndex();
    const keys = notiTargets(), lgs = new Set([...keys].map(k => k.split("|")[0]));
    // 대상 리그만 오늘 점수판을 새로 받음
    const evs = {};
    await Promise.all([...lgs].map(async lg => { const Lg = LEAGUES[lg], base = `site/v2/sports/${Lg.sport}/${Lg.slug}/scoreboard`;
      for (const p of [base]) { const j = await espn(p, 30).catch(() => null); for (const e of (j && j.events) || []) evs[lg + "|" + e.id] = nEvent(e); } }));
    for (const k of keys){
      const m = evs[k]; if (!m || !m.home || !m.away) continue;
      const lg = k.split("|")[0], sp = sportOf(lg), set = NOTI[sp] || {};
      const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0, lead = Math.sign(hs - as);
      const prev = NSNAP[k]; NSNAP[k] = {hs, as, lead:lead || (prev ? prev.lead : 0), per:m.period, st:m.state, q:prev ? prev.q : 0};
      if (!prev || m.state === "pre") continue;
      const H = ko(m.home.name), A = ko(m.away.name), sc = `${H} ${hs} : ${as} ${A}`;
      const flipped = prev.lead && lead && lead !== prev.lead;
      if (sp === "basketball"){
        if (set.lead && flipped) pushNoti(`🔄 역전!!! ${lead > 0 ? H : A}`, sc, k + "lead" + hs + as, lg);
        const endQ = /END_PERIOD|HALFTIME/.test(m.status || "") ? Number(m.period) : (Number(m.period) > Number(prev.per) ? Number(prev.per) : 0);
        if (set.q && endQ && endQ > (prev.q || 0)){ NSNAP[k].q = endQ; pushNoti(`🏀 ${endQ > 4 ? "연장" : endQ + "쿼터"} 종료`, sc, k + "q" + endQ, lg); }
      } else if (hs + as > prev.hs + prev.as){
        const who = hs > prev.hs ? H : A, icon = sp === "soccer" ? "⚽" : "⚾";
        if (flipped && set.lead) pushNoti(`${icon} 역전${sp === "soccer" ? "골" : ""}!!! ${who}`, sc, k + "g" + hs + as, lg);
        else if (set.goal) pushNoti(`${icon} ${who} ${sp === "soccer" ? "골ㄹㄹㄹ!!!" : "득점!"}`, sc, k + "g" + hs + as, lg);
      }
    }
  } catch {}
  NOTI.timer = setTimeout(notiTick, 30000);
}
