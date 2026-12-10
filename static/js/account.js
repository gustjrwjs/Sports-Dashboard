// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// account.js — 기기 연동 · 회원 (아이디·비밀번호 · 운영자)

// ================================================================ 🔗 기기 연동 (폰 ↔ PC) — 가입 없이 '연동 코드'로 Supabase에 내 데이터 보관
// 같이 맞추는 것: My 경기(묶음·예측 포함), 빈 묶음, ☆ 담기 묶음, 예측 기록, 응원팀. 알림 설정은 기기마다 따로.
// 규칙: 마지막으로 바꾼 기기가 이김(전체 덮어쓰기). 처음 연결할 때만 두 기기 내용을 합침.
const SYNC = {code:lsGet("sync.code", ""), t:Number(lsGet("sync.t", "0")) || 0, pushT:0, busy:false, timer:null, last:Number(lsGet("sync.last", "0")) || 0, err:""};
const SYNC_AB = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";  // 헷갈리는 0·O·1·I 뺌
const fmtCode = c => c.replace(/(.{4})(?=.)/g, "$1-");
const normCode = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
function newCode(){ const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(x => SYNC_AB[x % 32]).join(""); }
function syncState(){ return {v:1, t:SYNC.t, picks:PICKS, groups:MYGRPS, addGrp:lsGet("my.addGrp", "1"), betlog:BETLOG, favs:FAVS,
  rank:lsGet("rank.on", "") === "1" ? {on:1, sec:rankSecret(), nick:myNick()} : null}; }
