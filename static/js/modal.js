// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// modal.js — 팝업(모달): 팀 정보 · 부상자 · 배당 · 경기 상세

// ================================================================ 모달
const modal = $("#modal");
function openModal(html){ $("#mbody").innerHTML = html; if (!modal.open){ modal.showModal(); modal.scrollTop = 0; } }
// 경기 상세 등 긴 창: 400px 넘게 내리면 ▲ 맨 위
modal.addEventListener("scroll", () => modal.classList.toggle("scrolled", modal.scrollTop > 400), {passive:true});
document.getElementById("mtop").onclick = () => modal.scrollTo({top:0, behavior:"smooth"});
// ▶ 하이라이트: 유튜브 검색으로 연결만 (영상 삽입·저장 안 함)
function hlLinks(m){
  if (m.state !== "post") return "";
  const d = new Date(m.date), ds = `${d.getMonth() + 1}월 ${d.getDate()}일`;
  const yt = q => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
  const kq = `${ko(m.home.name)} ${ko(m.away.name)} 하이라이트`, eq = `${m.home.name} vs ${m.away.name} highlights ${d.getFullYear()}`;
  return `<div class="hlrow"><a class="hlbtn" href="${esc(yt(kq))}" target="_blank" rel="noopener">▶ 하이라이트</a><a class="hlbtn en" href="${esc(yt(eq))}" target="_blank" rel="noopener">▶ 영어 영상</a><span class="muted">유튜브 검색 · ${ds} 경기</span></div>`;
}
// summary.seasonseries(축구: 최근 5번 맞대결 / NBA·MLB: 시즌 시리즈) → 팀 일정과 같은 모양
function seriesEvents(sum){
  const out = [];
  for (const sr of sum?.seasonseries || []) for (const e of sr.events || []){
    if (e.status !== "post" && !e.statusType?.completed) continue;
    const c = e.competitors || [], H = c.find(x => x.homeAway === "home"), A = c.find(x => x.homeAway === "away");
    if (!H || !A || H.score == null || A.score == null) continue;
    const t = x => ({id:String(x.team?.id), name:x.team?.displayName, logo:x.team?.logo, score:Number(x.score), winner:x.winner});
    const cn = String(e.competitionName || "").replace(/^\d{4}([-\/]\d{2,4})?\s+/, "");  // "2013/14 Spanish Copa del Rey" → "Spanish Copa del Rey"
    // 대회 이름을 모르면 ESPN 링크의 리그 코드(esp.1 등)로 앱 리그를 찾아 그 대회로
    let comp = COMP[cn] ? cn : "";
    if (!comp){ const ab = (e.links || []).map(l => (String(l.href || "").match(/leagueAbbrev=([\w.]+)/) || [])[1]).find(Boolean), lgx = ab && Object.values(LEAGUES).find(x => x.slug === ab); if (lgx && lgx.comp) comp = lgx.comp; }
    out.push({id:"s" + e.id, date:e.date, home:t(H), away:t(A), status:e.statusType?.name || "", neutral:!!e.neutralSite, competition:comp});
  }
  return out;
}
// 상대 전적 요약: 승무패 · 평균 득실 · 언오버 · 양팀 득점
// 상대 전적 줄: 날짜 · 대회 | 홈팀 점수 - 점수 원정팀 (이긴 팀 굵게) | 이 경기 홈팀 기준 승/무/패
function h2hList(rs, m){
  const me = ko(m.home.name);
  return `<ul class="h2hl">${rs.map(r => { const e = r.ev, ok = e.id && !String(e.id).startsWith("s") && e.home && e.away; if (ok) EVX[S.lg + "|" + e.id] = e;
    const hs = Number(e.home.score), as = Number(e.away.score), hw = hs > as || (hs === as && e.home.winner), aw = as > hs || (hs === as && e.away.winner);
    return `<li${ok ? ` class="go" data-match="${esc(e.id)}" title="눌러서 경기 상세 보기"` : ""}>
      <span class="d">${dShort(e.date)}</span><span class="c">${esc(compKo(e.competition) || (String(e.id).startsWith("s") ? "" : L().short))}</span>
      <span class="hm"><span class="${hw ? "w" : ""}">${esc(ko(e.home.name))}</span>${logo(e.home.logo)}<b>${hs} - ${as}</b>${logo(e.away.logo)}<span class="${aw ? "w" : ""}">${esc(ko(e.away.name))}</span>${r.pk ? `<small>${r.pk}</small>` : ""}</span>
      <span class="who" title="${esc(me)} 기준">${badge(r.r)}</span></li>`; }).join("")}</ul>`;
}
function h2hSummary(rs, sp, line, m){
  const n = rs.length, W = rs.filter(r => r.r === "W").length, D = rs.filter(r => r.r === "D").length, Lx = n - W - D;
  const gf = rs.reduce((a, r) => a + r.gf, 0), ga = rs.reduce((a, r) => a + r.ga, 0), tot = (gf + ga) / n;
  const items = [[`${W}승${sp === "soccer" ? ` ${D}무` : ""} ${Lx}패`, m ? `${ko(m.home.name)} 전적` : "전적"], [`${(gf / n).toFixed(1)} : ${(ga / n).toFixed(1)}`, m ? `평균 득실 (${ko(m.home.name)} : ${ko(m.away.name)})` : "평균 득실"], [(tot).toFixed(1), "평균 합계"]];
  if (sp === "soccer") items.push([`${rs.filter(r => r.gf + r.ga > 2.5).length}/${n}`, "2.5골 오버"], [`${rs.filter(r => r.gf > 0 && r.ga > 0).length}/${n}`, "양팀 득점"]);
  if (!isNaN(line) && line && !(sp === "soccer" && line === 2.5)) items.push([`${rs.filter(r => r.gf + r.ga > line).length}/${n}`, `${line} 오버`]);
  return `<div class="h2hs">${items.map(([v, k]) => `<div><b>${v}</b><small>${k}</small></div>`).join("")}</div>`;
}
// 팀 일정·맞대결 줄에서 누른 경기: 리그 일정에 없어도 경기 상세를 열 수 있게 보관
const EVX = {};
function resList(rs){
  if (!rs.length) return '<div class="card empty">기록이 없습니다.</div>';
  return `<ul class="res">${rs.map(r => { const ok = r.ev.id && !String(r.ev.id).startsWith("s") && r.ev.home && r.ev.away; if (ok) EVX[S.lg + "|" + r.ev.id] = r.ev;
    return `<li${ok ? ` class="go" data-match="${esc(r.ev.id)}" title="눌러서 경기 상세 보기"` : ""}>
    <span class="d">${dShort(r.ev.date)}</span><span class="c" title="${esc(r.ev.competition)}">${esc(compKo(r.ev.competition) || L().short)}</span>
    <span class="ha">${venueKo(r.ev, r.home)}</span>
    <span class="o">${logo(r.op.logo)}<span>${esc(ko(r.op.name))}</span></span>
    <span class="s">${r.gf} - ${r.ga}${r.pk ? `<small>${r.pk}</small>` : ""}</span>${badge(r.r)}</li>`; }).join("")}</ul>`;
}
const rankText = info => info && info.groupLabel ? `${info.groupLabel} ${info.rank}위` : "";

