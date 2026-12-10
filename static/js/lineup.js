// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// lineup.js — 선수 한국어 이름·사진 · 라인업 · 부상 기사 · 농구 · 야구

// ================================================================ 선수 한국어 이름·사진 (위키데이터)
const WD_KEY = "wdPlayers.v4";  // v4: 별칭이 같은 다른 선수(예: Enzo Fernández ↔ 엔조 지단) 대신 정식 이름이 맞는 선수 우선  // v3: 대소문자·악센트 다른 표기도 조회 (예전 "없음" 기록 버림)
let WD = {};
try { WD = JSON.parse(localStorage.getItem(WD_KEY) || "{}") || {}; } catch { WD = {}; }
const wk = (n, occ) => occ + "|" + n;
function playerNames(sum){
  const out = [];
  for (const r of sum?.rosters || []) for (const p of r.roster || []) out.push(p.athlete?.displayName);
  for (const t of sum?.boxscore?.players || []) for (const st of t.statistics || []) for (const a of st.athletes || []) out.push(a.athlete?.displayName);
  for (const t of sum?.injuries || []) for (const i of t.injuries || []) out.push(i.athlete?.displayName);
  return out.filter(Boolean);
}
async function lookupPlayers(names, occ){
  const need = [...new Set(names)].filter(n => !(wk(n, occ) in WD));
  for (let i = 0; i < need.length; i += 60){
    const chunk = need.slice(i, i + 60);
    const alt = new Map();  // 다른 표기 → 원래 이름
    for (const n of chunk){ alt.set(n, n); const v = n.replace(/-(\p{Lu})/gu, (x, c) => "-" + c.toLowerCase()); if (v !== n) alt.set(v, n); const v2 = n.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); if (v2 !== n && !alt.has(v2)) alt.set(v2, n); }
    const vals = [...alt.keys()].map(n => JSON.stringify(n) + "@en").join(" ");
    const q = `SELECT ?name ?item ?en ?sl ?ko ?kow ?img WHERE { VALUES ?name { ${vals} } ?item rdfs:label|skos:altLabel ?name ; wdt:P106 wd:${occ} ; wikibase:sitelinks ?sl .
      OPTIONAL { ?item rdfs:label ?en FILTER(LANG(?en) = "en") }
      OPTIONAL { ?item rdfs:label ?ko FILTER(LANG(?ko) = "ko") }
      OPTIONAL { ?art schema:about ?item ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?kow }
      OPTIONAL { ?item wdt:P18 ?img } }`;
    try {
      const url = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q);
      let r = await fetch(url);
      if (!r.ok && r.status >= 500){ await new Promise(z => setTimeout(z, 1500)); r = await fetch(url); }  // 위키데이터가 가끔 502 → 한 번 더
      if (!r.ok) continue;
      // 같은 이름(별칭 포함)이 여러 명이면: 영어 정식 이름이 같은 선수 → 더 유명한(위키 문서 많은) 선수 순으로 하나만 고름
      const orig = b => alt.get(b.name.value) || b.name.value;
      const lab = b => nameKey(b.en?.value) === nameKey(orig(b)) ? 1 : 0;
      const rows = (await r.json()).results.bindings.sort((a, b) => lab(b) - lab(a) || Number(b.sl?.value || 0) - Number(a.sl?.value || 0));
      chunk.forEach(n => { WD[wk(n, occ)] = 0; });  // 0 = 조회했지만 정보 없음
      const pick = {};
      for (const b of rows){
        const key = wk(orig(b), occ);
        if (pick[key] && pick[key] !== b.item?.value) continue;  // 첫(가장 맞는) 선수 정보만 씀
        pick[key] = b.item?.value;
        const cur = WD[key] || {};
        const k = b.ko || b.kow;  // 한국어 레이블이 없으면 한국어 위키백과 문서 제목
        if (k && !cur.ko) cur.ko = k.value.replace(/\s*\(.*?\)\s*/g, " ").trim();
        if (b.img && !cur.img) cur.img = b.img.value;
        WD[key] = cur;
      }
    } catch { /* 위키데이터 실패 시 영어 이름 그대로 */ }
  }
  try { localStorage.setItem(WD_KEY, JSON.stringify(WD)); } catch {}
}
const curOcc = () => OCC[L().sport];
// 지금 리그 종목에 없으면 다른 종목 조회 결과도 확인 (홈·My에서는 여러 종목이 섞여 나옴)
const wd = (n, occ = curOcc()) => WD[wk(n, occ)] || Object.values(OCC).map(o => WD[wk(n, o)]).find(x => x && x.ko) || null;
const lastName = n => { const p = (n || "").trim().split(/\s+/); return p.length > 1 ? p.slice(1).join(" ") : (n || ""); };
// 이름 순서: 위키백과(위키데이터) 한국어 이름 → 한국 선수 영어 표기 되돌리기 → 발음대로 한글
const koFull = n => nameKo(n) || (wd(n) && wd(n).ko) || krName(n) || (n ? hangul(n, enSport()) : "");
function koShort(n, occ){
  const ko = nameKo(n) || (wd(n, occ) && wd(n, occ).ko), en = lastName(n);
  if (!ko) return krName(n) || hangul(en, enSport());
  const kt = ko.split(/\s+/);
  if (kt.length < 2) return ko;
  return kt.slice(-Math.min(en.split(/\s+/).length, kt.length - 1)).join(" ");
}
const imgOf = (n, w = 120) => { const u = wd(n) && wd(n).img; return u ? u.replace(/^http:/, "https:") + "?width=" + w : null; };
const nameTitle = n => esc(koFull(n) === n ? n : `${koFull(n)} (${n})`);
const headImg = (url, cls = "hs") => url ? `<img class="${cls}" src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : "";

// ================================================================ 축구 라인업
const parseLineups = sum => {
  const evs = {};
  const get = id => evs[id] || (evs[id] = {goals:[], og:[], y:[], r:[], in:null, out:null});
  for (const k of sum.keyEvents || []){
    const t = (k.type || {}).type || "", min = (k.clock || {}).displayValue || "";
    const ps = (k.participants || []).map(p => String((p.athlete || {}).id));
    if (!ps.length) continue;
    if (t === "own-goal") get(ps[0]).og.push(min);
    else if (t.startsWith("goal") || t === "penalty---scored") get(ps[0]).goals.push(min);  // PK 골은 종류 이름이 다름
    else if (t === "yellow-card") get(ps[0]).y.push(min);
    else if (t === "red-card") get(ps[0]).r.push(min);
    else if (t === "substitution"){ get(ps[0]).in = min; if (ps[1]) get(ps[1]).out = min; }
  }
  const out = {};
  for (const r of sum.rosters || []){
    const players = (r.roster || []).map(p => {
      const id = String((p.athlete || {}).id);
      return {id, name:(p.athlete || {}).displayName, no:p.jersey, pos:(p.position || {}).abbreviation || "",
              place:Number(p.formationPlace) || 99, starter:!!p.starter, subIn:!!p.subbedIn, ev:evs[id]};
    });
    fixPos(players, r.formation);
    const used = p => !!(p.subIn || (p.ev && p.ev.in));
    out[r.homeAway] = {teamId:String((r.team || {}).id), formation:r.formation,
      starters:players.filter(p => p.starter),
      subs:players.filter(p => !p.starter).sort((a, b) => used(b) - used(a) || (Number(a.no) || 99) - (Number(b.no) || 99))};
  }
  return out;
};
// ---------------------------------------------------------------- 축구 경기 상세: 주목할 선수 + 결장 의심 선수
// 주목할 선수 = ESPN 경기 데이터의 팀별 득점·도움·슈팅·선방 1위 / 결장 의심 = 최근 주전인데 직전 경기에 안 뛴 선수
// (ESPN은 축구 부상 정보를 거의 주지 않아서 라인업 기록으로 추정)
// ---------------------------------------------------------------- 📰 ESPN 기사로 부상 찾기 (축구)
// 두 팀 선수 명단 × 최근 60일 기사(이 대회 + 5대 리그) 제목·요약에 이름 + 부상 낱말이 있으면 결장 목록에 올림
const INJ_RE = /injur|surgery|ruled out|sidelined|setback|hamstring|ankle|knee|\bACL\b|groin|calf|thigh|fracture|broken|torn|muscle (problem|injury|strain)|concussion|knock|fitness (doubt|concern)|doubt(ful)? for|out (for|until|a few|of|with)/i;
const RET_RE = /back in (full )?training|returns? (to|from) (training|injury)|fit (again|to play)|available again|has recovered/i;
function injSummary(t){
  const part = [["ankle", "발목"], ["knee|ACL", "무릎"], ["hamstring", "햄스트링"], ["groin", "사타구니"], ["calf", "종아리"], ["thigh", "허벅지"], ["foot|toe", "발"], ["shoulder", "어깨"], ["back injury", "허리"], ["concussion|head", "머리"], ["muscle", "근육"]].find(([re]) => new RegExp(re, "i").test(t));
  const bits = [part ? part[1] : "부상"];
  if (/surgery/i.test(t)) bits.push("수술");
  if (/months|season|long-term/i.test(t)) bits.push("수개월 결장");
  else if (/weeks/i.test(t)) bits.push("몇 주 결장");
  else if (/ruled out|will miss|out (for|of)/i.test(t)) bits.push("결장");
  else if (/doubt|knock|fitness/i.test(t)) bits.push("출전 불투명");
  return "부상 기사: " + bits.join(" · ");
}
async function soccerInjNews(m){
  const slugs = [...new Set([L().slug, "eng.1", "esp.1", "ger.1", "ita.1", "fra.1"])];
  const [ros, ...feeds] = await Promise.all([
    Promise.all([m.home.id, m.away.id].map(id => espn(`site/v2/sports/soccer/${L().slug}/teams/${id}/roster`, 3600).catch(() => null))),
    ...slugs.map(sl => espn(`site/v2/sports/soccer/${sl}/news?limit=50`, 1800).catch(() => null))]);
  const since = Date.now() - 60 * 864e5, arts = [];
  const seen = new Set();
  for (const f of feeds) for (const a of f?.articles || []){
    const id = a.id || a.headline; if (seen.has(id)) continue; seen.add(id);
    if (new Date(a.published) < since) continue;
    const text = (a.headline || "") + " · " + (a.description || "");
    if (INJ_RE.test(text)) arts.push({a, text, ret:RET_RE.test(text)});
  }
  arts.sort((x, y) => String(y.a.published).localeCompare(String(x.a.published)));
  const out = {};
  [m.home.id, m.away.id].forEach((tid, i) => {
    const players = (ros[i]?.athletes || []).map(p => ({id:String(p.id), name:p.displayName, pos:p.position?.abbreviation || "", last:p.lastName || String(p.displayName || "").split(" ").slice(-1)[0]}));
    const lastCnt = {}; players.forEach(p => lastCnt[p.last] = (lastCnt[p.last] || 0) + 1);
    const list = [];
    for (const p of players){
      if (!p.name) continue;
      const hit = arts.find(x => x.text.includes(p.name) || (p.last.length >= 4 && lastCnt[p.last] === 1 && new RegExp(`\\b${p.last.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(x.text) && /[A-Z][a-z]+ /.test(x.text) && x.text.includes(p.name.split(" ")[0])));
      if (!hit || hit.ret) continue;  // 가장 최근 기사가 '복귀' 소식이면 뺌
      const d = new Date(hit.a.published);
      list.push({p:{id:p.id, name:p.name, pos:p.pos}, why:injSummary(hit.text), url:hit.a.links?.web?.href || "", head:hit.a.headline, nd:`${d.getMonth() + 1}/${d.getDate()}`, newsInj:true});
    }
    out[tid] = list;
  });
  return out;
}
async function fillSoccerIntel(lg, m, h, a, sum){
  const box = () => { const el = document.getElementById("sintel"); return el && el.dataset.mid === m.id && modal.open && S.modalMatch === m.id ? el : null; };
  const LEAD = [["goals", "⚽ 득점", /^goals$/i], ["goalAssists", "🅰️ 도움", /assist/i], ["totalShots", "🎯 슈팅", /shot/i], ["saves", "🧤 선방", /save/i]];
  const val = (cat, dv) => { const g = String(dv || "").match(/Matches:\s*(\d+),\s*\w+:\s*(\d+)/); return g ? `${g[1]}경기 ${g[2]}${cat === "goals" ? "골" : "도움"}` : `${dv}${cat === "saves" ? "회" : cat === "totalShots" ? "개" : ""}`; };
  const leaders = tid => { const t = (sum?.leaders || []).find(x => String(x.team?.id) === tid); if (!t) return [];
    return LEAD.map(([k, lab, re]) => { const c = (t.leaders || []).find(x => x.name === k || re.test(x.name || "") || re.test(x.displayName || "")); const x = c?.leaders?.[0]; return x ? {lab, name:x.athlete?.displayName, img:x.athlete?.headshot?.href, v:val(k, x.displayValue)} : null; }).filter(Boolean); };
  const absences = async (t, tid) => {
    const games = t.past.filter(e => e.id !== m.id && e.date < m.date).slice(0, 4);
    if (games.length < 2) return [];
    const sums = await Promise.all(games.map(e => getSummary(e, lg).catch(() => null)));
    const lus = sums.map(s => { if (!s) return null; const lu = parseLineups(s); return [lu.home, lu.away].find(x => x && x.teamId === tid && x.starters.length) || null; });
    const last = lus[0]; if (!last) return [];
    const inLast = new Set([...last.starters, ...last.subs].map(p => p.id)), playedLast = new Set([...last.starters, ...last.subs.filter(p => p.subIn || (p.ev && p.ev.in))].map(p => p.id));
    const starts = {}, info = {};
    for (const lu of lus.slice(1)) if (lu) for (const p of lu.starters){ starts[p.id] = (starts[p.id] || 0) + 1; info[p.id] = p; }
    const older = lus.slice(1).filter(Boolean).length;
    const out = [];
    for (const [id, n] of Object.entries(starts)) if (n >= Math.min(2, older) && !playedLast.has(id))
      out.push({p:info[id], why:inLast.has(id) ? "벤치(미출전)" : "명단 제외", n, of:older});
    // 직전 경기 퇴장 → 다음 경기 출장정지 가능
    for (const p of last.starters.concat(last.subs)) if (p.ev && p.ev.r.length) out.push({p, why:"직전 경기 퇴장 · 출장정지 가능", red:true});
    return out.sort((x, y) => (y.red ? 1 : 0) - (x.red ? 1 : 0) || (x.why === "명단 제외" ? -1 : 1) - (y.why === "명단 제외" ? -1 : 1));
  };
  let [ah, aa] = await Promise.all([absences(h, m.home.id).catch(() => []), absences(a, m.away.id).catch(() => [])]);
  // 오늘 라인업이 나왔으면 반영: 선발·교체 투입 = 목록에서 빼기, 벤치 = '오늘 벤치', 명단에 없음 = '오늘 명단 제외(확정)'
  const curLu = sum ? parseLineups(sum) : null, luOK = hasLineup(curLu);
  const applyLu = (list, tid) => {
    const t = luOK && [curLu.home, curLu.away].find(x => x && x.teamId === tid && x.starters.length); if (!t) return list;
    const st = new Set(t.starters.map(p => p.id)), sb = new Map(t.subs.map(p => [p.id, p]));
    return list.filter(x => !st.has(x.p.id) && !(sb.get(x.p.id) && (sb.get(x.p.id).subIn || sb.get(x.p.id).ev?.in)))
      .map(x => ({...x, why:sb.has(x.p.id) ? "이 경기 벤치 (교체 명단)" : x.red ? "출장정지 · 이 경기 명단 제외(확정)" : "이 경기 명단 제외(확정)", conf:!sb.has(x.p.id)}));
  };
  // ESPN 기사에서 부상 소식 찾기 (ESPN은 축구 부상 목록이 거의 비어 있음 · 예: 케인 발목 수술은 기사에만 있음)
  const news = await withTimeout(soccerInjNews(m), 5000).catch(() => null) || {};
  const addNews = (list, tid) => { const have = new Set(list.map(x => x.p.id)); return [...(news[tid] || []).filter(x => !have.has(x.p.id)), ...list.map(x => { const n = (news[tid] || []).find(y => y.p.id === x.p.id); return n ? {...x, why:n.why, url:n.url, nd:n.nd} : x; })]; };
  ah = addNews(ah, m.home.id); aa = addNews(aa, m.away.id);
  ah = applyLu(ah, m.home.id); aa = applyLu(aa, m.away.id);
  const lh = leaders(m.home.id), la = leaders(m.away.id);
  await withTimeout(lookupPlayers([...lh, ...la].map(x => x.name).concat([...ah, ...aa].map(x => x.p.name)), OCC.soccer), 4000);
  const el = box(); if (!el) return;
  // 팀마다 ⭐ 주목 선수 한 명: 득점·도움·슈팅 1위에 가장 많이 이름이 오른 선수 (같으면 득점 1위)
  const pickStar = L1 => { const c = {}; L1.forEach(x => { if (!/선방/.test(x.lab)) c[x.name] = (c[x.name] || 0) + 1; });
    const n = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; if (!n) return null;
    const labs = L1.filter(x => x.name === n).map(x => x.lab.replace(/^\S+\s/, "")); return {name:n, why:`팀 ${labs.join("·")} 1위`}; };
  const col = (t, L1, A1, last) => { const st = pickStar(L1); let first = true; return `<div>${teamHead(m, t.id)}
    ${L1.length ? `<ul class="slead">${L1.map(x => { const on = st && x.name === st.name, tag = on && first ? (first = false, `<span class="sstar"><i>⭐ ${esc(st.why)}</i></span>`) : ""; return `<li class="${on ? "star" : ""}">${tag}${headImg(x.img || imgOf(x.name, 80))}<span class="sl">${x.lab}</span><b title="${nameTitle(x.name)}">${esc(koFull(x.name))}</b><span class="sv">${esc(x.v)}</span></li>`; }).join("")}</ul>` : '<div class="card empty">이번 시즌 선수 기록이 없습니다.</div>'}
    <div class="sabs-h">🚑 ${luOK ? "결장 (이 경기 라인업 반영)" : "결장 의심"} <small class="muted">${luOK ? "라인업 발표됨 · 선발로 나온 선수는 뺐습니다" : last ? `직전 경기(${md(last.date)}) 기준` : ""}</small></div>
    ${A1.length ? `<ul class="inj">${A1.map(x => `<li>${headImg(imgOf(x.p.name, 80))}<span class="inn"><span title="${nameTitle(x.p.name)}">${esc(koFull(x.p.name))}</span><small class="muted">${esc(x.p.pos || "")}${x.n ? ` · 이전 ${x.of}경기 중 ${x.n}경기 선발` : ""}${x.url ? ` · <a href="${esc(x.url)}" target="_blank" rel="noopener" title="${esc(x.head || "")}">📰 ESPN ${esc(x.nd || "")}</a>` : ""}</small></span><span class="stt ${x.url ? "newsinj" : ""}">${esc(x.why)}</span></li>`).join("")}</ul>`
      : `<div class="card empty" style="font-size:12px">${luOK ? "최근 주전이 모두 이 경기 명단에 있습니다." : "최근 주전 중 빠진 선수가 없습니다."}</div>`}</div>`; };
  const lastOf = t => t.past.find(e => e.id !== m.id && e.date < m.date);
  el.innerHTML = `<div class="sec-h"><h3>주목할 선수 · 결장 의심</h3><span class="muted sp">${m.state === "pre" ? "이번 시즌" : "이 경기"} 팀 내 1위 · 결장은 라인업 기록으로 추정(부상·징계·로테이션 구분 불가)</span></div>
    <div class="cols">${col(m.home, lh, ah, lastOf(h))}${col(m.away, la, aa, lastOf(a))}</div>`;
}
const hasLineup = lu => !!lu && ((lu.home?.starters.length || 0) + (lu.away?.starters.length || 0)) > 0;
// ESPN이 선발 포지션을 'SUB'·빈칸으로 보낼 때: 포메이션 + 선발 번호(formationPlace 2~11)로 포지션 채움
// (2026-11-20 유럽·MLS 1,272경기에서 가장 많이 나온 값)
const FP_POS = {"3-1-4-2":"RM LM CD CD-R CD-L CM-R SW CF-R CF-L CM-L","3-4-1-2":"RM LM CD-L CD CD-R CM-R CM-L AM CF-R CF-L","3-4-2-1":"RM LM CD-L CD CD-R CM-R CM-L F CF-R CF-L","3-4-3":"RM LM CD-L CD CD-R CM-R CM-L F CF-R CF-L","3-5-2":"RM LM CD-L CD CD-R CM-R CM-L CF-L CF-R AM","4-1-2-1-2":"RB LB DM CD-R CD-L RM AM CF-L CF-R LM","4-1-3-2":"RB LB SW CD-R CD-L RM CM CF-R CF-L LM","4-1-4-1":"RB LB DM CD-R CD-L RM CM-R F CM-L LM","4-2-3-1":"RB LB LM CD-R CD-L AM-R RM F AM AM-L","4-3-2-1":"RB LB CM CD-R CD-L CM-L CM-R F CF-R CF-L","4-3-3":"RB LB CM CD-R CD-L RM LM F RF LF","4-4-1-1":"RB LB CM-R CD-R CD-L RM CM-L F RCF LM","4-4-2":"RB LB CM-R CD-R CD-L RM CM-L CF-L CF-R LM","4-5-1":"RB LB CM-R CD-R CD-L RM CM-L F AM LM","5-3-2":"RB LB CD-L CD CD-R CM-R CM CF-L CF-R CM-L","5-4-1":"RB LB CD-L CD CD-R RM CM-R F CM-L LM"};
function fixPos(players, formation){
  const ok = p => p.pos && p.pos.toUpperCase() !== "SUB";
  const st = players.filter(p => p.starter);
  if (st.every(ok)) return;
  const map = (FP_POS[formation] || "").split(" ");
  const lines = String(formation || "").split("-").map(Number).filter(n => n > 0);
  const order = st.slice().sort((a, b) => a.place - b.place);
  order.forEach((p, i) => {
    if (ok(p)) return;
    if (p.place === 1 || (!map[1] && i === 0)) { p.pos = "G"; return; }
    if (map[p.place - 2]) { p.pos = map[p.place - 2]; return; }
    // 표에 없는 포메이션: 번호 순서대로 수비·미드·공격 줄에 나눠 담음
    let k = i - 1, ln = 0; while (ln < lines.length - 1 && k >= lines[ln]) k -= lines[ln++];
    p.pos = ln === 0 ? "D" : ln === lines.length - 1 ? "F" : "M";
  });
}
function rowOf(pos){
  pos = pos.toUpperCase();
  if (pos === "G" || pos === "GK") return 0;
  if (/^DM/.test(pos)) return 2;
  if (/^AM/.test(pos)) return 4;
  if (/^(CD|CB|LB|RB|LWB|RWB|WB|SW|D)/.test(pos)) return 1;
  if (/M/.test(pos)) return 3;
  return 5;
}
const sideOf = pos => /^L/i.test(pos) ? 0 : /-L$/i.test(pos) ? 1 : /^R/i.test(pos) ? 4 : /-R$/i.test(pos) ? 3 : 2;  // 바깥(LB·LM) → 안쪽(CD-L) → 가운데 → 오른쪽
function evIcons(e, starter){
  if (!e) return "";
  const o = [];
  e.goals.forEach(t => o.push(`<span class="pg" title="득점 ${esc(t)}">⚽${esc(t)}</span>`));
  e.og.forEach(t => o.push(`<span class="pg og" title="자책골 ${esc(t)}">⚽자책</span>`));
  e.y.forEach(t => o.push(`<i class="card-y" title="경고 ${esc(t)}"></i>`));
  e.r.forEach(t => o.push(`<i class="card-r" title="퇴장 ${esc(t)}"></i>`));
  if (starter && e.out) o.push(`<span class="so" title="교체 아웃">↓${esc(e.out)}</span>`);
  if (!starter && e.in) o.push(`<span class="si" title="교체 투입">↑${esc(e.in)}</span>`);
  return o.join("");
}
function pitch(t, cls){
  if (!t.starters.length) return '<div class="card empty">선발 정보 없음</div>';
  const rows = {};
  t.starters.forEach(p => (rows[rowOf(p.pos)] = rows[rowOf(p.pos)] || []).push(p));
  const keys = Object.keys(rows).map(Number).sort((a, b) => a - b);
  return `<div class="pitch ${cls}">${keys.map(k => `<div class="prow">${rows[k]
    .sort((a, b) => sideOf(a.pos) - sideOf(b.pos) || a.place - b.place)
    .map(p => { const img = imgOf(p.name); return `<div class="pl ${k === 0 ? "gk" : ""}" title="${nameTitle(p.name)} · ${esc(p.pos)}">
      <span class="av ${img ? "has" : ""}"><span class="n">${esc(p.no || "")}</span>${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove('has');this.remove()">` : ""}</span>
      <span class="nm">${esc(koShort(p.name))}</span><span class="pe">${evIcons(p.ev, true)}</span></div>`; }).join("")}</div>`).join("")}</div>`;
}
function subsList(t){
  if (!t.subs.length) return "";
  return `<div class="subs-h">교체 명단</div><ul class="subs">${t.subs.map(p => `<li class="${p.subIn || (p.ev && p.ev.in) ? "" : "unused"}">
    <span class="no">${esc(p.no || "")}</span><span class="nm" title="${nameTitle(p.name)}">${headImg(imgOf(p.name, 64), "sav")}<span>${esc(koFull(p.name))}</span></span><span class="pe">${evIcons(p.ev, false)}</span></li>`).join("")}</ul>`;
}
function lineupCol(team, t, cls, note = "", withSubs = true){
  t = t || {starters:[], subs:[]};
  return `<div class="lu"><div class="lu-h">${logo(team.logo)}<span>${esc(ko(team.name))}</span><span class="fm">${esc(t.formation || "")}</span></div>
    ${note}${pitch(t, cls)}${withSubs ? subsList(t) : ""}</div>`;
}
function lineupSection(m, lu){
  if (hasLineup(lu)) return `<div class="sec"><div class="sec-h"><h3>라인업</h3><span class="muted sp">${m.state === "pre" ? "발표된 선발 명단" : "⚽ 득점 · 🟨 경고 · ↓ 교체 아웃 · ↑ 교체 투입"}</span></div>
    <div class="lineups">${lineupCol(m.home, lu.home, "home")}${lineupCol(m.away, lu.away, "away")}</div></div>`;
  if (m.state === "pre") return `<div class="sec"><div class="sec-h"><h3>라인업</h3></div>
    <div class="card empty">아직 라인업이 발표되지 않았습니다. 보통 킥오프 약 1시간 전에 발표됩니다.</div>
    <div id="prev-lu" data-mid="${m.id}"><div class="loading">직전 경기 선발 라인업을 불러오는 중…</div></div></div>`;
  if (m.sumFailed) return `<div class="sec"><div class="sec-h"><h3>라인업</h3></div><div class="card empty">경기 상세 정보를 불러오지 못했습니다.
    <div style="margin-top:8px"><button class="btn" data-match="${m.id}">↻ 다시 시도</button></div></div></div>`;
  return `<div class="sec"><div class="sec-h"><h3>라인업</h3></div><div class="card empty">이 경기의 라인업 정보가 없습니다.</div></div>`;
}
function goalsLine(m, sum){
  if (!sum || m.state === "pre") return "";
  const gs = {home:[], away:[]};
  for (const k of sum.keyEvents || []){
    const t = (k.type || {}).type || "";
    const pk = t === "penalty---scored";  // ESPN은 PK 골을 'goal'이 아닌 이 종류로 보냄
    if (!(t.startsWith("goal") || t === "own-goal" || pk)) continue;
    const tid = String((k.team || {}).id), side = tid === m.home.id ? "home" : tid === m.away.id ? "away" : null;
    const who = ((k.participants || [])[0] || {}).athlete?.displayName;
    if (side && who) gs[side].push(`${esc(koShort(who))} ${esc((k.clock || {}).displayValue || "")}${t === "own-goal" ? " (자책)" : pk ? " (PK)" : ""}`);
  }
  if (!gs.home.length && !gs.away.length) return "";
  return `<div class="goals"><div>${gs.home.join("<br>")}</div><div>⚽</div><div>${gs.away.join("<br>")}</div></div>`;
}
async function fillPrevLineups(m, h, a){
  const prev = t => t.past.find(e => e.id !== m.id && e.date < m.date);
  const ph = prev(h), pa = prev(a);
  const [sh, sa] = await Promise.all([ph ? getSummary(ph).catch(() => null) : null, pa ? getSummary(pa).catch(() => null) : null]);
  await withTimeout(lookupPlayers([...playerNames(sh), ...playerNames(sa)], OCC.soccer), 6000);
  const box = document.querySelector(`#prev-lu[data-mid="${m.id}"]`);
  if (!box || S.modalMatch !== m.id) return;
  const pick = (sum, tid) => { if (!sum) return null; const lu = parseLineups(sum); return [lu.home, lu.away].find(x => x && x.teamId === tid && x.starters.length) || null; };
  const th = pick(sh, m.home.id), ta = pick(sa, m.away.id);
  if (!th && !ta){ box.innerHTML = ""; return; }
  const note = (ev, tid) => { const r = ev && resultFor(ev, tid); return r ? `<div class="note lu-note">${dShort(ev.date)} vs ${esc(ko(r.op.name))} ${r.gf}-${r.ga} · ${esc(compKo(ev.competition))}</div>` : ""; };
  box.innerHTML = `<div class="sec-h" style="margin-top:14px"><h3>직전 경기 선발 라인업</h3><span class="muted sp">예상 라인업이 아닌 참고용</span></div>
    <div class="lineups">${th ? lineupCol(m.home, th, "home", note(ph, m.home.id), false) : '<div class="card empty">정보 없음</div>'}${ta ? lineupCol(m.away, ta, "away", note(pa, m.away.id), false) : '<div class="card empty">정보 없음</div>'}</div>`;
}