function applySync(d){
  PICKS = Array.isArray(d.picks) ? d.picks : []; MYGRPS = Array.isArray(d.groups) ? d.groups : [];
  BETLOG = Array.isArray(d.betlog) ? d.betlog : []; FAVS = Array.isArray(d.favs) ? d.favs : [];
  try { localStorage.setItem(MY_KEY, JSON.stringify(PICKS)); localStorage.setItem("my.groups", JSON.stringify(MYGRPS)); localStorage.setItem(BETLOG_KEY, JSON.stringify(BETLOG)); localStorage.setItem(FAV_KEY, JSON.stringify(FAVS)); } catch {}
  lsSet("my.addGrp", String(d.addGrp || "1"));
  if (d.rank && d.rank.sec && String(d.rank.sec).length >= 32){ lsSet("rank.sec", d.rank.sec); lsSet("rank.on", "1"); RANK.on = true; if (!myNick() && d.rank.nick) lsSet("tk.nick", d.rank.nick); RANK.t = 0; }
  SYNC.t = Number(d.t) || Date.now(); lsSet("sync.t", String(SYNC.t));
  MY.t = 0; updateMyBadge();
  if (["home", "my"].includes(S.tab) && !modal.open) render();
}
// 두 기기 내용을 합치기 (처음 연결할 때): 같은 경기는 예측이 있는 쪽, 나머지는 모두 모음
function mergeSync(a, b){
  const by = new Map();
  for (const p of [...(a.picks || []), ...(b.picks || [])]){ const k = p.lg + "|" + p.id + "|" + (p.grp || 1), o = by.get(k); if (!o || (!o.bet && p.bet)) by.set(k, p); }
  const bl = new Map(); for (const x of [...(a.betlog || []), ...(b.betlog || [])]) if (!bl.has(x.k) || x.done) bl.set(x.k, x);
  const fv = new Map(); for (const f of [...(a.favs || []), ...(b.favs || [])]) fv.set(f.lg + "|" + f.id, f);
  return {v:1, t:Date.now(), picks:[...by.values()], groups:[...new Set([...(a.groups || []), ...(b.groups || [])])], addGrp:a.addGrp || b.addGrp || "1", betlog:[...bl.values()], favs:[...fv.values()], rank:a.rank || b.rank || null};
}
// ---- 3방향 합치기: 마지막으로 맞춘 내용(base) 기준으로 서버·이 기기 양쪽 변경을 모두 살림 (2026-11-24)
// 예전엔 '나중 시각이 전체 덮어쓰기'라, 앱을 열 때 자동 저장(오래된 경기 정리·채점)만 해도 다른 기기에서 담은 경기가 지워졌음
const SYNC_BASE_KEY = "sync.base";
const syncBase = () => lsJson(SYNC_BASE_KEY, null);
const setSyncBase = d => { try { localStorage.setItem(SYNC_BASE_KEY, JSON.stringify(d)); } catch {} };
function merge3list(base, srv, loc, key){
  const B = new Map((base || []).map(x => [key(x), x])), S = new Map((srv || []).map(x => [key(x), x])), L = new Map((loc || []).map(x => [key(x), x]));
  const out = [];
  for (const k of new Set([...S.keys(), ...L.keys()])){
    const s = S.get(k), l = L.get(k), b = B.get(k);
    if (s !== undefined && l !== undefined) out.push(JSON.stringify(l) !== JSON.stringify(b) ? l : s);  // 둘 다 있음: 이 기기에서 바뀐 쪽 우선
    else if (s !== undefined){ if (b === undefined) out.push(s); }   // 서버에만: 새로 담긴 것이면 살림, base에 있던 것이면 이 기기에서 지운 것
    else if (b === undefined) out.push(l);                            // 이 기기에만: 새로 담긴 것이면 살림, base에 있던 것이면 다른 기기에서 지운 것
  }
  return out;
}
function merge3(base, srv, loc){
  base = base || {};
  return {v:1, t:Date.now(),
    picks:merge3list(base.picks, srv.picks, loc.picks, p => p.lg + "|" + p.id + "|" + (p.grp || 1)),
    groups:merge3list(base.groups, srv.groups, loc.groups, g => String(g)),
    betlog:merge3list(base.betlog, srv.betlog, loc.betlog, x => x.k),
    favs:merge3list(base.favs, srv.favs, loc.favs, f => f.lg + "|" + f.id),
    addGrp:loc.addGrp || srv.addGrp || "1", rank:loc.rank || srv.rank || null};
}
// 내 기기에서 바뀌면 2초 뒤 서버와 맞춤(먼저 서버를 읽고 합쳐서 올림)
function syncDirty(){
  SYNC.t = Date.now(); lsSet("sync.t", String(SYNC.t)); lsSet("sync.dirty", "1");
  if ((!SYNC.code && !ACC.tok) || !sbOn()) return;
  clearTimeout(SYNC.timer); SYNC.timer = setTimeout(syncPull, 2000);
}
const syncGet = async () => { const r = ACC.tok ? await rpc("acc_get", {p_token:ACC.tok}) : await rpc("sync_get", {p_code:SYNC.code}); return {r, d:r && r.data && r.data.v ? r.data : null}; };
const syncPut = st => ACC.tok ? rpc("acc_put", {p_token:ACC.tok, p_data:st}) : rpc("sync_put", {p_code:SYNC.code, p_data:st});
async function syncPush(){
  if (!SYNC.code && !ACC.tok) return;
  const prev = syncBase();
  try { const st = syncState(); st.t = Date.now(); SYNC.t = st.t; lsSet("sync.t", String(st.t));
    await syncPut(st);
    setSyncBase(st); lsSet("sync.dirty", ""); SYNC.last = Date.now(); lsSet("sync.last", String(SYNC.last)); SYNC.err = "";
    // 거의 같은 순간에 다른 기기도 올렸으면(서로 덮어씀) 한 번 더 확인해서 합침
    await new Promise(z => setTimeout(z, 600 + Math.random() * 600));
    const {d} = await syncGet();
    if (d && Number(d.t) !== st.t && Number(d.t) > st.t - 5000){ const m = merge3(prev, d, st); m.t = Date.now(); applySync(m); await syncPut(m); setSyncBase(m); SYNC.t = m.t; lsSet("sync.t", String(m.t)); }
  }
  catch (e) { SYNC.err = e.message; accExpired(e); }
}
// 다른 기기 변경 받기: 앱을 열 때·다시 볼 때·1분마다
async function syncPull(){
  if ((!SYNC.code && !ACC.tok) || SYNC.busy || !sbOn()) return;
  SYNC.busy = true;
  try {
    const {r} = await syncGet();
    if (ACC.tok && r && r.nick && r.nick !== ACC.nick){ ACC.nick = r.nick; lsSet("acc.nick", r.nick); lsSet("tk.nick", r.nick); }
    if (ACC.tok && r && "admin" in r && !!r.admin !== ACC.admin) accAdmin(r.admin);
    const d = r && r.data && r.data.v ? r.data : null, base = syncBase(), dirty = lsGet("sync.dirty", "") === "1" || !base;
    if (!d) await syncPush();                                              // 서버가 비었음 → 이 기기 내용 올림
    else if (!base || Number(d.t) !== Number(base.t)){                     // 다른 기기가 서버를 바꿨음
      if (dirty){ const m = merge3(base, d, syncState()); applySync(m); await syncPush(); }   // 이 기기도 바뀜 → 합쳐서 올림
      else { applySync(d); setSyncBase(d); lsSet("sync.dirty", ""); }                        // 이 기기는 그대로 → 서버 내용 받기
    }
    else if (dirty) await syncPush();                                       // 서버는 그대로, 이 기기만 바뀜
    SYNC.last = Date.now(); lsSet("sync.last", String(SYNC.last)); SYNC.err = "";
  } catch (e) { SYNC.err = e.message; accExpired(e); }
  finally { SYNC.busy = false; }
}
setInterval(() => { if (!document.hidden) syncPull(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) syncPull(); });
// QR코드 (연동 주소를 폰 카메라로 찍으면 바로 연결)
let QRLIB = null;
const loadQR = () => QRLIB || (QRLIB = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"; s.onload = () => res(window.qrcode); s.onerror = () => { QRLIB = null; rej(new Error("QR")); }; document.head.appendChild(s); }));
const syncLink = () => location.href.split("#")[0].split("?")[0] + "#sync=" + SYNC.code;
async function drawQR(){
  const el = document.getElementById("syncqr"); if (!el || !SYNC.code) return;
  try { const q = (await loadQR())(0, "M"); q.addData(syncLink()); q.make(); el.innerHTML = q.createSvgTag({cellSize:4, margin:2, scalable:true}); }
  catch { el.innerHTML = '<span class="muted">QR을 불러오지 못했습니다. 코드를 직접 입력하세요.</span>'; }
}
function openSync(prefill){
  if (!sbOn()){ openModal('<div class="srch"><h2>🔗 기기 연동</h2><div class="card empty">서버(게시판용 Supabase)가 연결돼 있지 않아 연동을 쓸 수 없습니다.</div></div>'); return; }
  const when = SYNC.last ? new Date(SYNC.last).toLocaleString("ko-KR", {month:"numeric", day:"numeric", hour:"2-digit", minute:"2-digit"}) : "-";
  openModal(`<div class="srch sync"><h2>🔗 기기 연동 (폰 ↔ PC)</h2>
    <div class="accnudge"><b>👤 회원가입하면 더 편해요</b><span>코드 없이 아이디·비밀번호로 어느 기기에서나 로그인하면 바로 연동됩니다.</span><button class="btn primary" data-acc="open">로그인 · 가입</button></div>
    <p class="muted" style="font-size:13px">가입 없이 쓰려면 아래 <b>연동 코드</b>로도 연결할 수 있습니다(코드가 비밀번호 역할).</p>
    ${SYNC.code ? `<div class="syncon"><div><div class="muted" style="font-size:12px">이 기기의 연동 코드</div><div class="scode">${fmtCode(SYNC.code)}</div>
        <div class="muted" style="font-size:12px">마지막 동기화 ${when}${SYNC.err ? ` · <span class="live">오류: ${esc(SYNC.err)}</span>` : ""}</div>
        <div class="srow"><button class="btn" data-sync="copy">코드 복사</button><button class="btn" data-sync="now">지금 동기화</button><button class="btn danger" data-sync="off">연동 끊기</button></div></div>
        <div id="syncqr" class="syncqr"><span class="muted">QR 만드는 중…</span></div></div>
      <p class="note">다른 기기: 휴대폰 카메라로 QR을 찍거나, 그 기기에서 🔗 기기 연동 → <b>코드 입력</b>에 위 코드를 넣으세요. ⚠️ 코드를 아는 사람은 내 My 경기를 보고 바꿀 수 있으니 남에게 알려주지 마세요.</p>`
    : `<div class="sgrid"><div class="sbox"><b>① 이 기기에서 시작</b><p class="muted">연동 코드를 새로 만들고 지금 이 기기의 내용을 올립니다.</p><button class="btn primary" data-sync="start">연동 시작</button></div>
        <div class="sbox"><b>② 다른 기기 코드 입력</b><p class="muted">다른 기기에서 만든 코드를 넣으면 두 기기 내용이 합쳐집니다.</p>
          <input id="synccode" placeholder="XXXX-XXXX-XXXX-XXXX" value="${esc(prefill ? fmtCode(prefill) : "")}" autocomplete="off" autocapitalize="characters"><button class="btn primary" data-sync="join">연결</button></div></div>
      <p class="note">알림 켜기/끄기는 기기마다 따로 정합니다.</p>`}</div>`);
  drawQR();
}
document.addEventListener("click", e => { if (e.target.closest("[data-syncopen]")) openSync(); });
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-sync]"); if (!b) return;
  const act = b.dataset.sync;
  if (act === "start"){ SYNC.code = newCode(); lsSet("sync.code", SYNC.code); SYNC.t = Date.now(); lsSet("sync.t", String(SYNC.t)); await syncPush(); toast("연동을 시작했습니다 · 다른 기기에서 QR을 찍거나 코드를 입력하세요"); openSync(); }
  else if (act === "join"){
    const c = normCode(document.getElementById("synccode").value);
    if (c.length !== 16){ toast("코드 16자리를 확인해 주세요"); return; }
    b.disabled = true; b.textContent = "연결 중…";
    try {
      const r = await rpc("sync_get", {p_code:c});
      if (!r || !r.data){ toast("그 코드로 연동된 기기가 없습니다. 코드를 확인해 주세요"); b.disabled = false; b.textContent = "연결"; return; }
      SYNC.code = c; lsSet("sync.code", c);
      applySync(mergeSync(r.data, syncState())); await syncPush();
      toast("연결했습니다 · 두 기기 내용을 합쳤습니다"); openSync();
    } catch (err) { toast("연결 실패: " + err.message); b.disabled = false; b.textContent = "연결"; }
  }
  else if (act === "copy"){ try { await navigator.clipboard.writeText(fmtCode(SYNC.code)); toast("코드를 복사했습니다"); } catch { toast(fmtCode(SYNC.code)); } }
  else if (act === "now"){ await syncPull(); toast(SYNC.err ? "동기화 실패: " + SYNC.err : "동기화했습니다"); openSync(); }
  else if (act === "off"){ if (!confirm("이 기기의 연동을 끊을까요? (이 기기 데이터는 그대로 남고, 더 이상 맞추지 않습니다)")) return; SYNC.code = ""; lsSet("sync.code", ""); toast("연동을 끊었습니다"); openSync(); }
});
// ================================================================ 👤 회원 (아이디·비밀번호, supabase_account.sql)
// 로그인하면 My 경기·묶음·예측 기록·응원팀·랭킹 참가 정보가 계정에 저장돼 어느 기기에서나 같음 (연동 코드 대신)
const ACC = {tok:lsGet("acc.tok", ""), uid:lsGet("acc.uid", ""), nick:lsGet("acc.nick", ""), admin:lsGet("acc.admin", "") === "1", mode:"login"};
function accBadge(){ const b = document.getElementById("accBtn"); if (!b) return; b.classList.toggle("on", !!ACC.tok); b.classList.toggle("isadm", !!(ACC.tok && ACC.admin)); b.textContent = ACC.tok && ACC.admin ? "🛡" : "👤";
  b.title = ACC.tok ? `${ACC.nick} (${ACC.uid})${ACC.admin ? " · 운영자" : ""} · 내 계정` : "로그인 · 회원가입"; }