async function openTeam(id, n = 5){
  S.modalMatch = null; S.hm = {t:String(id)}; saveHash();
  if (L().national && !FIFA.map) await withTimeout(loadFifa(), 2500);
  const lg = S.lg, info = infoOf(id) || {};
  openModal(`<div class="loading">${esc(ko(info.name))} 데이터를 불러오는 중…</div>`);
  try {
    const t = await getTeam(id);
    if (lg !== S.lg) return;
    const all = t.past.filter(e => !compOnly() || e.competition === L().comp).map(e => resultFor(e, id)).filter(Boolean);  // 이 대회 경기만
    const rs = all.slice(0, n);
    const start = D().start ? D().start.slice(0, 10) : "0000";
    const season = all.filter(r => dkey(r.ev.date) >= start && (L().scope !== "all" || r.ev.competition === L().comp));
    const name = info.name || t.name, sp = L().sport;
    const line = info.id ? (sp === "soccer"
      ? `${L().short} ${info.p}경기 ${info.w}승 ${info.d}무 ${info.l}패 · ${info.gf}득 ${info.ga}실 · 승점 ${info.pts}`
      : `${info.w}승 ${info.l}패 · 승률 ${info.pct} · 게임차 ${info.gb} · ${streakKo(info.streak)}`) : "";
    openModal(`
      <div class="m-head">${logo(info.logo || t.logo, "big")}<div>
        <h2>${esc(ko(name))} ${favBtn(lg, id, name, info.logo || t.logo)}</h2>
        <div>${info.id ? `<span class="pill">${esc(rankText(info))}</span> ` : ""}${L().national ? fifaPill(name) + " " : ""}<span class="muted">${esc(line)}</span></div>
        ${info.zone ? `<div class="note">현재 순위 기준: ${esc(info.zone)}</div>` : ""}
      </div></div>
      <div id="intel" data-tid="${id}"><div class="loading">주목할 선수·부상자·뉴스를 불러오는 중…</div></div>
      <div class="sec"><div class="sec-h"><h3>최근 ${n}경기${compOnly() ? ` (${esc(L().short)} 경기만)` : L().scope === "all" ? " (모든 대회)" : ""}</h3>
        <span class="sp chips"><button class="chip ${n === 5 ? "on" : ""}" data-team="${id}" data-n="5">5경기</button><button class="chip ${n === 10 ? "on" : ""}" data-team="${id}" data-n="10">10경기</button></span></div>
        ${kpis(stats(rs), `최근 ${rs.length}경기`)}${resList(rs)}</div>
      <div class="sec"><div class="sec-h"><h3>이번 시즌 ${esc(L().short)}</h3></div>${kpis(stats(season), `${season.length}경기`)}</div>
      <div class="sec"><div class="sec-h"><h3>다음 경기</h3></div>
        ${t.upcoming.length ? `<ul class="res fx">${t.upcoming.slice(0, 5).map(e => { const home = e.home.id === id, op = home ? e.away : e.home; return `<li>
          <span class="d">${dFull(e.date)}</span><span class="c">${esc(compKo(e.competition) || L().short)}</span><span class="ha">${venueKo(e, home)}</span>
          <span class="o">${logo(op.logo)}<span>${esc(ko(op.name))}</span></span></li>`; }).join("")}</ul>` : '<div class="card empty">예정된 경기가 없습니다.</div>'}</div>`);
    fillIntel(lg, id, t);
  } catch (e) { openModal(errBox(e)); }
}

