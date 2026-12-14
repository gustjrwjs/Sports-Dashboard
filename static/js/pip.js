// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// pip.js — 미니 라이브 (PiP)

// ---------------------------------------------------------------- 📺 미니 라이브 (PiP · 다른 일 하면서 보기)
// Chrome·Edge(PC)는 항상 위에 떠 있는 작은 창(Document Picture-in-Picture), 안 되는 브라우저는 화면 구석 작은 창
window.PIPW = null;
const PIP = {on:false, view:"all", timer:null, prev:{}, el:null};
const PIP_CSS = `
.pipw{font:13px/1.35 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:var(--text);background:var(--bg);height:100%;display:flex;flex-direction:column}
.piph{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid var(--border);background:var(--surface);position:sticky;top:0;z-index:2}
.piph b{font-size:12.5px;margin-right:auto;white-space:nowrap}
.piph button{font:inherit;font-size:11.5px;border:1px solid var(--border);background:var(--surface-2);color:var(--text);border-radius:999px;padding:2px 8px;cursor:pointer}
.piph button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.pipb{overflow:auto;padding:6px;flex:1}
.pipb h4{margin:8px 2px 4px;font-size:11px;color:var(--muted);font-weight:700}
.pipe{color:var(--muted);text-align:center;padding:18px 8px;font-size:12px}
.pipf{font-size:10px;color:var(--muted);text-align:right;padding:3px 8px;border-top:1px solid var(--border)}
.pipk{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:10.5px;font-weight:700;color:var(--muted);margin:3px 4px 0}
.pipk small{font-size:10px}
.pipk .pkc{border:1px solid var(--border);border-radius:6px;padding:1px 6px;background:var(--surface-2);color:var(--text);white-space:nowrap}
.pipk .pkc.pk-y{background:#dcfce7;color:#15803d;border-color:#86efac}.pipk .pkc.pk-n{background:#fee2e2;color:#b91c1c;border-color:#fca5a5}
`;
const MINI_CSS = `
.mlist{display:flex;flex-direction:column;gap:6px}
.mrow{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:6px 8px;cursor:pointer}
.mrow.is-live{border-color:color-mix(in srgb, var(--live) 55%, var(--border))}
.mrow.flash{animation:mflash 1.6s 2}
@keyframes mflash{50%{background:color-mix(in srgb, var(--live) 18%, var(--surface))}}
.mtop{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--muted);min-width:0}
.mtop .mlg{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mtop .mwhen{margin-left:auto;white-space:nowrap}
.mtop .pick{position:static;font-size:14px;line-height:1}
.mk.xs{width:16px;height:16px;font-size:5.5px;border-radius:4px}
.mteams{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;margin-top:3px;font-weight:600;font-size:12.5px}
.mt{display:flex;align-items:center;gap:5px;min-width:0}
.mt span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mt.a{justify-content:flex-end;text-align:right}
.mt .lg{width:18px;height:18px;flex:none}
.msc{font-variant-numeric:tabular-nums;font-size:14px;white-space:nowrap}
.mmid{display:flex;flex-direction:column;align-items:center;line-height:1.2;min-width:64px}
.mtime{font-size:13.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.mst{font-size:10px;color:var(--muted);font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
.mst.live{color:var(--live)}
.mst.cd{color:#ea580c}
.mtop .pick.inl{margin-left:auto}
.msum{font-size:10px;color:var(--muted);font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.mvs{color:var(--muted);font-size:11px}
.mteams{font-size:11.5px}
.pkb{font-style:normal;flex:none;display:inline-block;font-size:9.5px;font-weight:800;line-height:1;color:#fff;background:#16a34a;border-radius:4px;padding:2px 4px;white-space:nowrap}
.pkm{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;margin-bottom:2px}
`;
function pipCollect(){
  const picked = new Set(PICKS.map(p => p.lg + "|" + p.id));
  const all = IDX.list, now = Date.now();
  const live = all.filter(x => x.m.state === "in");
  const mine = all.filter(x => picked.has(x.lg + "|" + x.m.id) && (x.m.state !== "post" || now - new Date(x.m.date) < 6 * 36e5));
  const soon = all.filter(x => x.m.state === "pre" && new Date(x.m.date) - now < 3 * 36e5 && new Date(x.m.date) - now > -36e5);
  const srt = a => a.sort((p, q) => (q.m.state === "in") - (p.m.state === "in") || p.m.date.localeCompare(q.m.date));
  return {live:srt(live), mine:srt(mine), soon:srt(soon), picked};
}
// 🎯 내 픽 (승무패·언더오버): 경기 중이면 지금 점수 기준 맞는 중 ✅ / 틀리는 중 ❌, 끝나면 결과
function pipPicks(x){
  const ps = PICKS.filter(p => p.lg === x.lg && p.id === x.m.id && p.bet && (p.bet.res || p.bet.ou)); if (!ps.length) return "";
  const m = x.m, started = m.state !== "pre", fin = m.state === "post", sp = sportOf(x.lg), u = sp === "soccer" ? "골" : "점";
  const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0, tot = hs + as;
  const cur = hs > as ? "home" : hs < as ? "away" : (fin && sp !== "soccer" ? (m.home.winner ? "home" : "away") : "draw");
  const many = new Set(ps.map(p => p.grp || 1)).size > 1;
  return ps.map(p => {
    const b = p.bet, chips = [];
    if (b.res){
      const lab = b.res === "draw" ? "무승부" : `${ko(b.res === "home" ? m.home.name : m.away.name)} 승`;
      const ok = started ? cur === b.res : null;
      chips.push(`<span class="pkc ${ok === true ? "pk-y" : ok === false ? "pk-n" : ""}">${esc(lab)}${ok === true ? " ✅" : ok === false ? " ❌" : ""}</span>`);
    }
    if (b.ou && b.line != null && !isNaN(b.line)){
      const over = b.ou === "over", line = Number(b.line);
      let ok = null, note = "";
      if (started){
        if (tot > line){ ok = over; note = fin ? "" : " 확정"; }
        else if (fin){ ok = tot === line ? null : !over; note = tot === line ? " 적특" : ""; }
        else { ok = !over; note = ` · ${Math.floor(line - tot) + 1}${u} 더 나면 오버`; }
      }
      chips.push(`<span class="pkc ${ok === true ? "pk-y" : ok === false ? "pk-n" : ""}">${over ? "오버" : "언더"} ${line}${ok === true ? " ✅" : ok === false ? " ❌" : ""}${esc(note)}</span>`);
    }
    return `<div class="pipk">🎯 ${many ? `<small>${p.grp || 1}묶음</small>` : "내 픽"} ${chips.join("")}</div>`;
  }).join("");
}
// PiP: 내 픽을 팀 이름 옆 '픽' · 점수 위 '무 픽'/'오버 220.5 픽'/'언더 픽' 네모로 (묶음 여러 개면 모두 합쳐 표시)
function pipPk(x){
  const ps = PICKS.filter(p => p.lg === x.lg && p.id === x.m.id && p.bet); if (!ps.length) return null;
  const o = {}; ps.forEach(p => { if (p.bet.res) o[p.bet.res] = true;
    if (p.bet.ou){ const l = Number(p.bet.ouLine ?? p.bet.line ?? (MY.odds[p.lg + "|" + p.id] || {}).overUnder); o[p.bet.ou] = `${p.bet.ou === "over" ? "오버" : "언더"}${isFinite(l) && l > 0 ? " " + l : ""} 픽`; }
    if (p.bet.hc){ const l = p.bet.hcl ?? p.bet.hcLine; o.hcl = p.bet.hc === "draw" ? `핸무${l == null || isNaN(l) ? "" : " " + sgn(l)} 픽` : `핸디 ${p.bet.hc === "home" ? "홈" : "원정"} ${l == null || isNaN(l) ? "" : sgn(p.bet.hc === "home" ? l : -l)} 픽`; } });
  return Object.keys(o).length ? o : null;
}
function pipHtml(){
  const {live, mine, soon, picked} = pipCollect();
  const flash = x => { const k = x.lg + "|" + x.m.id, s = `${x.m.home.score}:${x.m.away.score}`, f = PIP.prev[k] && PIP.prev[k] !== s && x.m.state === "in"; PIP.prev[k] = s; return f; };
  const rows = list => `<div class="mlist">${list.map(x => miniRow(x, {flash:flash(x), pk:pipPk(x)})).join("")}</div>`;
  let body = "";
  if (PIP.view === "my") body = mine.length ? rows(mine) : `<div class="pipe">My 경기에 담은 경기가 없습니다.<br>☆를 눌러 담으면 여기 나옵니다.</div>`;
  else {
    const myLive = live.filter(x => picked.has(x.lg + "|" + x.m.id)), other = live.filter(x => !picked.has(x.lg + "|" + x.m.id));
    if (myLive.length) body += `<h4>★ 내가 담은 경기</h4>` + rows(myLive);
    if (other.length) body += `<h4>● 진행 중 ${other.length}</h4>` + rows(other);
    if (!live.length) body += `<div class="pipe">지금 진행 중인 경기가 없습니다.</div>`;
    if (soon.length) body += `<h4>곧 시작 (3시간 안)</h4>` + rows(soon.slice(0, 8));
  }
  return `<div class="pipw"><div class="piph"><b>📺 SPORTS LIVE!</b><button data-pipv="all" class="${PIP.view === "all" ? "on" : ""}">● 진행 중 ${live.length}</button><button data-pipv="my" class="${PIP.view === "my" ? "on" : ""}">★ My</button>${window.PIPW ? "" : '<button data-pipx title="닫기">✕</button>'}</div>
    <div class="pipb">${body}</div><div class="pipf">20초마다 자동 업데이트 · ${new Date().toLocaleTimeString("ko-KR", {hour:"2-digit", minute:"2-digit", second:"2-digit"})}</div></div>`;
}
function pipRender(){
  const root = window.PIPW ? PIPW.document.getElementById("piproot") : PIP.el;
  if (!root) return;
  const sc = root.querySelector(".pipb")?.scrollTop || 0;
  root.innerHTML = pipHtml();
  const b = root.querySelector(".pipb"); if (b) b.scrollTop = sc;
}
async function pipTick(){
  clearTimeout(PIP.timer);
  if (!PIP.on) return;
  try { await loadIndex(true); } catch {}
  pipRender();
  PIP.timer = setTimeout(pipTick, 20000);
}
function pipClick(e){
  const v = e.target.closest("[data-pipv]");
  if (v){ PIP.view = v.dataset.pipv; pipRender(); return; }
  if (e.target.closest("[data-pipx]")) closePip();
}
async function openPip(){
  if (PIP.on){ closePip(); return; }
  PIP.on = true;
  document.getElementById("pipBtn")?.classList.add("on");
  if ("documentPictureInPicture" in window){
    try {
      const w = await documentPictureInPicture.requestWindow({width:360, height:460});
      window.PIPW = w;
      // 화면 스타일(css/style.css + 코드가 넣은 <style>)을 미니 창에 그대로 복사
      for (const ss of document.styleSheets){
        let css = null;
        try { css = [...ss.cssRules].map(r => r.cssText).join("\n"); } catch (e) {}
        if (css !== null){ const st0 = w.document.createElement("style"); st0.textContent = css; w.document.head.appendChild(st0); }
        else if (ss.href){ const ln = w.document.createElement("link"); ln.rel = "stylesheet"; ln.href = ss.href; w.document.head.appendChild(ln); }  // 파일로 열었을 때 등 규칙을 못 읽으면 주소로 연결
      }
      const st = w.document.createElement("style"); st.textContent = PIP_CSS + MINI_CSS + "html,body{margin:0;height:100%}"; w.document.head.appendChild(st);
      w.document.title = "SPORTS LIVE! 미니 라이브";
      w.document.body.innerHTML = '<div id="piproot" style="height:100%"></div>';
      w.document.addEventListener("click", e => { pipClick(e); const p = e.target.closest("[data-pick]"); if (p){ const [lg, id] = p.dataset.pick.split("|"); togglePick(lg, id); pipRender(); } });
      // PiP 창 안의 클릭도 본문과 같은 처리(경기 열기)
      w.document.addEventListener("click", e => { const t = e.target.closest("[data-open]"); if (t && !e.target.closest("[data-pick]")){ window.focus(); const [lg, id] = t.dataset.open.split("|"); openMyMatch(lg, id); } });
      w.addEventListener("pagehide", () => { window.PIPW = null; PIP.on = false; clearTimeout(PIP.timer); document.getElementById("pipBtn")?.classList.remove("on"); });
      PIPW.document.getElementById("piproot").innerHTML = '<div class="pipe">불러오는 중…</div>';
      pipTick();
      return;
    } catch (e) { window.PIPW = null; }
  }
  // 대체: 화면 오른쪽 아래 작은 창
  if (!PIP.el){
    PIP.el = document.createElement("div"); PIP.el.id = "pipbox";
    const st = document.createElement("style"); st.textContent = PIP_CSS.replace(/\.pipw\{/, "#pipbox .pipw{") ; document.head.appendChild(st);
    document.body.appendChild(PIP.el);
    PIP.el.addEventListener("click", pipClick);
  }
  PIP.el.hidden = false;
  PIP.el.innerHTML = '<div class="pipe">불러오는 중…</div>';
  pipTick();
}
function closePip(){
  PIP.on = false; clearTimeout(PIP.timer);
  document.getElementById("pipBtn")?.classList.remove("on");
  if (window.PIPW){ const w = PIPW; window.PIPW = null; w.close(); }
  if (PIP.el) PIP.el.hidden = true;
}

document.addEventListener("click", e => { const t = e.target.closest("[data-tk]"); if (t){ e.preventDefault(); tkAction(t); } });