// ================================================================ 농구·야구 공통
function orderTeams(m, list, idOf){
  return [m.home.id, m.away.id].map(id => list.find(x => String(idOf(x)) === id)).filter(Boolean);
}
const teamHead = (m, tid) => { const t = tid === m.home.id ? m.home : m.away; return `<div class="lu-h">${logo(t.logo)}<span>${esc(ko(t.name))}</span><span class="fm">${tid === m.home.id ? "홈" : "원정"}</span></div>`; };
function playerCell(a, extra = ""){
  const nm = a.athlete?.displayName || "", hs = a.athlete?.headshot?.href || imgOf(nm, 80);
  return `<td class="pn"><span class="pn-in">${extra}${headImg(hs)}<span title="${nameTitle(nm)}" data-pn="${esc(nm)}">${esc(koFull(nm))}</span><small>${esc(a.position?.abbreviation || a.athlete?.position?.abbreviation || "")}</small></span></td>`;
}
function injuriesBlock(m, sum){
  const teams = orderTeams(m, sum?.injuries || [], x => x.team?.id).filter(t => (t.injuries || []).length);
  if (!teams.length) return "";
  return `<div class="sec"><div class="sec-h"><h3>부상·결장 선수</h3></div><div class="cols">${teams.map(t => `<div>${teamHead(m, String(t.team.id))}
    <ul class="inj">${t.injuries.map(i => `<li>${headImg(i.athlete?.headshot?.href || imgOf(i.athlete?.displayName, 80))}<span title="${nameTitle(i.athlete?.displayName)}">${esc(koFull(i.athlete?.displayName))}</span>
      <small class="muted">${esc((i.details || {}).type || "")}</small><span class="stt">${esc(INJ[i.status] || i.status || "")}</span></li>`).join("")}</ul></div>`).join("")}</div></div>`;
}

