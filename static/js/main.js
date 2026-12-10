// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// main.js — 로딩 · 시작 · 앱 안 브라우저 · 앱 설치(PWA)

// ================================================================ 로딩
async function loadLeague(lg, force){
  const d = D(lg);
  if (d.loading) return d.loading;
  d.loading = (async () => {
    $("#upd").textContent = "불러오는 중…";
    try {
      const st = await loadStandings(lg, seasonOf(lg) || undefined);
      if (seasonOf(lg) && !st.groups.length) throw new Error("이 시즌의 기록이 ESPN에 없습니다. 다른 시즌을 골라 주세요.");
      applyStandings(lg, st);
      await loadMatches(lg);
      d.loaded = true;
      if (S.lg === lg) render();
      $("#upd").textContent = "업데이트 " + new Date().toLocaleTimeString("ko-KR", {hour:"2-digit", minute:"2-digit"});
      if (d.forms === null || force) loadForms(lg);
      schedulePoll();
    } catch (e) {
      $("#upd").textContent = "";
      if (S.lg === lg && !d.loaded) $("#main").innerHTML = errBox(e) + '<button class="btn" data-retry="1">다시 시도</button>';
      else $("#upd").textContent = "업데이트 실패";
    } finally { d.loading = null; }
  })();
  return d.loading;
}
function schedulePoll(){
  clearTimeout(S.poll);
  const now = Date.now(), lg = S.lg;
  const active = D().matches.some(m => m.state === "in" || (m.state === "pre" && new Date(m.date).getTime() < now + 10 * 60000 && new Date(m.date).getTime() > now - 4 * 3600000));
  if (active) S.poll = setTimeout(async () => {  // 경기 중에는 1분마다 자동 갱신
    if (S.lg !== lg || S.season) return;  // 지난 시즌은 자동 갱신 안 함
    try { applyStandings(lg, await loadStandings(lg)); await loadMatches(lg); if (S.lg === lg && !modal.open) render(); } catch {}
    schedulePoll();
  }, 60000);
}
// 시즌 이름: 축구(가을~봄) 2025-26, NBA 2025-26(연도는 끝나는 해), MLB·MLS 2025
function seasonLabel(lg, y){
  y = Number(y);
  if (lg === "nba") return `${y - 1}-${String(y).slice(2)}`;
  if (lg === "mlb" || lg === "mls" || lg === "intfr") return String(y);
  return `${y}-${String(y + 1).slice(2)}`;
}
function setSeason(y){
  const cur = (ST[S.lg] || {}).curYear;
  S.season = !y || Number(y) === cur ? null : Number(y);
  S.chip = "ALL"; S.mStatus = "ALL";
  if (S.tab === "live" || S.tab === "my" || S.tab === "talk") S.tab = "standings";  // 지난 시즌엔 실시간 탭 대신 순위표
  window.scrollTo(0, 0);
  render();
  if (!D().loaded) loadLeague(S.lg);
}
document.addEventListener("click", e => {  // 문자중계 접기·펼치기 (기기에 기억)
  const b = e.target.closest("[data-pbptg]"); if (!b) return;
  const sec = b.closest("#pbpsec"), fold = !sec.classList.toggle("fold") ? false : true;
  b.textContent = fold ? "펼치기 ▼" : "접기 ▲"; b.setAttribute("aria-expanded", String(!fold));
  try { localStorage.setItem("pbp.fold", fold ? "1" : "0"); } catch {}
});
document.addEventListener("change", e => { if (e.target.id === "seasonSel") setSeason(e.target.value); });
// 선택한 경기를 다른 묶음으로 옮기기
document.addEventListener("change", e => {
  if (!e.target.matches("[data-myact-move]") || !S.mySel || !S.mySel.size) return;
  let g = e.target.value; if (!g) return;
  g = g === "new" ? newGrp() : Number(g);
  const n = S.mySel.size;
  // 옮길 묶음에 같은 경기가 이미 있으면 하나로 합침
  const hit = p => S.mySel.has(pk(p)) || S.mySel.has(p.lg + "|" + p.id);
  const moved = PICKS.filter(hit);
  PICKS = PICKS.filter(p => !hit(p));
  for (const p of moved){ if (!PICKS.some(x => x.lg === p.lg && x.id === p.id && x.grp === g)) PICKS.push({...p, grp:g}); }
  S.mySel = null; renumberGrps(); savePicks(); toast(`${n}경기를 ${g}묶음으로 옮겼습니다`); renderMy(true);
});

function setLeague(lg){
  if (!LEAGUES[lg]) lg = DEFAULT_LG;
  if (LEAGUES[lg].national) loadFifa();
  if (S.lg !== lg) S.season = null;  // 리그를 바꾸면 현재 시즌으로
  S.lg = lg; S.chip = "ALL"; S.mStatus = "ALL";
  try { localStorage.setItem("league", lg); } catch {}
  window.scrollTo(0, 0);
  render();
  if (!LEAGUES[lg].disabled && !D(lg).loaded) loadLeague(lg);
  else schedulePoll();
}