// ---------------------------------------------------------------- 팀 정보: 주목할 선수 · 부상자 · 뉴스 (팀 창 열 때마다 최신으로)
const flatRoster = r => (r && r.athletes || []).flatMap(a => a.items ? a.items : [a]);
const statMap = (names, vals) => { const o = {}; (names || []).forEach((k, i) => { o[k] = vals[i]; }); return o; };
const num = v => { const n = parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : 0; };
const md = iso => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()}`; };
const timeAgo = iso => { const s = (Date.now() - new Date(iso)) / 1000; if (!isFinite(s)) return "";
  return s < 60 ? "방금 전" : s < 3600 ? Math.round(s / 60) + "분 전" : s < 86400 ? Math.round(s / 3600) + "시간 전" : Math.round(s / 86400) + "일 전"; };

async function keyPlayers(lg, id, roster){
  const sp = LEAGUES[lg].sport, list = flatRoster(roster);
  if (!list.length) return [];
  if (sp === "soccer"){
    const all = list.map(a => {
      const cats = ((a.statistics || {}).splits || {}).categories || [];
      const s = {}; for (const c of cats) for (const x of c.stats || []) s[x.name] = x.value;
      const g = s.totalGoals || 0, as = s.goalAssists || 0, ap = s.appearances || 0;
      return {a, g, as, score:g * 3 + as * 2 + ap * .1 + (s.shotsOnTarget || 0) * .2,
        stats:[["출전", ap], ["골", g], ["도움", as], ["유효슈팅", s.shotsOnTarget ?? "-"]]};
    }).filter(x => x.score > 0).sort((x, y) => y.score - x.score);
    // ⭐ 핵심 선수: 팀 전체 골에서 혼자 차지하는 비중이 큰 선수
    const tg = all.reduce((t, x) => t + x.g, 0);
    const gsort = all.map(x => x.g).sort((a, b) => b - a), psort = all.map(x => x.g + x.as).sort((a, b) => b - a);
    for (const x of all){
      if (x.g < gsort[1] * 1.5 && x.g + x.as < psort[1] * 1.5) continue;  // 비슷한 선수가 또 있으면 '혼자 캐리'가 아님
      const gs = tg ? x.g / tg : 0, ps = tg ? (x.g + x.as) / tg : 0;
      if (x.g >= 4 && gs >= .3) x.star = `팀 골의 ${Math.round(gs * 100)}% 혼자 넣음`;
      else if (x.g + x.as >= 6 && ps >= .45) x.star = `팀 골의 ${Math.round(ps * 100)}%에 관여 (골+도움)`;
    }
    // 팀마다 최소 한 명: 크게 앞선 선수가 없으면 공격 포인트(골+도움) 1위
    if (all.length && !all.some(x => x.star)){ const t = all.slice().sort((x, y) => (y.g + y.as) - (x.g + x.as) || y.g - x.g)[0];
      if (t.g + t.as > 0) t.star = `팀 공격 포인트 1위 (${t.g}골 ${t.as}도움)`; }
    return all.slice(0, 4);
  }
  // 농구·야구: 선수별 시즌 기록 (1시간 캐시)
  const path = a => `common/v3/sports/${sp}/${LEAGUES[lg].slug}/athletes/${a.id}/overview`;
  const out = [];
  for (let i = 0; i < list.length; i += 10)
    await Promise.all(list.slice(i, i + 10).map(a => espn(path(a), 3600).then(o => { if (o && o.statistics) out.push({a, st:o.statistics}); }).catch(() => {})));
  const rows = out.map(({a, st}) => {
    const split = (st.splits || []).find(x => /Regular|Season/i.test(x.displayName || "") && !/Career/i.test(x.displayName || "")) || (st.splits || [])[0];
    if (!split) return null;
    const m = statMap(st.names, split.stats);
    if (sp === "basketball"){
      if (!num(m.gamesPlayed)) return null;
      return {a, ppg:num(m.avgPoints), gp:num(m.gamesPlayed), score:num(m.avgPoints) + num(m.avgRebounds) * .5 + num(m.avgAssists) * .7,
        stats:[["득점", m.avgPoints], ["리바", m.avgRebounds], ["어시", m.avgAssists], ["야투%", m.fieldGoalPct], ["경기", m.gamesPlayed]]};
    }
    const pitch = /Pitch/i.test(st.displayName || "") || m.ERA != null || m.earnedRunAverage != null;
    if (pitch){
      const ipS = String(m.innings ?? m.inningsPitched ?? ""), so = num(m.strikeouts);
      const ip = Math.floor(num(ipS)) + (/\.([12])$/.test(ipS) ? Number(ipS.slice(-1)) / 3 : 0);  // 174.2 = 174⅔이닝
      if (!ip) return null;
      // ESPN 선수 기록엔 평균자책이 없을 때가 많아 자책점·이닝으로 계산
      const eraN = m.ERA != null || m.earnedRunAverage != null ? num(m.ERA ?? m.earnedRunAverage) : m.earnedRuns != null ? num(m.earnedRuns) * 9 / ip : null;
      const era = eraN == null ? "-" : eraN.toFixed(2);
      return {a, pitch:true, ip, so, era:eraN ?? 99, score:ip * .3 + so * .2 - (eraN ?? 5) * 2, stats:[["평균자책", era], [m.wins != null ? "승" : "선발", m.wins ?? m.gamesStarted ?? "-"], ["탈삼진", so], ["이닝", ipS || "-"]]};
    }
    const ab = num(m.atBats), h = num(m.hits);
    if (ab < 20) return null;
    return {a, hr:num(m.homeRuns), rbi:num(m.RBIs), score:num(m.homeRuns) * 3 + num(m.RBIs) + h * .3,
      stats:[["타율", (h / ab).toFixed(3).replace(/^0/, "")], ["홈런", m.homeRuns], ["타점", m.RBIs], ["안타", m.hits]]};
  }).filter(Boolean).sort((x, y) => y.score - x.score);
  starMark(sp, rows);
  // 팀마다 최소 한 명: 기준을 넘는 선수가 없으면 팀 1위 (농구 득점 · 야구 홈런)
  if (rows.length && !rows.some(r => r && r.star)){
    if (sp === "basketball"){ const t = rows.filter(Boolean).sort((a, b) => b.ppg - a.ppg)[0]; if (t && t.ppg) t.star = `팀 득점 1위 (경기당 ${t.ppg.toFixed(1)}점)`; }
    else { const t = rows.filter(r => r && !r.pitch).sort((a, b) => b.hr - a.hr)[0]; if (t && t.hr) t.star = `팀 홈런 1위 (${t.hr}개)`; }
  }
  if (sp === "baseball") return [...rows.filter(r => !r.pitch).slice(0, 2), ...rows.filter(r => r.pitch).slice(0, 2)];
  return rows.slice(0, 4);
}

// 주목할 선수 카드 (팀 창·경기 상세 공용)
function kpCards(keys){
  return keys.length ? `<div class="kp">${keys.map(k => `<div class="kpc${k.star ? " star" : ""}">${k.star ? `<span class="kstar" title="팀 안 비중이 큰 핵심 선수">⭐ 핵심 · ${esc(k.star)}</span>` : ""}
      ${headImg(k.a.headshot?.href || imgOf(k.a.displayName, 120), "hs") || `<span class="hs ph">${esc(k.a.jersey || "")}</span>`}
      <div class="kpn"><b title="${nameTitle(k.a.displayName)}">${esc(koFull(k.a.displayName))}</b>
        <small>${esc([k.a.position?.abbreviation, k.a.jersey ? "#" + k.a.jersey : "", k.pitch ? "투수" : ""].filter(Boolean).join(" · "))}</small></div>
      <div class="kps">${k.stats.map(([l, v]) => `<span><small>${l}</small><b>${esc(v ?? "-")}</b></span>`).join("")}</div></div>`).join("")}</div>`
    : '<div class="card empty">이번 시즌 선수 기록이 아직 없습니다.</div>';
}
// 경기 상세(농구·야구): 두 팀 주목할 선수 + 라인업·선수 기록 표에서 핵심 선수 이름 옆 ⭐
const MKEYS = {};  // 경기 id → {이름: 핵심 이유}
async function fillMatchKeys(lg, m){
  const sp = LEAGUES[lg].sport, box = () => { const el = document.getElementById("mkey"); return el && el.dataset.mid === m.id && modal.open && S.modalMatch === m.id ? el : null; };
  const roster = id => espn(`site/v2/sports/${sp}/${LEAGUES[lg].slug}/teams/${id}/roster`, 1800).catch(() => null);
  const [rh, ra] = await Promise.all([roster(m.home.id), roster(m.away.id)]);
  const [kh, ka] = await Promise.all([keyPlayers(lg, m.home.id, rh).catch(() => []), keyPlayers(lg, m.away.id, ra).catch(() => [])]);
  await withTimeout(lookupPlayers([...kh, ...ka].map(k => k.a.displayName), OCC[sp]), 5000);
  const el = box(); if (!el) return;
  const star = {}; [...kh, ...ka].forEach(k => { if (k.star) star[k.a.displayName] = k.star; });
  MKEYS[m.id] = star;
  el.innerHTML = `<div class="sec-h"><h3>⭐ 주목할 선수</h3><span class="muted sp">이번 시즌 기록 · 노란 박스 = 팀 안 비중이 큰 핵심 선수</span></div>
    <div class="cols"><div>${teamHead(m, m.home.id)}${kpCards(kh)}</div><div>${teamHead(m, m.away.id)}${kpCards(ka)}</div></div>`;
  markKeyStars(m.id);
}
// 라인업·선수 기록 표: data-pn(영어 이름)이 핵심 선수면 ⭐ 붙이기 (표가 나중에 그려져도 다시 부름)
function markKeyStars(mid){
  const star = MKEYS[mid]; if (!star) return;
  document.querySelectorAll("#mbody [data-pn]").forEach(sp => { const r = star[sp.dataset.pn];
    if (r && !sp.querySelector(".kbadge")) sp.insertAdjacentHTML("beforeend", ` <span class="kbadge" title="⭐ 핵심 · ${esc(r)}">⭐</span>`); });
}
// ⭐ 핵심 선수 (농구·야구): 팀 안에서 혼자 차지하는 비중이 큰 선수
function starMark(sp, rows){
  if (sp === "basketball"){
    // 기준 경기 수 = 선수들 경기 수의 중간값 (부상 선수는 지난 시즌 기록이 섞여 와서 최댓값은 부풀려짐)
    const gps = rows.map(r => r.gp || 0).sort((a, b) => a - b), midGp = gps[Math.floor(gps.length / 2)] || 1;
    const sc = rows.filter(r => r.gp >= Math.max(3, midGp * .5)).sort((a, b) => b.ppg - a.ppg);  // 너무 적게 뛴 선수만 뺌 (부상으로 덜 뛴 에이스는 포함)
    sc.forEach((r, i) => {
      const next = sc[i + 1];
      if (r.ppg >= 25) r.star = `경기당 ${r.ppg.toFixed(1)}점 · 팀 득점 ${i + 1}위`;
      else if (i === 0 && r.ppg >= 18 && next && r.ppg >= next.ppg * 1.35) r.star = `팀 득점 1위 (${r.ppg.toFixed(1)}점) · 2위보다 ${(r.ppg / next.ppg).toFixed(1)}배`;
    });
    return;
  }
  const bat = rows.filter(r => !r.pitch), pit = rows.filter(r => r.pitch);
  const thr = bat.reduce((t, r) => t + r.hr, 0);
  const hrs = bat.map(r => r.hr).sort((a, b) => b - a);
  for (const r of bat){
    const hs = thr ? r.hr / thr : 0;
    if (r.hr >= 20 && hs >= .2 && r.hr >= hrs[1] * 1.3) r.star = `팀 홈런의 ${Math.round(hs * 100)}% (${r.hr}개)`;
  }
  const tip = pit.reduce((t, r) => t + r.ip, 0);
  const ace = pit.filter(r => r.ip >= 120 && r.era > 0 && r.era <= 3).sort((a, b) => a.era - b.era)[0];  // 팀에 에이스는 한 명
  for (const r of pit){
    const is = tip ? r.ip / tip : 0;
    if (r === ace) r.star = `에이스 · 평균자책 ${r.era.toFixed(2)} · 팀 이닝의 ${Math.round(is * 100)}%`;
  }
}

// 최근 경기에 뛴 선수 (부상 복귀 확인용): {이름: "선발"|"교체"}
function playedIn(sum, teamId, sp){
  const out = {};
  if (!sum) return out;
  if (sp === "soccer"){
    for (const r of sum.rosters || []) if (String(r.team?.id) === String(teamId))
      for (const p of r.roster || []) { const n = p.athlete?.displayName; if (n && (p.starter || p.subbedIn)) out[n] = p.starter ? "선발" : "교체"; }
    return out;
  }
  for (const t of sum.boxscore?.players || []) if (String(t.team?.id) === String(teamId))
    for (const st of t.statistics || []) for (const a of st.athletes || []) {
      const n = a.athlete?.displayName; if (!n || a.didNotPlay || !(a.stats || []).length) continue;
      if (!out[n] || a.starter) out[n] = a.starter ? "선발" : "교체";
    }
  return out;
}

async function teamInjuries(lg, id, roster, t){
  const Lg = LEAGUES[lg], sp = Lg.sport, list = [];
  const add = (name, status, note, date, img) => { if (name && !list.some(x => x.name === name)) list.push({name, status, note, date, img}); };
  if (sp !== "soccer"){
    const all = await espn(`site/v2/sports/${sp}/${Lg.slug}/injuries`, 600).catch(() => null);
    const mine = ((all || {}).injuries || []).find(x => String(x.id) === String(id));
    for (const i of (mine || {}).injuries || []) add(i.athlete?.displayName, i.status, i.shortComment || "", i.date, i.athlete?.headshot?.href);
  }
  for (const a of flatRoster(roster)) for (const i of a.injuries || [])
    add(a.displayName, i.status || i.type?.description || "부상", (i.details || {}).type || "", i.date, a.headshot?.href);
  // 다음 경기 미리보기의 부상자 명단 (축구는 여기서 주로 나옴)
  const next = t.upcoming[0], last = t.past[0];
  const [nsum, lsum] = await Promise.all([
    next ? espn(summaryPath(lg, next.id), 600).catch(() => null) : null,
    last ? espn(summaryPath(lg, last.id), 3600).catch(() => null) : null]);
  for (const g of (nsum || {}).injuries || []) if (String(g.team?.id) === String(id))
    for (const i of g.injuries || []) add(i.athlete?.displayName, i.status, (i.details || {}).type || "", i.date, i.athlete?.headshot?.href);
  // 복귀 확인: 부상 보고 이후 경기에서 뛰었으면 '복귀'
  const played = playedIn(lsum, id, sp), lastDate = last ? new Date(last.date) : null;
  for (const x of list){
    const how = played[x.name];
    if (!how || !lastDate) continue;
    if (!x.date || new Date(x.date) < lastDate) { x.back = how; x.backDate = last.date; }  // 보고 이후 경기에 뜀 → 복귀
    else { x.played = how; x.backDate = last.date; }  // 최근 경기엔 뛰었지만 그 뒤 새 보고가 있음 → 상태 유지 + 출전 기록 표시
  }
  return list.sort((a, b) => (a.back ? 1 : 0) - (b.back ? 1 : 0));
}

async function fillIntel(lg, id, t){
  const Lg = LEAGUES[lg], sp = Lg.sport;
  const box = () => { const el = $("#intel"); return el && el.dataset.tid === String(id) && modal.open ? el : null; };
  if (seasonOf(lg)){  // 지난 시즌: 현재 선수단·부상·뉴스는 맞지 않으므로 생략
    const el = box(); if (el) el.innerHTML = `<div class="card empty" style="margin-bottom:12px">${esc(seasonLabel(lg, seasonOf(lg)))} 시즌 기록을 보고 있습니다. 주목할 선수·부상·뉴스는 현재 시즌에서만 나옵니다.</div>`;
    return;
  }
  const [roster, news] = await Promise.all([
    espn(`site/v2/sports/${sp}/${Lg.slug}/teams/${id}/roster`, 1800).catch(() => null),
    espn(`site/v2/sports/${sp}/${Lg.slug}/news?team=${id}&limit=6`, 600).catch(() => null)]);
  const [keys, inj] = await Promise.all([keyPlayers(lg, id, roster).catch(() => []), teamInjuries(lg, id, roster, t).catch(() => [])]);
  // 위키데이터가 5초 넘게 걸리면 일단 그리고, 이름이 도착하면 한 번 더 그림 (발음 규칙 이름이 남지 않게)
  const lp = lookupPlayers([...keys.map(k => k.a.displayName), ...inj.map(i => i.name)], OCC[sp]);
  let late = false; await Promise.race([lp, new Promise(r => setTimeout(() => { late = true; r(); }, 5000))]);
  if (late) lp.then(() => { if (box()) fillIntel(lg, id, t); }).catch(() => {});
  const el = box(); if (!el) return;
  const kp = kpCards(keys);
  const injHtml = inj.length ? `<ul class="inj">${inj.map(i => `<li class="${i.back ? "back" : ""}">${headImg(i.img || imgOf(i.name, 80))}
      <span class="inn"><span title="${nameTitle(i.name)}">${esc(koFull(i.name))}</span>${i.note ? `<small class="muted">${esc(i.note)}</small>` : ""}</span>
      <span class="stt">${i.back ? `복귀 · ${md(i.backDate)} ${i.back} 출전` : esc(INJ[i.status] || i.status || "")}${i.date && !i.back ? `<small>${esc(timeAgo(i.date))} 보고</small>` : ""}${i.played ? `<small class="pl">${md(i.backDate)} ${i.played} 출전</small>` : ""}</span></li>`).join("")}</ul>`
    : `<div class="card empty">ESPN에 올라온 부상·결장 선수가 없습니다.${sp === "soccer" ? "<br><small>축구는 ESPN 부상 정보가 적어서, 실제 부상자가 있어도 경기 직전 명단이 나와야 표시될 수 있습니다.</small>" : ""}</div>`;
  const arts = ((news || {}).articles || []).filter(a => a.headline).slice(0, 5);
  const newsHtml = arts.length ? `<ul class="news">${arts.map(a => { const href = (a.links?.web?.href || "").replace(/^http:/, "https:");
      return `<li><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(a.headline)}</a><small class="muted">${esc(timeAgo(a.published))} · ESPN</small></li>`; }).join("")}</ul>` : "";
  el.innerHTML = `
    <div class="sec"><div class="sec-h"><h3>주목할 선수</h3><span class="muted sp">이번 시즌 기록 기준${sp === "basketball" ? " · 경기당 평균" : ""}</span></div>${kp}</div>
    <div class="sec"><div class="sec-h"><h3>부상·결장 선수</h3><span class="muted sp">ESPN 최신 보고 · 최근 경기에 뛰었으면 '복귀'로 표시</span></div>${injHtml}</div>
    ${newsHtml ? `<details class="sec newsbox"><summary><span>📰 최신 뉴스 <span class="muted">${arts.length}</span></span><span class="muted sp">ESPN 기사 (영어) <i class="chev">▼</i></span></summary>${newsHtml}</details>` : ""}`;
}

function cmpRow(label, a, b, higherBetter, fmt = v => v){
  let ca = "", cb = "";
  if (higherBetter != null && a != null && b != null && a !== b){
    const aBetter = higherBetter ? a > b : a < b;
    if (aBetter) ca = "best"; else cb = "best";
  }
  return `<div class="r"><div class="${ca}">${a == null ? "-" : fmt(a)}</div><div class="k">${label}</div><div class="${cb}">${b == null ? "-" : fmt(b)}</div></div>`;
}
function compareRows(hi, ai, hs, as, m){
  const sp = L().sport, n = v => v + "/" + 5;
  const fh = L().national && m ? fifaOf(m.home.name) : null, fa = L().national && m ? fifaOf(m.away.name) : null;
  const fifa = fh || fa ? [cmpRow("🌍 FIFA 랭킹", fh?.rank, fa?.rank, false, v => v + "위"), cmpRow("FIFA 포인트", fh?.pts, fa?.pts, true, v => Math.round(v))] : [];
  if (sp === "soccer") return [...fifa, ...(L().nostand ? [] : [cmpRow("순위", hi.rank, ai.rank, false), cmpRow("승점", hi.pts, ai.pts, true), cmpRow("득실차", hi.gd, ai.gd, true, signed)]),
    cmpRow("최근 5경기 승", hs.W, as.W, true), cmpRow("최근 5경기 패", hs.L, as.L, false), cmpRow("경기당 득점", hs.avgGf, as.avgGf, true, fx1), cmpRow("경기당 실점", hs.avgGa, as.avgGa, false, fx1),
    cmpRow("무실점 경기", hs.cs, as.cs, true), cmpRow("2.5골 오버", hs.o25, as.o25, null, n), cmpRow("양팀 득점", hs.btts, as.btts, null, n)].join("");
  const rows = [cmpRow("순위", hi.rank, ai.rank, false), cmpRow("시즌 성적", hi.w != null ? `${hi.w}-${hi.l}` : null, ai.w != null ? `${ai.w}-${ai.l}` : null, null),
    cmpRow("승률", hi.wp, ai.wp, true, v => v.toFixed(3).replace(/^0/, "")), cmpRow("최근 5경기 승", hs.W, as.W, true),
    cmpRow(sp === "basketball" ? "평균 득점" : "경기당 득점", hs.avgGf, as.avgGf, true, fx1), cmpRow(sp === "basketball" ? "평균 실점" : "경기당 실점", hs.avgGa, as.avgGa, false, fx1)];
  if (sp === "basketball") rows.push(cmpRow("평균 점수차", hs.margin, as.margin, true, fx1s), cmpRow("평균 총점", hs.avgTot, as.avgTot, null, fx1));
  else rows.push(cmpRow("경기당 총점", hs.avgTot, as.avgTot, null, fx1), cmpRow("무실점 경기", hs.cs, as.cs, true));
  return rows.join("");
}

function summaryPath(lg, id){
  const Lg = LEAGUES[lg];
  return Lg.sport === "soccer" ? `site/v2/sports/soccer/all/summary?event=${id}` : `site/v2/sports/${Lg.sport}/${Lg.slug}/summary?event=${id}`;
}

// ---------------------------------------------------------------- 배당 (ESPN 제공: DraftKings 기준)
const decOdds = ml => { const n = Number(ml); if (ml == null || ml === "" || !isFinite(n) || n === 0) return null; return n > 0 ? 1 + n / 100 : 1 + 100 / Math.abs(n); };
const fOdds = ml => { const d = decOdds(ml); return d ? d.toFixed(2) : "-"; };
const sgn = v => { const n = Number(v); return n > 0 ? "+" + n : n === 0 ? "0" : String(n); };
function pickOdds(sum){
  const list = [...((sum && sum.pickcenter) || []), ...((sum && sum.odds) || [])].filter(Boolean);
  return list.find(x => x.overUnder != null || x.spread != null || (x.homeTeamOdds && x.homeTeamOdds.moneyLine != null)) || null;
}
// ---------------------------------------------------------------- 경기 일정·홈 줄의 작은 배당 표 (승무패·언오버, 소수점)
// 화면에 보이는 경기만 경기 상세(summary)에서 배당을 받아 옴. 끝난 경기 배당은 이 기기에 저장(다시 받지 않음)
// 역배 적중: 끝난 경기에서 배당이 더 높았던 팀이 이기면 그 칸에 빨간 네모 + "역"
const OD = {m:new Map(), q:[], busy:0, io:null};
try { const o = JSON.parse(localStorage.getItem("oddsc.v1") || "{}"); for (const k in o) OD.m.set(k, o[k]); } catch {}
function oddsSave(){
  try { const keep = [...OD.m.entries()].filter(([, v]) => v && v.fin).slice(-800); localStorage.setItem("oddsc.v1", JSON.stringify(Object.fromEntries(keep))); } catch {}
}
function oddsSlim(o){
  if (!o) return null;
  const ho = o.homeTeamOdds || {}, ao = o.awayTeamOdds || {}, l = Number(o.overUnder);
  const s = {h:decOdds(ho.moneyLine), d:decOdds((o.drawOdds || {}).moneyLine), a:decOdds(ao.moneyLine), l:o.overUnder != null && isFinite(l) ? l : null, ov:decOdds(o.overOdds), un:decOdds(o.underOdds)};
  return s.h || s.a || s.l != null ? s : null;
}
// 역배 적중 팀: 끝난 경기에서 배당이 더 높았던 팀이 이김 → "h" / "a" / ""
function yeokSide(lg, m){
  const s = OD.m.get(lg + "|" + m.id);
  if (!s || s.none || !s.h || !s.a || m.state !== "post") return "";
  const hs = Number(m.home && m.home.score), as = Number(m.away && m.away.score);
  if (!isFinite(hs) || !isFinite(as)) return "";
  return hs > as && s.h > s.a ? "h" : as > hs && s.a > s.h ? "a" : "";
}
const ykc = (lg, m, side) => yeokSide(lg, m) === side ? " yk" : "";
function oddsCell(lg, m){
  const v = OD.m.get(lg + "|" + m.id);
  return v === undefined ? "" : oddsMini(lg, m, v);
}
function oddsMini(lg, m, s){
  if (!s || s.none) return '<span class="onone">배당 정보 없음</span>';
  const soccer = (LEAGUES[lg] || {}).sport === "soccer", f = v => v ? v.toFixed(2) : "-";
  const ln = s.l != null;
  return `<table class="omini"><thead><tr><th></th><th>기준</th><th>홈</th>${soccer ? "<th>무</th>" : ""}<th>원정</th></tr></thead><tbody>
    <tr><th>${soccer ? "승무패" : "승패"}</th><td class="ob${soccer ? " x" : ""} o1">-</td><td>${f(s.h)}</td>${soccer ? `<td>${f(s.d)}</td>` : ""}<td>${f(s.a)}</td></tr>
    <tr><th>언오버</th><td class="ob">${ln ? s.l : "-"}</td><td>${ln ? `<small>오</small>${f(s.ov)}` : "-"}</td>${soccer ? '<td class="ob x">-</td>' : ""}<td>${ln ? `<small>언</small>${f(s.un)}` : "-"}</td></tr></tbody></table>`;
}
function oddsFill(k){
  const [lg, id] = k.split("|"), v = OD.m.get(k), m = findMatch(lg, id);
  const ys = m ? yeokSide(lg, m) : "";
  document.querySelectorAll(`[data-odds="${k}"]`).forEach(el => { el.innerHTML = m ? oddsMini(lg, m, v) : ""; el.classList.toggle("has", !!v && !v.none);
    el.closest(".match,.lsr")?.querySelectorAll(".tn").forEach(x => x.classList.toggle("yk", x.dataset.s === ys)); });
}
function oddsPump(){
  while (OD.busy < 4 && OD.q.length){
    const k = OD.q.shift(); if (OD.m.has(k)) { oddsFill(k); continue; }
    const [lg, id] = k.split("|"), m = findMatch(lg, id), Lg = LEAGUES[lg];
    if (!m || !Lg) continue;
    OD.busy++;
    espn(summaryPath(lg, id), m.state === "post" ? 3600 : 600).then(sum => {
      const v = oddsSlim(pickOdds(sum)), fin = m.state === "post";
      OD.m.set(k, v ? {...v, fin} : (fin ? {none:1, fin} : null));
      if (fin) oddsSave();
      oddsFill(k);
    }).catch(() => {}).finally(() => { OD.busy--; oddsPump(); });
  }
}
function oddsObserve(){
  if (!("IntersectionObserver" in window)) return;
  if (!OD.io) OD.io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting){ OD.io.unobserve(e.target); const k = e.target.dataset.odds; if (!OD.m.has(k) && !OD.q.includes(k)) OD.q.push(k); } oddsPump(); }, {rootMargin:"300px 0px"});
  document.querySelectorAll("#main [data-odds]:not([data-oq])").forEach(el => { el.dataset.oq = 1; if (!OD.m.has(el.dataset.odds)) OD.io.observe(el); });
}
new MutationObserver(() => { clearTimeout(OD.t); OD.t = setTimeout(oddsObserve, 120); }).observe(document.getElementById("main"), {childList:true, subtree:true});
// 진행 중 언더오버: "지금 0골 · 언더 (3골 더 나면 오버)" — 기준점을 넘으려면 몇 골/점이 더 필요한지
function ouNow(tot, line, soccer){
  const u = soccer ? "골" : "점";
  if (tot > line) return `지금 ${tot}${u} · 오버 확정`;
  const need = Math.floor(line - tot) + 1;
  return `지금 ${tot}${u} · ${tot === line ? "적특" : "언더"} (${need}${u} 더 나면 오버)`;
}
function oddsBlock(m, o, compact){
  if (!o) return "";
  if (!compact) return oddsTable(m, o);
  const soccer = L().sport === "soccer", ho = o.homeTeamOdds || {}, ao = o.awayTeamOdds || {};
  const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0, started = m.state !== "pre";
  const cell = (k, v, hit) => `<span class="oc ${hit ? "hit" : ""}"><small>${k}</small><b>${v}</b></span>`;
  const rows = [];
  if (ho.moneyLine != null || ao.moneyLine != null){
    const lead = !started ? "" : hs > as ? "h" : hs < as ? "a" : "d";
    rows.push(`<div class="orow"><span class="ok">${soccer ? "승무패" : "승패"}</span>${cell("홈승", fOdds(ho.moneyLine), lead === "h")}${soccer ? cell("무", fOdds((o.drawOdds || {}).moneyLine), lead === "d") : ""}${cell("원정승", fOdds(ao.moneyLine), lead === "a")}</div>`);
  }
  if (o.spread != null && !isNaN(Number(o.spread))){
    const sp = Number(o.spread), adj = hs + sp - as;  // 홈 핸디 적용 후 차이
    const fin = m.state === "post";
    const st = started ? `<span class="onow">${fin ? "결과 " : "지금 "}${adj > 0 ? `홈 ${sgn(sp)} 적중` : adj < 0 ? `원정 ${sgn(-sp)} 적중` : "적특"}</span>` : "";
    rows.push(`<div class="orow"><span class="ok">핸디</span>${cell("홈 " + sgn(sp), fOdds(ho.spreadOdds), started && adj > 0)}${cell("원정 " + sgn(-sp), fOdds(ao.spreadOdds), started && adj < 0)}${st}</div>`);
  }
  if (o.overUnder != null && !isNaN(Number(o.overUnder))){
    const line = Number(o.overUnder), tot = hs + as;
    const st = !started ? "" : m.state === "post" ? `<span class="onow">결과 ${tot} · ${tot > line ? "오버" : tot < line ? "언더" : "적특"}</span>`
      : `<span class="onow">${ouNow(tot, line, soccer)}</span>`;
    rows.push(`<div class="orow"><span class="ok">언더오버</span>${cell("기준", line, false)}${cell("오버", fOdds(o.overOdds), started && tot > line)}${cell("언더", fOdds(o.underOdds), started && tot < line)}${st}</div>`);
  }
  if (!rows.length) return "";
  const src = `${esc((o.provider || {}).name || "ESPN")} 경기 전 기준 · 소수점 배당`;
  return `<div class="odds compact">${rows.join("")}<div class="osrc">${src}</div></div>`;
}
// 경기 상세 창용 배당 표: 구분 | 기준 | 홈 | (무) | 원정 | 결과
function oddsTable(m, o){
  const soccer = L().sport === "soccer", ho = o.homeTeamOdds || {}, ao = o.awayTeamOdds || {};
  const hs = Number(m.home.score) || 0, as = Number(m.away.score) || 0, started = m.state !== "pre", fin = m.state === "post";
  const td = (v, hit, sub) => `<td class="${hit && started ? "hit" : ""}">${sub ? `<small>${sub}</small>` : ""}<b>${v}</b></td>`;
  const res = (txt, good) => `<td class="ores ${good ? "on" : ""}">${txt}</td>`;
  const rows = [];
  if (ho.moneyLine != null || ao.moneyLine != null){
    const r = !started ? "-" : hs > as ? (fin ? "홈승" : "지금 홈 리드") : hs < as ? (fin ? "원정승" : "지금 원정 리드") : (fin ? "무승부" : "지금 무승부");
    rows.push(`<tr><th>${soccer ? "승무패" : "승패"}</th><td class="ln">-</td>${td(fOdds(ho.moneyLine), hs > as)}${soccer ? td(fOdds((o.drawOdds || {}).moneyLine), hs === as) : ""}${td(fOdds(ao.moneyLine), hs < as)}${res(r, started)}</tr>`);
  }
  if (o.spread != null && !isNaN(Number(o.spread))){
    const sp = Number(o.spread), adj = hs + sp - as;
    const r = !started ? "-" : adj > 0 ? `${fin ? "" : "지금 "}홈 ${sgn(sp)} 적중` : adj < 0 ? `${fin ? "" : "지금 "}원정 ${sgn(-sp)} 적중` : (fin ? "적특" : "지금 적특");
    rows.push(`<tr><th>핸디</th><td class="ln">홈 ${sgn(sp)}</td>${td(fOdds(ho.spreadOdds), adj > 0)}${soccer ? '<td class="na"></td>' : ""}${td(fOdds(ao.spreadOdds), adj < 0)}${res(r, started)}</tr>`);
  }
  if (o.overUnder != null && !isNaN(Number(o.overUnder))){
    const line = Number(o.overUnder), tot = hs + as;
    const r = !started ? "-" : fin ? `${tot}${soccer ? "골" : "점"} · ${tot > line ? "오버" : tot < line ? "언더" : "적특"}` : ouNow(tot, line, soccer);
    rows.push(`<tr><th>언더오버</th><td class="ln">${line}</td>${td(fOdds(o.overOdds), tot > line, "오버")}${soccer ? '<td class="na"></td>' : ""}${td(fOdds(o.underOdds), tot < line, "언더")}${res(r, started)}</tr>`);
  }
  if (!rows.length) return "";
  return `<div class="sec"><div class="sec-h"><h3>배당·기준점</h3><span class="muted sp">${esc((o.provider || {}).name || "ESPN")} 경기 전 기준 · 소수점 · 프로토와 다를 수 있음</span></div>
    <div class="card otbl-wrap"><table class="otbl"><thead><tr><th></th><th>기준</th><th>홈</th>${soccer ? "<th>무</th>" : ""}<th>원정</th><th>${fin ? "결과" : started ? "현재" : "결과"}</th></tr></thead><tbody>${rows.join("")}</tbody></table></div></div>`;
}

function getSummary(ev, lg = S.lg){
  const d = D(lg), Lg = LEAGUES[lg];
  if (d.sumCache[ev.id]) return d.sumCache[ev.id];
  const p = espn(summaryPath(lg, ev.id), ev.completed ? 3600 : 30);
  if (ev.completed){ d.sumCache[ev.id] = p; p.catch(() => { delete d.sumCache[ev.id]; }); }
  return p;
}

async function openMatch(id){
  const lg = S.lg, m = findMatch(lg, id);
  if (!m) return;
  if (L().national && !FIFA.map) await withTimeout(loadFifa(), 2500);
  S.modalMatch = m.id; S.hm = {m:m.id, d:ymd(new Date(m.date))}; saveHash();
  const hi = infoOf(m.home.id) || {}, ai = infoOf(m.away.id) || {};
  let center;
  if (m.state === "pre") center = `<div class="vs" style="font-size:22px">VS</div><div class="when">${dFull(m.date)}</div>`;
  else center = `<div class="sc">${m.home.score ?? "-"} : ${m.away.score ?? "-"}</div><div class="when">${m.state === "in" ? `<span class="live">● ${esc(liveText(m))}</span>` : esc(m.completed ? "경기 종료" : stKo(m.detail))} · ${dFull(m.date)}</div>`;
  const sub = (info, side, nm) => { const f = L().national ? fifaOf(nm) : null; return [side, esc(rankText(info) || ""), f ? `FIFA ${f.rank}위` : ""].filter(Boolean).join(" · "); };
  const head = `<div class="mh">${pickBtn(lg, m.id).replace('class="pick', 'class="pick mhpick')}
      <div class="t" data-team="${m.home.id}">${logo(m.home.logo, "big")}${esc(ko(m.home.name))}<small>${sub(hi, "홈", m.home.name)}</small></div>
      <div class="ctr">${center}</div>
      <div class="t" data-team="${m.away.id}">${logo(m.away.logo, "big")}${esc(ko(m.away.name))}<small>${sub(ai, "원정", m.away.name)}</small></div>
    </div><div class="meta-line">${esc(L().name)}${roundOf(m) ? " " + esc(roundOf(m)) : ""}${isNL(S.lg) && groupOf(m) ? " " + esc((infoOf(m.home.id) || infoOf(m.away.id) || {}).groupLabel || groupOf(m)) : ""}${m.note ? " · " + esc(mnoteKo(m.note)) : ""}${m.venue ? ` · <span title="${esc(m.venue)}">${esc(m.venue)}</span>` : ""}</div>`;
  openModal(head + '<div class="loading">두 팀 데이터를 불러오는 중…</div>');
  try {
    // 경기 상세는 가끔 실패하므로 한 번 더 시도 (실패한 요청은 캐시에서 빠져 있음)
    const sumP = getSummary(m).catch(() => new Promise(r => setTimeout(r, 800)).then(() => getSummary(m)).catch(() => null));
    const [h, a, sum] = await Promise.all([getTeam(m.home.id), getTeam(m.away.id), sumP]);
    m.sumFailed = !sum;
    const occ = OCC[L().sport];
    if (sum) await withTimeout(lookupPlayers(playerNames(sum), occ), 6000);
    if (S.modalMatch !== m.id || S.lg !== lg) return;
    const inComp = e => !compOnly() || e.competition === L().comp;  // 챔스면 챔스 경기만 (소유자 요청)
    const before = (t, tid) => t.past.filter(e => e.id !== m.id && e.date < m.date && inComp(e)).map(e => resultFor(e, tid)).filter(Boolean);
    const h5 = before(h, m.home.id).slice(0, 5), a5 = before(a, m.away.id).slice(0, 5), hs = stats(h5), as = stats(a5);
    // 모든 대회 포함 최근 5경기 (대회만 볼 때 아래에 따로 보여줌)
    const beforeAll = (t, tid) => t.past.filter(e => e.id !== m.id && e.date < m.date).map(e => resultFor(e, tid)).filter(Boolean);
    const h5all = compOnly() ? beforeAll(h, m.home.id).slice(0, 5) : null, a5all = compOnly() ? beforeAll(a, m.away.id).slice(0, 5) : null;
    const h2hMap = new Map();
    for (const e of [...h.past, ...a.past]) {
      const ids = [e.home.id, e.away.id];
      if (e.id !== m.id && ids.includes(m.home.id) && ids.includes(m.away.id)) h2hMap.set(e.id, e);
    }
    // 경기 상세(summary)의 맞대결·시즌 시리즈도 합침 (지난 시즌 맞대결까지)
    const pairKey = e => e.date.slice(0, 10) + "|" + [String(e.home.id), String(e.away.id)].sort().join("-");
    const seen = new Set([...h2hMap.values()].map(pairKey));
    for (const e of seriesEvents(sum)) if (e.date < m.date && !seen.has(pairKey(e)) && [e.home.id, e.away.id].includes(m.home.id) && [e.home.id, e.away.id].includes(m.away.id)) { seen.add(pairKey(e)); h2hMap.set(e.id, e); }
    const h2h = [...h2hMap.values()].sort((x, y) => y.date.localeCompare(x.date)).map(e => resultFor(e, m.home.id)).filter(Boolean).slice(0, 10);
    const ouLine = Number(pickOdds(sum)?.overUnder);
    const strip = rs => `<span class="form">${rs.slice().reverse().map(r => badge(r.r)).join("")}</span>`;
    const short = (rs, cp) => rs.length ? `<ul class="res">${rs.map(r => `<li><span class="d">${dShort(r.ev.date)}</span>
        <span class="o">${logo(r.op.logo)}<span>${esc(ko(r.op.name))}${cp && r.ev.competition ? `<small class="cpt">${esc(compKo(r.ev.competition))}</small>` : ""}</span></span>
        <span class="s">${r.gf} - ${r.ga}${r.pk ? `<small>${r.pk}</small>` : ""}</span>${badge(r.r)}</li>`).join("")}</ul>` : '<div class="card empty">기록 없음</div>';
    const sp = L().sport;
    const ob = oddsBlock(m, pickOdds(sum), false);
    const pbp = m.state !== "pre" && sum ? pbpSection(lg, m, sum) : "";
    const stx = statsSection(m, sum, sp);
    const hl = hlLinks(m);
    const detail = sp === "soccer" ? goalsLine(m, sum) + ob + `<div class="sec" id="sintel" data-mid="${esc(m.id)}"><div class="loading">주목할 선수·결장 선수를 불러오는 중…</div></div>` + pbp + stx + lineupSection(m, sum ? parseLineups(sum) : null)
                 : ob + lineScore(m, sum) + pbp + stx + `<div class="sec" id="mkey" data-mid="${esc(m.id)}"><div class="sec-h"><h3>⭐ 주목할 선수</h3><span class="muted sp">이번 시즌 기록 · 노란 박스 = 팀 안 비중이 큰 핵심 선수</span></div><div class="loading">선수 기록을 불러오는 중…</div></div>` + (sp === "basketball" ? basketballSection(m, sum) : baseballSection(m, sum));
    openModal(head + hl + detail + adSlot("detail") + `
      <div class="sec"><div class="sec-h"><h3>두 팀 비교</h3><span class="muted sp">최근 5경기는 이 경기 이전${compOnly() ? `, ${esc(L().short)} 경기만` : L().scope === "all" ? ", 모든 대회" : ""} 기준</span></div>
        <div class="cmp">
          <div class="r"><div>${strip(h5)}</div><div class="k">최근 5경기 흐름</div><div>${strip(a5)}</div></div>
          ${compareRows(hi, ai, hs, as, m)}
          ${!isNaN(ouLine) && ouLine && !(sp === "soccer" && ouLine === 2.5) && h5.length && a5.length ? cmpRow(`이번 기준점(${ouLine}) 오버`, h5.filter(r => r.gf + r.ga > ouLine).length, a5.filter(r => r.gf + r.ga > ouLine).length, null, v => v + "/" + 5) : ""}
        </div></div>
      <div class="sec cols">
        <div><div class="sec-h"><h3>${esc(ko(m.home.name))} 최근 ${compOnly() ? esc(L().short) + " " : ""}5경기</h3></div>${short(h5)}</div>
        <div><div class="sec-h"><h3>${esc(ko(m.away.name))} 최근 ${compOnly() ? esc(L().short) + " " : ""}5경기</h3></div>${short(a5)}</div>
      </div>
      ${h5all ? `<div class="sec cols">
        <div><div class="sec-h"><h3>${esc(ko(m.home.name))} 최근 5경기 <small class="muted">모든 대회</small></h3></div>${short(h5all, true)}</div>
        <div><div class="sec-h"><h3>${esc(ko(m.away.name))} 최근 5경기 <small class="muted">모든 대회</small></h3></div>${short(a5all, true)}</div>
      </div>` : ""}
      <div class="sec"><div class="sec-h"><h3>🆚 상대 전적</h3><span class="muted sp">최근 ${h2h.length}경기${h2h.length && (new Date(m.date) - new Date(h2h[0].ev.date)) > 2 * 365 * 864e5 ? ` · <b>마지막 맞대결 ${new Date(h2h[0].ev.date).getFullYear()}년</b>` : ""} · 승패는 <b>${esc(ko(m.home.name))}</b> 기준</span></div>
        ${h2h.length ? h2hSummary(h2h, sp, ouLine, m) + h2hList(h2h, m) : '<div class="card empty">찾을 수 있는 맞대결 기록이 없습니다.</div>'}</div>`);
    if (sp === "soccer" && m.state === "pre" && !hasLineup(sum ? parseLineups(sum) : null)) fillPrevLineups(m, h, a);
    if (sp === "soccer") fillSoccerIntel(lg, m, h, a, sum);
    if (sp === "basketball" && document.getElementById("bb-pre")) fillBbPre(m, h, a);
    if (sp !== "soccer") fillMatchKeys(lg, m);
    if (m.state === "in") pbpLoop(lg, m);
  } catch (e) { openModal(head + errBox(e)); }
}