// ---------------------------------------------------------------- 농구
const BB_COLS = [["MIN","출전"],["PTS","득점"],["REB","리바"],["AST","어시"],["STL","스틸"],["BLK","블록"],["TO","턴오버"],["FG","야투"],["3PT","3점"],["FT","자유투"],["+/-","+/-"]];
function basketballSection(m, sum){
  const teams = orderTeams(m, sum?.boxscore?.players || [], x => x.team?.id).filter(t => (t.statistics?.[0]?.athletes || []).length);
  if (!teams.length && m.state !== "post")  // 경기 전·기록 나오기 전: 예상 선발 + 전체 명단 (fillBbPre가 채움)
    return `<div class="sec"><div class="sec-h"><h3>출전 예상 선수</h3><span class="muted sp">예상 선발은 직전 경기 선발 기준 · 실제 선발은 경기 30분 전쯤 확정</span></div>
      <div id="bb-pre" data-mid="${esc(m.id)}"><div class="card empty">선수 명단을 불러오는 중…</div></div></div>` + injuriesBlock(m, sum);
  if (!teams.length){
    const msg = "이 경기의 선수 기록이 없습니다.";
    return `<div class="sec"><div class="sec-h"><h3>선수 기록</h3></div><div class="card empty">${msg}</div></div>` + injuriesBlock(m, sum);
  }
  const html = teams.map(t => {
    const st = t.statistics[0], lab = st.names || st.labels || [];
    const cols = BB_COLS.filter(([k]) => lab.includes(k));
    const top = Math.max(...st.athletes.map(a => Number(a.stats?.[lab.indexOf("PTS")]) || 0));
    const row = a => {
      if (a.didNotPlay || !(a.stats || []).length) return `<tr class="dnp">${playerCell(a)}<td colspan="${cols.length}" class="tl">${esc(({"COACH'S DECISION":"감독 결정","DNP-COACH'S DECISION":"감독 결정","INJURED":"부상","NOT WITH TEAM":"팀 미합류","ILLNESS":"컨디션 난조","SUSPENDED":"출장 정지","PERSONAL REASONS":"개인 사정","REST":"휴식"})[String(a.reason || "").toUpperCase().replace(/^DNP-\s*/, "")] || a.reason || "출전하지 않음")}</td></tr>`;
      return `<tr>${playerCell(a)}${cols.map(([k]) => { const v = a.stats[lab.indexOf(k)]; return `<td class="${k === "PTS" && Number(v) === top && top > 0 ? "hi" : ""}">${esc(v ?? "")}</td>`; }).join("")}</tr>`;
    };
    const starters = st.athletes.filter(a => a.starter), bench = st.athletes.filter(a => !a.starter);
    return `<div class="sec">${teamHead(m, String(t.team.id))}<div class="box-wrap"><table class="box">
      <thead><tr><th class="tl">선수</th>${cols.map(([, h]) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody><tr class="grp-row"><td colspan="${cols.length + 1}">선발</td></tr>${starters.map(row).join("")}
      <tr class="grp-row"><td colspan="${cols.length + 1}">벤치</td></tr>${bench.map(row).join("")}</tbody></table></div></div>`;
  }).join("");
  return `<div class="sec"><div class="sec-h"><h3>선수 기록</h3><span class="muted sp">출전 시간(분) · 득점 최다 선수 굵게</span></div></div>${html}`;
}