function accAdmin(v){ ACC.admin = !!v; lsSet("acc.admin", ACC.admin ? "1" : ""); accBadge(); }
function syncBtn(short){
  if (ACC.tok) return `<button class="btn on" data-acc="open">👤 ${esc(ACC.nick || ACC.uid)}<span class="tl-long"> 연동 중</span> ✓</button>`;
  return `<button class="btn ${SYNC.code ? "on" : ""}" data-syncopen>🔗 ${short ? '<span class="tl-long">기기 </span>' : "기기 "}연동${SYNC.code ? " ✓" : ""}</button>`;
}
function accSet(r){
  ACC.tok = r.token; ACC.uid = r.uid; ACC.nick = r.nick;
  lsSet("acc.tok", r.token); lsSet("acc.uid", r.uid); lsSet("acc.nick", r.nick); lsSet("tk.nick", r.nick); accAdmin(r.admin);
  SYNC.code = ""; lsSet("sync.code", "");  // 계정으로 연동하니 코드 연동은 끔
  lsSet(SYNC_BASE_KEY, "");  // 다른 계정의 '마지막 맞춘 내용'이 섞이지 않게
  accBadge();
}
function accClear(){ lsSet(SYNC_BASE_KEY, ""); ACC.tok = ""; ACC.uid = ""; ACC.nick = ""; ACC.admin = false; ["acc.tok", "acc.uid", "acc.nick", "acc.admin"].forEach(k => lsSet(k, "")); accBadge(); }
function accExpired(e){ if (ACC.tok && /로그인이 만료/.test(e?.message || "")){ accClear(); toast("로그인이 만료됐습니다. 다시 로그인해 주세요"); } }
// 로그인·가입 직후: 서버 내용 + 이 기기 내용을 합쳐서 올림
async function accAfterLogin(){
  const r = await rpc("acc_get", {p_token:ACC.tok});
  const d = r && r.data;
  if (d && d.v) applySync(mergeSync(d, syncState())); else SYNC.t = Date.now();
  await syncPush(); MY.t = 0; render();
}
function openAcc(){
  if (!sbOn()){ openModal('<div class="srch"><h2>👤 로그인</h2><div class="card empty">서버가 연결돼 있지 않습니다.</div></div>'); return; }
  if (ACC.tok){
    const when = SYNC.last ? new Date(SYNC.last).toLocaleString("ko-KR", {month:"numeric", day:"numeric", hour:"2-digit", minute:"2-digit"}) : "-";
    openModal(`<div class="srch acc"><h2>👤 내 계정</h2>
      <div class="accme"><b>${esc(ACC.nick)}${ACC.admin ? ' <span class="admtag">🛡 운영자</span>' : ""}</b><span class="muted">아이디 ${esc(ACC.uid)}</span><span class="muted" style="font-size:12px">마지막 동기화 ${when}${SYNC.err ? ` · <span class="live">오류: ${esc(SYNC.err)}</span>` : ""}</span></div>
      <p class="muted" style="font-size:13px">My 경기·묶음·예측 기록·응원팀·랭킹 참가 정보가 이 계정에 저장돼, 다른 기기에서 같은 아이디로 로그인하면 똑같이 보입니다. (알림 켜기/끄기는 기기마다 따로)</p>
      <div class="srow"><button class="btn primary" data-acc="sync">지금 동기화</button><button class="btn" data-acc="nick">닉네임 변경</button><button class="btn" data-acc="pw">비밀번호 변경</button><button class="btn" data-acc="logout">로그아웃</button></div>
      <div id="accsub"></div>
      ${ACC.admin ? `<p class="note">🛡 운영자 계정: 커뮤니티에서 공지 고정·운영자 답변·글/댓글 삭제를 비밀번호 입력 없이 쓸 수 있습니다.</p>` : ""}
      <p class="note" style="margin-top:14px"><button class="linkbtn" data-acc="delete">회원 탈퇴</button>${ACC.admin ? "" : ` · <button class="linkbtn" data-acc="mkadmin">운영자 계정으로 등록</button>`} · 탈퇴하면 계정에 저장된 내용이 모두 지워집니다(이 기기에 있는 내용은 남음).</p></div>`);
    return;
  }
  const su = ACC.mode === "signup";
  openModal(`<div class="srch acc"><h2>👤 ${su ? "회원가입" : "로그인"}</h2>
    <div class="tkseg sm"><button class="${su ? "" : "on"}" data-acc="mode" data-v="login">로그인</button><button class="${su ? "on" : ""}" data-acc="mode" data-v="signup">회원가입</button></div>
    <form id="accf" autocomplete="on" onsubmit="return false">
      <label class="accl">아이디<input id="accid" name="username" autocomplete="username" maxlength="16" placeholder="영어 소문자·숫자·_ 4~16자" autocapitalize="none" spellcheck="false"></label>
      <label class="accl">비밀번호<input id="accpw" name="password" type="password" autocomplete="${su ? "new-password" : "current-password"}" maxlength="72" placeholder="${su ? "6자 이상" : ""}"></label>
      ${su ? `<label class="accl">비밀번호 확인<input id="accpw2" type="password" autocomplete="new-password" maxlength="72"></label>
      <label class="accl">닉네임 <small class="muted">(게시판·랭킹에 표시)</small><input id="accnick" maxlength="12" value="${esc(myNick())}" placeholder="2~12자"></label>` : ""}
      <div class="tkerr" id="accerr"></div>
      <button class="btn primary accgo" data-acc="${su ? "signup" : "login"}">${su ? "가입하고 시작" : "로그인"}</button>
    </form>
    <ul class="accinfo"><li>이메일·전화번호 같은 개인정보는 받지 않습니다. 비밀번호는 암호화돼 저장됩니다.</li>
      <li>⚠️ 이메일이 없어서 <b>비밀번호를 잊으면 찾을 수 없어요.</b> 꼭 기억해 두세요.</li>
      <li>로그인하면 지금 이 기기의 My 경기·예측 기록이 계정 내용과 합쳐집니다.</li></ul></div>`);
  setTimeout(() => document.getElementById("accid")?.focus(), 60);
}
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.closest && e.target.closest("#accf")){ e.preventDefault(); document.querySelector(".accgo")?.click(); } });
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-acc]"); if (!b) return;
  e.preventDefault();
  const act = b.dataset.acc, err = m => { const x = document.getElementById("accerr"); if (x) x.textContent = m; else toast(m); };
  const busy = (on, txt) => { b.disabled = on; if (txt) b.textContent = txt; };
  const noSql = e2 => /acc_|404|PGRST202/.test(e2.message) ? "회원 기능이 아직 서버에 준비되지 않았습니다(운영자 설정 필요)." : e2.message;
  try {
    if (act === "open") openAcc();
    else if (act === "mode"){ ACC.mode = b.dataset.v; openAcc(); }
    else if (act === "login" || act === "signup"){
      const id = (document.getElementById("accid").value || "").trim().toLowerCase(), pw = document.getElementById("accpw").value || "";
      if (!/^[a-z0-9_]{4,16}$/.test(id)) return err("아이디는 영어 소문자·숫자·_ 4~16자입니다.");
      if (pw.length < 6) return err("비밀번호는 6자 이상입니다.");
      let r;
      if (act === "signup"){
        if (pw !== document.getElementById("accpw2").value) return err("비밀번호 확인이 다릅니다.");
        const nk = (document.getElementById("accnick").value || "").trim();
        if (nk.length < 2 || nk.length > 12) return err("닉네임은 2~12자로 정해 주세요.");
        if (RESERVED.test(nk.replace(/\s/g, ""))) return err("운영자로 오해될 수 있는 닉네임은 쓸 수 없습니다.");
        busy(true, "가입 중…"); r = await rpc("acc_signup", {p_uid:id, p_pw:pw, p_nick:nk});
      } else { busy(true, "로그인 중…"); r = await rpc("acc_login", {p_uid:id, p_pw:pw}); }
      if (!r || r.error || !r.token){ busy(false, act === "signup" ? "가입하고 시작" : "로그인"); return err(r?.error || "실패했습니다."); }
      accSet(r); await accAfterLogin(); modal.close();
      toast(act === "signup" ? `가입 완료! ${r.nick} 님 환영합니다 · 다른 기기에서도 이 아이디로 로그인하세요` : `${r.nick} 님 로그인했습니다 · 내용을 맞췄습니다`);
    }
    else if (act === "mkadmin"){
      const pw = prompt("운영자 계정으로 등록합니다.\n게시판 설정 때 정한 운영자 비밀번호를 입력하세요."); if (!pw) return;
      await rpc("acc_make_admin", {p_token:ACC.tok, p_pass:pw}); accAdmin(true); toast("🛡 운영자 계정으로 등록했습니다"); openAcc(); if (S.tab === "talk") renderTalk();
    }
    else if (act === "sync"){ await syncPull(); toast(SYNC.err ? "동기화 실패: " + SYNC.err : "동기화했습니다"); openAcc(); }
    else if (act === "logout"){
      if (!confirm("로그아웃할까요? (이 기기의 My 경기는 그대로 남고, 더 이상 계정과 맞추지 않습니다)")) return;
      await syncPush(); rpc("acc_logout", {p_token:ACC.tok}).catch(() => {}); accClear(); modal.close(); toast("로그아웃했습니다"); render();
    }
    else if (act === "nick"){
      document.getElementById("accsub").innerHTML = `<div class="accbox"><label class="accl">새 닉네임<input id="accnick2" maxlength="12" value="${esc(ACC.nick)}"></label><div class="tkerr" id="accerr"></div><button class="btn primary" data-acc="nicksave">저장</button></div>`;
    }
    else if (act === "nicksave"){
      const nk = (document.getElementById("accnick2").value || "").trim();
      if (nk.length < 2 || nk.length > 12 || RESERVED.test(nk.replace(/\s/g, ""))) return err("2~12자, 운영자로 오해될 수 있는 이름은 안 됩니다.");
      await rpc("acc_nick", {p_token:ACC.tok, p_nick:nk}); ACC.nick = nk; lsSet("acc.nick", nk); lsSet("tk.nick", nk); accBadge(); toast("닉네임을 바꿨습니다"); openAcc();
    }
    else if (act === "pw"){
      document.getElementById("accsub").innerHTML = `<div class="accbox"><label class="accl">지금 비밀번호<input id="accold" type="password" autocomplete="current-password"></label><label class="accl">새 비밀번호 (6자 이상)<input id="accnew" type="password" autocomplete="new-password"></label><div class="tkerr" id="accerr"></div><button class="btn primary" data-acc="pwsave">변경</button></div>`;
    }
    else if (act === "pwsave"){
      const nw = document.getElementById("accnew").value || "";
      if (nw.length < 6) return err("새 비밀번호는 6자 이상입니다.");
      await rpc("acc_passwd", {p_token:ACC.tok, p_old:document.getElementById("accold").value || "", p_new:nw}); toast("비밀번호를 바꿨습니다 · 다른 기기는 다시 로그인해야 합니다"); openAcc();
    }
    else if (act === "delete"){
      const pw = prompt("회원 탈퇴: 계정에 저장된 내용이 모두 지워집니다.\n계속하려면 비밀번호를 입력하세요."); if (!pw) return;
      await rpc("acc_delete", {p_token:ACC.tok, p_pw:pw}); accClear(); modal.close(); toast("탈퇴했습니다"); render();
    }
  } catch (e2) { b.disabled = false; err(noSql(e2)); accExpired(e2); }
});
// QR로 열린 주소(#sync=코드) → 바로 연결 창
function syncFromHash(){
  const m = location.hash.match(/^#sync=([A-Za-z0-9-]{16,24})$/); if (!m) return false;
  history.replaceState(null, "", location.pathname);
  const c = normCode(m[1]);
  if (SYNC.code === c){ toast("이미 연결된 코드입니다"); return true; }
  setTimeout(() => openSync(c), 300); return true;
}

const imgOk = u => typeof u === "string" && sbOn() && u.startsWith(SB.url.replace(/\/$/, "") + "/storage/v1/object/public/brag/");

async function loadTalk(cat, force){
  if (!sbOn() || cat === "faq") return;
  if (!force && TK.t[cat] && Date.now() - TK.t[cat] < 30000) return;
  TK.loading = true;
  try {
    const q = pin => `/rest/v1/posts?select=id,created_at,category,nickname,title,body,image_url,likes,comment_count${pin ? ",pinned" : ""}&category=eq.${cat}&order=${pin ? "pinned.desc," : ""}created_at.desc&limit=60`;
    // pinned 칸이 아직 없으면(supabase_pin.sql 실행 전) 고정 없이 불러옴
    try { TK.posts[cat] = await sb(q(TK.pinOk !== false)); } catch (e) { if (TK.pinOk === false) throw e; TK.pinOk = false; TK.posts[cat] = await sb(q(false)); }
    TK.t[cat] = Date.now(); TK.err = null;
  } catch (e) { TK.err = e.message; }
  finally { TK.loading = false; }
  if (S.tab === "talk" && TK.cat === cat) renderTalk(true);
}

const FAQ = [
  ["휴대폰에 앱으로 설치하려면?", "안드로이드는 Chrome에서 링크를 열고 위쪽 <b>앱 설치</b> 버튼을 누르세요. 아이폰은 Safari에서 <b>공유 → 홈 화면에 추가</b>를 누르면 됩니다. 카카오톡 안에서 열면 설치가 안 되니 <b>다른 브라우저로 열기</b>를 먼저 눌러 주세요."],
  ["데이터는 어디서 오고, 얼마나 자주 바뀌나요?", "경기·순위·선수 기록은 ESPN 공개 데이터를 씁니다. LIVE·My 경기 탭은 경기 중 <b>20초</b>마다, 다른 화면은 경기 중 1분마다 자동으로 새로 받아옵니다. 오른쪽 위 ↻ 버튼으로 바로 새로고침할 수도 있어요."],
  ["배당은 프로토 배당인가요?", "아닙니다. ESPN이 제공하는 미국 DraftKings의 <b>경기 전 기준</b> 배당을 소수점으로 바꿔 보여줍니다. 프로토·국내 사이트 배당과 다를 수 있으니 참고용으로만 봐 주세요."],
  ["KBO는 언제 생기나요?", "KBO는 무료로 쓸 수 있는 공개 데이터가 없어서 준비 중입니다. 쓸 수 있는 출처가 생기면 바로 추가할게요."],
  ["My 경기에 담은 건 다른 폰에서도 보이나요?", "아니요. 담은 경기는 <b>그 기기에만</b> 저장되고, 경기(또는 담은 날) 후 7일이 지나면 자동으로 정리됩니다."],
  ["라운드 표시가 공식 라운드와 달라요.", "ESPN이 라운드 번호를 주지 않아서, 두 팀이 이번 시즌 같은 대회에서 치른 경기 수로 계산합니다. 연기됐다가 나중에 치른 경기는 1~2 차이가 날 수 있어요."],
  ["부상 정보가 정확한가요?", "팀 창을 열 때마다 ESPN 최신 부상 보고를 불러옵니다. NBA·MLB는 자세히 나오지만 <b>축구는 ESPN 부상 정보가 적어서</b> 빠질 수 있습니다. 부상 보고 후 경기에 뛰었으면 '복귀'로 표시해요."],
  ["선수 이름이 영어로 나와요.", "선수 한국어 이름은 위키데이터에서 찾아오는데, 거기에 한국어 이름이 없는 선수는 영어로 나옵니다."],
  ["예전 화면이 보여요.", "PC는 <b>Ctrl+F5</b>, 폰 앱은 앱을 완전히 껐다 켜면 새 버전으로 바뀝니다."],
  ["게시판 이용 규칙", "욕설·비방, 광고, 개인정보(전화번호·계좌 등), <b>불법 사설 도박 사이트 홍보</b>는 금지이며 운영자가 삭제합니다. 글은 가입 없이 닉네임으로 쓰고, 내 글은 같은 기기에서만 지울 수 있어요."],
];

function renderTalk(fromLoad){
  const cats = [["brag", "🏆 자랑하기"], ["qna", "🙋 문의"], ["faq", "❓ FAQ"]];
  const nick = myNick();
  let html = `<div class="live-bar"><h2>💬 커뮤니티</h2>
    <span class="auto"><button class="nickchip" data-tk="nick">👤 ${nick ? esc(nick) : "닉네임 정하기"} <i>✏️</i></button>${adminPass() ? '<span class="adm">운영자 모드</span>' : ""}</span></div>
    <div class="tkseg">${cats.map(([k, l]) => `<button class="${TK.cat === k ? "on" : ""}" data-tk="cat" data-v="${k}">${l}</button>`).join("")}</div>`;
  if (TK.cat === "faq"){
    html += `<div class="faq">${FAQ.map(([q, a]) => `<details><summary>${q}<i class="chev">▼</i></summary><div>${a}</div></details>`).join("")}</div>
      <div class="card live-empty" style="margin-top:12px"><b>원하는 답이 없나요?</b><span class="muted">문의 게시판에 남겨 주시면 운영자가 답변해 드립니다.</span>
      <div style="margin-top:10px"><button class="btn tkbtn" data-tk="write" data-v="qna">🙋 문의 글 쓰기</button></div></div>
      <div style="text-align:right;margin:10px 2px 0">${ACC.tok && ACC.admin ? '<span class="admtag">🛡 운영자 계정으로 로그인됨</span>' : `<button class="linkbtn" data-tk="admin">${adminPass() ? "운영자 모드 끄기" : "운영자"}</button>`}</div>`;
    $("#main").innerHTML = html; return;
  }
  if (!sbOn()){
    html += `<div class="card live-empty"><b>게시판 준비 중입니다</b><span class="muted">운영자가 게시판 서버를 연결하면 바로 열립니다. 그동안 FAQ를 확인해 주세요.</span></div>`;
    $("#main").innerHTML = html; return;
  }
  const list = TK.posts[TK.cat];
  if (!fromLoad) loadTalk(TK.cat);
  html += `<div class="tkbar"><span class="muted">${TK.cat === "brag" ? "적중 인증, 응원팀 승리 등 자랑하고 싶은 걸 올려 주세요" : "궁금한 점이나 오류를 남겨 주시면 운영자가 답변합니다"}</span>
    <button class="btn tkbtn" data-tk="write" data-v="${TK.cat}">✏️ 글쓰기</button></div>`;
  if (TK.err) html += `<div class="card empty" style="margin-bottom:10px">불러오지 못했습니다: ${esc(TK.err)}</div>`;
  if (!list) html += '<div class="loading">글을 불러오는 중…</div>';
  else if (!list.length) html += `<div class="card live-empty"><b>아직 글이 없습니다</b><span class="muted">첫 글을 남겨 보세요!</span></div>`;
  else html += `<div class="tklist">${list.map(p => `<div class="tkpost${p.pinned ? " pinned" : ""}" data-tk="open" data-v="${p.id}" role="button" tabindex="0">
      ${imgOk(p.image_url) ? `<img class="tkthumb" src="${esc(p.image_url)}" alt="" loading="lazy">` : ""}
      <div class="tkmain"><b class="tkt">${p.pinned ? '<span class="pinb">📌 공지</span>' : ""}${esc(p.title)}</b><span class="tkb">${esc(p.body)}</span>
        <span class="tkm">${esc(p.nickname)}${isMine("p", p.id) ? ' <em class="me">나</em>' : ""} · ${esc(timeAgo(p.created_at))}${p.category === "brag" ? ` · 👍 ${p.likes}` : ""} · 💬 ${p.comment_count}</span></div></div>`).join("")}</div>`;
  $("#main").innerHTML = html;
}

function nickForm(after){
  openModal(`<h2 style="margin:4px 0 6px">닉네임 정하기</h2><p class="muted" style="margin:0 0 10px">게시판에 표시될 이름입니다. 2~12자, 이 기기에 저장됩니다.</p>
    <input id="tknick" class="tkin" maxlength="12" value="${esc(myNick())}" placeholder="예: 토트넘사랑">
    <div class="tkerr" id="tkerr"></div><div style="text-align:right;margin-top:10px"><button class="btn tkbtn" data-tk="nicksave" data-v="${after || ""}">저장</button></div>`);
  setTimeout(() => $("#tknick")?.focus(), 50);
}
function writeForm(cat){
  if (!sbOn()){ alert("게시판이 아직 준비 중입니다."); return; }
  if (!myNick()) return nickForm("write:" + cat);
  openModal(`<h2 style="margin:4px 0 10px">✏️ 글쓰기</h2>
    <div class="tkseg sm">${[["brag", "🏆 자랑하기"], ["qna", "🙋 문의"]].map(([k, l]) => `<button class="${cat === k ? "on" : ""}" data-tk="wcat" data-v="${k}">${l}</button>`).join("")}</div>
    <input id="tkt" class="tkin" maxlength="60" placeholder="제목 (60자까지)">
    <textarea id="tkb" class="tkin" rows="6" maxlength="2000" placeholder="${cat === "qna" ? "문의 내용을 적어 주세요. 오류라면 어떤 화면에서 어떻게 됐는지 알려 주시면 빨라요." : "내용 (2000자까지)"}"></textarea>
    <div id="tkimgrow" style="${cat === "brag" ? "" : "display:none"}"><label class="tkfile">📷 사진 첨부 (선택)<input type="file" id="tkimg" accept="image/png,image/jpeg,image/webp,image/heic,image/heif"></label><img id="tkprev" class="tkprev" alt="" hidden></div>
    <div class="muted" style="font-size:12px;margin-top:6px">닉네임: <b>${esc(myNick())}</b> · 욕설·광고·개인정보·불법 도박 홍보는 삭제됩니다.</div>
    <div class="tkerr" id="tkerr"></div>
    <div style="text-align:right;margin-top:10px"><button class="btn tkbtn" id="tksubmit" data-tk="submit" data-v="${cat}">올리기</button></div>`);
  $("#tkimg")?.addEventListener("change", e => { const f = e.target.files[0], p = $("#tkprev"); if (f){ p.src = URL.createObjectURL(f); p.hidden = false; } else p.hidden = true; });
}
// 사진은 긴 변 1280px JPEG로 줄여서 올림
function shrinkImage(file){
  return new Promise((res, rej) => {
    const img = new Image(); img.onload = () => {
      const s = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => b ? res(b) : rej(new Error("사진을 처리하지 못했습니다")), "image/jpeg", .85);
    };
    img.onerror = () => rej(new Error("사진을 열지 못했습니다")); img.src = URL.createObjectURL(file);
  });
}
async function submitPost(cat){
  const t = $("#tkt").value.trim(), b = $("#tkb").value.trim(), f = $("#tkimg")?.files?.[0], err = $("#tkerr"), btn = $("#tksubmit");
  if (!t || !b){ err.textContent = "제목과 내용을 입력해 주세요."; return; }
  btn.disabled = true; btn.textContent = "올리는 중…"; err.textContent = "";
  try {
    let url = null;
    if (cat === "brag" && f){
      const blob = await shrinkImage(f);
      if (blob.size > 2 * 1024 * 1024) throw new Error("사진이 너무 큽니다 (2MB 이하)");
      const path = `u/${Date.now()}-${mySecret().slice(0, 6)}${Math.random().toString(36).slice(2, 8)}.jpg`;
      const r = await fetch(`${SB.url.replace(/\/$/, "")}/storage/v1/object/brag/${path}`, {method:"POST", headers:{...sbHeaders(), "Content-Type":"image/jpeg"}, body:blob});
      if (!r.ok) throw new Error("사진 올리기 실패 (" + r.status + ")");
      url = `${SB.url.replace(/\/$/, "")}/storage/v1/object/public/brag/${path}`;
    }
    const id = await rpc("create_post", {p_category:cat, p_nickname:myNick(), p_title:t, p_body:b, p_image_url:url, p_secret:mySecret()});
    addMine("p", id);
    TK.cat = cat; TK.t[cat] = 0;
    modal.close(); S.tab = "talk"; render(); await loadTalk(cat, true); openPost(id);
  } catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = "올리기"; }
}