document.addEventListener("click", e => {
  const t = e.target.closest("[data-pick],[data-mymatch],[data-season],[data-stview],[data-lg],[data-tab],[data-gnav],[data-chip],[data-mstatus],[data-week],[data-match],[data-team],[data-retry]");
  if (!t) return;
  if (t.dataset.pick){ e.preventDefault(); const [lg, id, g] = t.dataset.pick.split("|"); togglePick(lg, id, g); return; }
  if (t.dataset.mymatch){ const [lg, id] = t.dataset.mymatch.split("|"); openMyMatch(lg, id); return; }
  if (t.dataset.season !== undefined){ setSeason(t.dataset.season); return; }
  if (t.dataset.stview){ S.stView = t.dataset.stview; try { localStorage.setItem("stView", S.stView); } catch {} render(); return; }
  if (t.dataset.lg){ if (!LG_TABS.includes(S.tab)) S.tab = S.lastLgTab || "matches"; setLeague(t.dataset.lg); }
  else if (t.dataset.tab){ S.tab = t.dataset.tab; window.scrollTo(0, 0); render(); }
  else if (t.dataset.gnav){ const g = t.dataset.gnav; S.tab = g === "league" ? (S.lastLgTab || "matches") : g; window.scrollTo(0, 0); render(); if (g === "league" && !L().disabled && !D().loaded) loadLeague(S.lg); }
  else if (t.dataset.chip){ S.chip = t.dataset.chip; render(); }
  else if (t.dataset.mstatus){ S.mStatus = t.dataset.mstatus; render(); }
  else if (t.dataset.week){ moveWeek(Number(t.dataset.week)); }
  else if (t.dataset.match){ openMatch(t.dataset.match); }
  else if (t.dataset.team){ openTeam(t.dataset.team, Number(t.dataset.n) || 5); }
  else if (t.dataset.retry){ loadLeague(S.lg); }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("tr[data-team]")) openTeam(e.target.dataset.team); });
$("#mclose").onclick = () => modal.close();
modal.addEventListener("close", () => { S.hm = null; saveHash(); });
modal.addEventListener("click", e => { if (e.target === modal) modal.close(); });
// 왼쪽 위 앱 이름 → 홈 (새로고침 없이)
$("#homeLink").onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (modal.open) modal.close(); S.tab = "home"; history.replaceState(null, "", location.pathname); window.scrollTo(0, 0); render(); };
$("#searchBtn").onclick = () => openSearch();
$("#notiBtn").onclick = () => openNoti();
$("#accBtn").onclick = () => openAcc();
accBadge();
updateNotiBtn(); if (NOTI.on) setTimeout(notiTick, 3000);
setTimeout(syncPull, 1500);  // 연동돼 있으면 다른 기기 변경 받기
$("#pipBtn").onclick = () => openPip();
$("#refresh").onclick = () => {
  if (L().disabled) return;
  memo.clear();
  const d = D(); d.teamCache = {}; d.sumCache = {}; d.forms = null;
  loadLeague(S.lg, true);
};
window.addEventListener("hashchange", () => { if (syncFromHash()){ S.tab = "my"; render(); return; }
  const x = parseHash(); if (!x) return;
  if (x.tab !== S.tab) S.tab = x.tab;
  if (x.lg !== S.lg) setLeague(x.lg); else render(); });

const fromSyncLink = syncFromHash();  // QR로 연 경우(#sync=코드)
const startH = fromSyncLink ? null : parseHash();
let start = startH ? startH.lg : "";
if (startH) S.tab = startH.tab;
else S.tab = fromSyncLink ? "my" : "home";  // 주소에 리그가 없으면 홈부터
if (!LEAGUES[start]) { try { start = localStorage.getItem("league") || DEFAULT_LG; } catch { start = DEFAULT_LG; } }
setLeague(start);
// 새로고침 전에 열려 있던 경기·팀 창 다시 열기 + 스크롤 위치 되돌리기
(async () => {
  const key = "scroll." + location.hash.split("/").slice(0, 2).join("/");
  let y = 0; try { y = Number(sessionStorage.getItem(key)) || 0; } catch {}
  const lg = S.lg, need = startH && (startH.m || startH.t);
  if (LG_TABS.includes(S.tab) || need){ try { if (!LEAGUES[lg].disabled) await (D(lg).loading || loadLeague(lg)); } catch {} }
  if (y > 0) for (let i = 0; i < 12 && Math.abs(window.scrollY - y) > 4; i++){  // 화면이 다 그려질 때까지 몇 번 시도
    if (document.documentElement.scrollHeight - innerHeight >= y){ window.scrollTo(0, y); break; }
    await new Promise(r => setTimeout(r, 400));
  }
  if (!need || S.lg !== lg) return;
  if (startH.t) return openTeam(startH.t);
  if (!findMatch(lg, startH.m.m)){  // 이번 주 목록에 없는 경기면 그날 일정에서 찾음
    try { const j = await espn(`site/v2/sports/${LEAGUES[lg].sport}/${LEAGUES[lg].slug}/scoreboard?dates=${startH.m.d}`, 60);
      for (const e of dedupe(j.events || [])) EVX[lg + "|" + e.id] = EVX[lg + "|" + e.id] || e; } catch {}
  }
  openMatch(startH.m.m);
})();
addEventListener("pagehide", () => { try { sessionStorage.setItem("scroll." + location.hash.split("/").slice(0, 2).join("/"), String(Math.round(window.scrollY))); } catch {} });