// 경기 전 농구: 팀 명단(ESPN roster) + 직전 경기 선발로 '예상 선발'을 만들고 나머지는 벤치로
async function fillBbPre(m, h, a){
  const Lg = L(), prevOf = t => t.past.find(e => e.id !== m.id && e.date < m.date);
  const ph = prevOf(h), pa = prevOf(a);
  const roster = tid => espn(`site/v2/sports/basketball/${Lg.slug}/teams/${tid}/roster`, 1800).catch(() => null);
  const [rh, ra, sh, sa] = await Promise.all([roster(m.home.id), roster(m.away.id), ph ? getSummary(ph).catch(() => null) : null, pa ? getSummary(pa).catch(() => null) : null]);
  const flat = r => (r?.athletes || []).flatMap(x => x.items || [x]);
  await withTimeout(lookupPlayers([...flat(rh), ...flat(ra)].map(x => x.displayName), OCC.basketball), 6000);
  const box = document.querySelector(`#bb-pre[data-mid="${m.id}"]`);
  if (!box || S.modalMatch !== m.id) return;
  const team = (tid, r, psum, pev) => {
    const pt = (psum?.boxscore?.players || []).find(x => String(x.team?.id) === tid), st = pt?.statistics?.[0], lab = st?.names || [];
    const pa = st?.athletes || [], prevOfId = id => pa.find(y => String(y.athlete?.id) === id);
    let list = flat(r).map(p => ({id:String(p.id), name:p.displayName, pos:p.position?.abbreviation || "", no:p.jersey || "", img:p.headshot?.href, inj:(p.injuries || [])[0]?.status || ""}));
    if (!list.length) list = pa.map(x => ({id:String(x.athlete.id), name:x.athlete.displayName, pos:x.athlete.position?.abbreviation || "", no:x.athlete.jersey || "", img:x.athlete.headshot?.href, inj:""}));
    if (!list.length) return "";
    const out = p => /^(Out|Suspension)$|IL/i.test(p.inj);
    const min = p => { const x = prevOfId(p.id); return x && (x.stats || []).length ? Number(x.stats[lab.indexOf("MIN")]) || 0 : null; };
    const starters = list.filter(p => prevOfId(p.id)?.starter && !out(p));
    const rest = list.filter(p => !starters.includes(p)).sort((x, y) => out(x) - out(y) || (min(y) ?? -1) - (min(x) ?? -1));
    // 직전 선발 중 결장자가 있으면 직전 경기 출전 시간이 가장 긴 벤치 선수로 채움
    if (starters.length) while (starters.length < 5 && rest.length && !out(rest[0]) && min(rest[0]) != null){ const x = rest.shift(); x.alt = true; starters.push(x); }
    const row = p => `<tr class="${out(p) ? "dnp" : ""}"><td class="pn"><span class="pn-in">${headImg(p.img || imgOf(p.name, 80))}<span title="${nameTitle(p.name)}" data-pn="${esc(p.name)}">${esc(koFull(p.name))}</span><small>${esc(p.pos)}</small></span></td>
      <td class="hide-sm">${esc(p.no)}</td><td>${min(p) ?? "-"}</td><td class="tl">${p.inj ? `<span class="bst ${out(p) ? "out" : ""}">${esc(INJ[p.inj] || p.inj)}</span>` : p.alt ? '<span class="bst alt">대체<span class="lg"> 선발 예상</span></span>' : ""}</td></tr>`;
    const r5 = pev && resultFor(pev, tid);
    const note = r5 ? `<div class="note lu-note">직전 경기: ${dShort(pev.date)} vs ${esc(ko(r5.op.name))} ${r5.gf}-${r5.ga} · '직전 출전'은 그 경기 출전 시간(분)</div>` : "";
    return `<div class="sec">${teamHead(m, tid)}<div class="box-wrap"><table class="box bbpre">
      <thead><tr><th class="tl">선수</th><th class="hide-sm">번호</th><th>직전<br>출전</th><th class="tl">상태</th></tr></thead>
      <tbody><tr class="grp-row"><td colspan="4">예상 선발</td></tr>${starters.length ? starters.map(row).join("") : '<tr><td colspan="4" class="tl muted">직전 경기 정보가 없습니다</td></tr>'}
      <tr class="grp-row"><td colspan="4">벤치·명단</td></tr>${rest.map(row).join("")}</tbody></table></div>${note}</div>`;
  };
  const th = team(m.home.id, rh, sh, ph), ta = team(m.away.id, ra, sa, pa), html = th && ta ? `<div class="bbvs">${th}${ta}</div>` : th + ta;  // 왼쪽 홈 · 오른쪽 원정
  box.innerHTML = html || '<div class="card empty">선수 명단 정보가 없습니다.</div>';
  markKeyStars(m.id);
}