async function openPost(id){
  S.modalMatch = null;
  const p = Object.values(TK.posts).flat().find(x => x && x.id === Number(id));
  if (!p){ return; }
  openModal(`<div class="loading">불러오는 중…</div>`);
  let cs = [];
  try { cs = await sb(`/rest/v1/comments?select=id,post_id,created_at,nickname,body,is_admin&post_id=eq.${p.id}&order=created_at.asc&limit=200`); } catch (e) { TK.err = e.message; }
  const adm = adminPass(), liked = lsJson("tk.liked", []).includes(p.id);
  openModal(`<div class="tkview">
    <div class="tkhead"><span class="pill">${p.category === "brag" ? "🏆 자랑하기" : "🙋 문의"}</span><h2>${esc(p.title)}</h2>
      <div class="muted">${esc(p.nickname)}${isMine("p", p.id) ? ' <em class="me">나</em>' : ""} · ${esc(new Date(p.created_at).toLocaleString("ko-KR", {month:"numeric", day:"numeric", hour:"2-digit", minute:"2-digit"}))}</div></div>
    ${imgOk(p.image_url) ? `<a href="${esc(p.image_url)}" target="_blank" rel="noopener"><img class="tkimgfull" src="${esc(p.image_url)}" alt=""></a>` : ""}
    <div class="tkbody">${esc(p.body)}</div>
    <div class="tkacts">${p.category === "brag" ? `<button class="btn ${liked ? "on" : ""}" data-tk="like" data-v="${p.id}" ${liked ? "disabled" : ""}>👍 추천 ${p.likes}</button>` : ""}
      ${isMine("p", p.id) ? `<button class="btn" data-tk="del" data-v="${p.id}">🗑 내 글 삭제</button>` : ""}
      ${adm && TK.pinOk !== false ? `<button class="btn" data-tk="pin" data-v="${p.id}" data-p="${p.pinned ? 0 : 1}">${p.pinned ? "📌 고정 해제" : "📌 맨 위 고정"}</button>` : ""}
      ${adm ? `<button class="btn danger" data-tk="adel" data-v="${p.id}">운영자 삭제</button>` : ""}</div>
    <div class="sec"><div class="sec-h"><h3>댓글 ${cs.length}</h3></div>
      <ul class="tkcs">${cs.map(c => `<li class="${c.is_admin ? "adm" : ""}"><b>${c.is_admin ? "🛡 운영자" : esc(c.nickname)}</b>${isMine("c", c.id) ? ' <em class="me">나</em>' : ""}<small class="muted"> · ${esc(timeAgo(c.created_at))}</small>
        ${isMine("c", c.id) ? `<button class="linkbtn" data-tk="cdel" data-v="${c.id}" data-p="${p.id}">삭제</button>` : adm ? `<button class="linkbtn" data-tk="acdel" data-v="${c.id}" data-p="${p.id}">운영자 삭제</button>` : ""}
        <div>${esc(c.body)}</div></li>`).join("") || '<li class="muted">첫 댓글을 남겨 보세요.</li>'}</ul>
      <textarea id="tkc" class="tkin" rows="2" maxlength="500" placeholder="${adm ? "운영자로 답변" : myNick() ? esc(myNick()) + " (으)로 댓글" : "댓글 (닉네임을 먼저 정해 주세요)"}"></textarea>
      <div class="tkerr" id="tkerr"></div>
      <div style="text-align:right;margin-top:6px"><button class="btn tkbtn" data-tk="cmt" data-v="${p.id}">${adm ? "🛡 운영자 답변" : "댓글 등록"}</button></div></div></div>`);
}