// ================================================================ 앱 안 브라우저(카톡·네이버·인스타 등) 안내 띠
// 자동으로 안 넘어간 경우를 위해: 안드로이드는 크롬으로 바로 열기(intent), 아이폰은 Safari로 여는 방법 + 주소 복사
(() => {
  const ua = navigator.userAgent;
  const app = /KAKAOTALK/i.test(ua) ? "카카오톡" : /NAVER\(inapp|NAVER/i.test(ua) ? "네이버" : /Instagram/i.test(ua) ? "인스타그램" : /FBAN|FBAV/i.test(ua) ? "페이스북"
    : / Line\//i.test(ua) ? "LINE" : /DaumApps/i.test(ua) ? "다음" : /everytimeApp/i.test(ua) ? "에브리타임" : /BAND\//i.test(ua) ? "밴드" : /; wv\)/.test(ua) ? "앱" : "";
  if (!app) return;
  const ios = /iPhone|iPad|iPod/.test(ua), url = location.href.split("#")[0];
  const kakao = /KAKAOTALK/i.test(ua) ? "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href) : "";
  const intent = "intent://" + url.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(url) + ";end";
  const bar = document.createElement("div"); bar.id = "inappbar";
  bar.innerHTML = `<div><b>📱 ${app} 안에서는 앱 설치·알림이 안 돼요</b><span>${ios ? "아래 버튼이 안 되면 오른쪽 아래 <b>⋯ / 공유</b> → <b>Safari로 열기</b>" : "크롬으로 열면 홈 화면에 앱으로 설치할 수 있어요"}</span></div>
    <div class="iab"><a class="btn primary" href="${kakao || (ios ? url : intent)}">${ios ? "Safari로 열기" : "크롬으로 열기"}</a><button class="btn" id="iacopy">주소 복사</button><button class="btn iax" id="iax" aria-label="닫기">✕</button></div>`;
  document.body.prepend(bar);
  bar.querySelector("#iacopy").onclick = async () => { try { await navigator.clipboard.writeText(url); toast("주소를 복사했어요 · 크롬/사파리 주소창에 붙여넣으세요"); } catch { prompt("이 주소를 복사해서 크롬/사파리에 붙여넣으세요", url); } };
  bar.querySelector("#iax").onclick = () => bar.remove();
})();
// ================================================================ 앱 설치 (PWA)
(() => {
  const btn = $("#install");
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (standalone) return;
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  let deferred = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; btn.hidden = false; });
  window.addEventListener("appinstalled", () => { btn.hidden = true; deferred = null; });
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const inApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const isMobile = isIOS || /Android/i.test(ua);
  if (isMobile && location.protocol !== "file:") btn.hidden = false; // 안내라도 보여줌
  btn.onclick = async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      return;
    }
    let steps;
    if (inApp) {
      steps = `<p>카카오톡·네이버 같은 앱 안의 브라우저에서는 설치할 수 없습니다.</p>
        <ol class="ios-steps"><li>오른쪽 아래(또는 위) <b>⋮ / 공유</b> 메뉴를 누르세요.</li>
        <li><b>${isIOS ? "Safari로 열기" : "다른 브라우저로 열기(Chrome)"}</b>를 고르세요.</li>
        <li>열린 화면에서 다시 <b>앱 설치</b>를 누르세요.</li></ol>`;
    } else if (isIOS) {
      steps = `<p>아이폰은 Safari에서 이렇게 설치합니다.</p>
        <ol class="ios-steps"><li>화면 아래(또는 주소창 옆) <b>공유 버튼</b>(네모에 위쪽 화살표)을 누르세요.</li>
        <li>목록을 내려 <b>홈 화면에 추가</b>를 누르세요.</li>
        <li>오른쪽 위 <b>추가</b>를 누르면 홈 화면에 앱 아이콘이 생깁니다.</li></ol>`;
    } else {
      steps = `<p>브라우저 메뉴에서 설치할 수 있습니다.</p>
        <ol class="ios-steps"><li>Chrome 오른쪽 위 <b>⋮</b> 메뉴를 누르세요.</li>
        <li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르세요.</li></ol>`;
    }
    $("#mbody").innerHTML = `<h2 style="margin:4px 0 8px">앱으로 설치하기</h2>${steps}
      <p class="muted" style="margin-top:12px">설치하면 홈 화면 아이콘으로 바로 열리고, 주소창 없이 앱처럼 보입니다. 업데이트는 자동으로 반영됩니다.</p>`;
    $("#modal").showModal();
  };
})();