// ---------------------------------------------------------------- 야구
const BAT_COLS = [["AB","타수"],["R","득점"],["H","안타"],["RBI","타점"],["HR","홈런"],["BB","볼넷"],["K","삼진"],["AVG","타율"]];
const PIT_COLS = [["IP","이닝"],["H","피안타"],["R","실점"],["ER","자책"],["BB","볼넷"],["K","삼진"],["HR","피홈런"],["PC","투구수"],["ERA","평균자책"]];
// 쿼터(농구)·이닝(야구)별 점수표. rows: [{name, logo, ls:[숫자…], total, hits, errors, side}]
function periodTable(sp, rows, live, period, compact){
  const bb = sp === "basketball";
  const n = Math.max(bb ? 4 : 9, ...rows.map(r => r.ls.length));
  const lab = i => bb ? (i < 4 ? `${i + 1}Q` : `OT${i > 4 ? i - 3 : ""}`) : String(i + 1);
  const cur = live ? (Number(period) || Math.max(...rows.map(r => r.ls.length))) - 1 : -1;
  const tail = bb ? ["합"] : ["R", "H", "E"];
  const short = n => { const k = ko(n), p = k.split(" "); return p.length > 1 ? p[p.length - 1] : k; };
  // 합산 줄: 쿼터(이닝)마다 두 팀 점수 합 + 전체 합 (언더오버 볼 때)
  const num = v => v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
  const add = (a, b) => a == null && b == null ? "" : (a ?? 0) + (b ?? 0);
  const sumRow = () => rows.length !== 2 ? "" : `<tr class="sumrow"><td class="ptm"><span class="ptn"><span>합산</span></span></td>${[...Array(n)].map((_, i) =>
      `<td class="${i === cur ? "cur" : ""}">${add(num(rows[0].ls[i]), num(rows[1].ls[i]))}</td>`).join("")}<td class="tot">${add(num(rows[0].total), num(rows[1].total))}</td>${bb ? "" : `<td>${add(num(rows[0].hits), num(rows[1].hits))}</td><td>${add(num(rows[0].errors), num(rows[1].errors))}</td>`}</tr>`;
  return `<div class="ptwrap"><table class="ptab ${compact ? "cp" : ""} ${bb ? "" : "bsb"}"><thead><tr><th class="ptm"></th>${[...Array(n)].map((_, i) => `<th class="${i === cur ? "cur" : ""}">${lab(i)}</th>`).join("")}${tail.map(t => `<th class="tot">${t}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(r => `<tr><td class="ptm"><span class="ptn">${logo(r.logo)}<span>${esc(compact ? short(r.name) : ko(r.name))}</span>${r.side ? `<small>${r.side}</small>` : ""}</span></td>${[...Array(n)].map((_, i) => { const v = r.ls[i];
      return `<td class="${i === cur ? "cur" : ""}">${v == null || v === "" ? "" : esc(Number.isFinite(Number(v)) ? Number(v) : v)}</td>`; }).join("")}
      <td class="tot">${esc(r.total ?? "")}</td>${bb ? "" : `<td>${esc(r.hits ?? "")}</td><td>${esc(r.errors ?? "")}</td>`}</tr>`).join("")}${sumRow()}</tbody></table></div>`;
}
function lineScore(m, sum){
  const comps = sum?.header?.competitions?.[0]?.competitors || [];
  const rows = orderTeams(m, comps, c => c.team?.id || c.id).filter(c => (c.linescores || []).length);
  if (rows.length < 2) return "";
  const sp = L().sport, st = sum?.header?.competitions?.[0]?.status || {};
  const rs = rows.map(c => ({name:c.team?.displayName, logo:c.team?.logo || (c.team?.logos || [{}])[0]?.href, ls:c.linescores.map(v => v.displayValue ?? v.value),
    total:c.score, hits:c.hits, errors:c.errors, side:String(c.team?.id || c.id) === m.home.id ? "홈" : "원정"}));
  return `<div class="sec"><div class="sec-h"><h3>${sp === "basketball" ? "쿼터별 점수" : "이닝별 점수"}</h3></div>${periodTable(sp, rs, m.state === "in", st.period)}</div>`;
}
function probablesBlock(m){
  const p = [m.home, m.away];
  if (!p.some(t => t.probable)) return "";
  return `<div class="sec"><div class="sec-h"><h3>선발 투수 예고</h3></div><div class="prob">${p.map(t => `<div class="card">
    ${headImg(t.probable?.img || imgOf(t.probable?.name, 96))}<div><div class="muted" style="font-size:12px">${esc(ko(t.name))}</div>
    <b title="${nameTitle(t.probable?.name || "")}">${esc(t.probable ? koFull(t.probable.name) : "미정")}</b>${t.probable?.stat ? `<div class="note">${esc(t.probable.stat)}</div>` : ""}</div></div>`).join("")}</div></div>`;
}
function baseballSection(m, sum){
  const teams = orderTeams(m, sum?.boxscore?.players || [], x => x.team?.id);
  const has = teams.some(t => (t.statistics || []).some(s => (s.athletes || []).length));
  if (!has){
    const msg = m.state === "pre" ? "타순은 보통 경기 몇 시간 전에 발표됩니다." : "이 경기의 선수 기록이 없습니다.";
    return probablesBlock(m) + `<div class="sec"><div class="sec-h"><h3>타순·투수 기록</h3></div><div class="card empty">${msg}</div></div>` + injuriesBlock(m, sum);
  }
  const html = teams.map(t => {
    const bat = (t.statistics || []).find(s => s.type === "batting"), pit = (t.statistics || []).find(s => s.type === "pitching");
    const table = (st, defs, isBat) => {
      if (!st || !(st.athletes || []).length) return "";
      const lab = st.names || st.labels || [], cols = defs.filter(([k]) => lab.includes(k));
      const rows = st.athletes.map(a => {
        const sub = isBat && !a.starter;
        const bo = isBat ? `<span class="bo">${a.starter && a.batOrder ? a.batOrder : ""}</span>` : "";
        return `<tr class="${sub ? "sub" : ""}">${playerCell(a, bo)}${cols.map(([k]) => `<td>${esc((a.stats || [])[lab.indexOf(k)] ?? "")}</td>`).join("")}</tr>`;
      }).join("");
      return `<div class="box-wrap" style="margin-top:8px"><table class="box"><thead><tr><th class="tl">${isBat ? "타자" : "투수"}</th>${cols.map(([, h]) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
    };
    return `<div class="sec">${teamHead(m, String(t.team.id))}${table(bat, BAT_COLS, true)}${table(pit, PIT_COLS, false)}</div>`;
  }).join("");
  return `<div class="sec"><div class="sec-h"><h3>타순·투수 기록</h3><span class="muted sp">숫자는 타순, 들여쓴 선수는 교체 출전</span></div></div>${html}`;
}