async function tkAction(t){
  const a = t.dataset.tk, v = t.dataset.v;
  const err = m => { const e = $("#tkerr"); if (e) e.textContent = m; else alert(m); };
  try {
    if (a === "cat"){ TK.cat = v; renderTalk(); }
    else if (a === "nick") nickForm();
    else if (a === "nicksave"){
      const n = $("#tknick").value.trim();
      if (n.length < 2 || n.length > 12) return err("닉네임은 2~12자로 정해 주세요.");
      if (RESERVED.test(n.replace(/\s/g, ""))) return err("운영자로 오해될 수 있는 닉네임은 쓸 수 없습니다.");
      lsSet("tk.nick", n); modal.close();
      if (v && v.startsWith("write:")) writeForm(v.slice(6)); else if (v === "rank") rankJoin(); else if (S.tab === "talk") renderTalk();
    }
    else if (a === "write") writeForm(v);
    else if (a === "wcat"){ document.querySelectorAll('[data-tk="wcat"]').forEach(b => b.classList.toggle("on", b === t)); $("#tksubmit").dataset.v = v; $("#tkimgrow").style.display = v === "brag" ? "" : "none"; }
    else if (a === "submit") await submitPost(v);
    else if (a === "open") openPost(v);
    else if (a === "like"){
      const n = await rpc("like_post", {p_id:Number(v)});
      const l = lsJson("tk.liked", []); l.push(Number(v)); lsSet("tk.liked", JSON.stringify(l.slice(-500)));
      const p = Object.values(TK.posts).flat().find(x => x && x.id === Number(v)); if (p) p.likes = n ?? p.likes + 1;
      t.disabled = true; t.classList.add("on"); t.textContent = "👍 추천 " + (p ? p.likes : "");
    }
    else if (a === "pin"){
      const on = t.dataset.p === "1";
      if (!await rpc("admin_pin_post", {p_id:Number(v), p_pin:on, p_pass:adminPass()})) return err("고정하지 못했습니다.");
      modal.close(); TK.t[TK.cat] = 0; await loadTalk(TK.cat, true);
    }
    else if (a === "del" || a === "adel"){
      if (!confirm("이 글을 삭제할까요? 되돌릴 수 없습니다.")) return;
      const ok = a === "del" ? await rpc("delete_post", {p_id:Number(v), p_secret:mySecret()}) : await rpc("admin_delete_post", {p_id:Number(v), p_pass:adminPass()});
      if (!ok) return err("삭제하지 못했습니다.");
      modal.close(); TK.t[TK.cat] = 0; await loadTalk(TK.cat, true);
    }
    else if (a === "cmt"){
      const b = $("#tkc").value.trim(); if (!b) return;
      if (adminPass()) await rpc("admin_comment", {p_post:Number(v), p_body:b, p_pass:adminPass()});
      else {
        if (!myNick()) return nickForm();
        const id = await rpc("add_comment", {p_post:Number(v), p_nickname:myNick(), p_body:b, p_secret:mySecret()}); addMine("c", id);
      }
      const p = Object.values(TK.posts).flat().find(x => x && x.id === Number(v)); if (p) p.comment_count++;
      openPost(v); if (S.tab === "talk") renderTalk(true);
    }
    else if (a === "cdel" || a === "acdel"){
      if (!confirm("댓글을 삭제할까요?")) return;
      const ok = a === "cdel" ? await rpc("delete_comment", {p_id:Number(v), p_secret:mySecret()}) : await rpc("admin_delete_comment", {p_id:Number(v), p_pass:adminPass()});
      if (!ok) return err("삭제하지 못했습니다.");
      const p = Object.values(TK.posts).flat().find(x => x && x.id === Number(t.dataset.p)); if (p) p.comment_count = Math.max(0, p.comment_count - 1);
      openPost(t.dataset.p); if (S.tab === "talk") renderTalk(true);
    }
    else if (a === "admin"){
      if (adminPass()){ try { sessionStorage.removeItem("tk.admin"); } catch {} renderTalk(); return; }
      if (!sbOn()) return alert("게시판 서버가 아직 연결되지 않았습니다.");
      const pw = prompt("운영자 비밀번호");
      if (!pw) return;
      if (await rpc("admin_check", {p_pass:pw})){ try { sessionStorage.setItem("tk.admin", pw); } catch {} alert("운영자 모드가 켜졌습니다. 이 창을 닫으면 꺼집니다."); renderTalk(); }
      else alert("비밀번호가 틀렸습니다.");
    }
  } catch (e) { err(e.message); }
}
