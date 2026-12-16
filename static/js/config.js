// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// config.js — 리그 설정 (LEAGUES · SPORT_GROUPS)

// ================================================================ 리그 설정
// logo: 헤더 배경에 옅게 깔리는 리그 로고 (ESPN 이미지)
const ESPN_LG = id => ({logo:`https://a.espncdn.com/i/leaguelogos/soccer/500/${id}.png`, logoDark:`https://a.espncdn.com/i/leaguelogos/soccer/500-dark/${id}.png`});
// 컵대회: 8월 ~ 다음 해 5월 (+ = 다음 해)
// ESPN에 순위·일정 기록이 없는 지난 시즌 (2026-11-20 리그별 2015~2026 순위표 확인 결과)
const NO_SEASON = {unl: y => y < 2018, cnl: y => y < 2022 || y === 2025, bel: y => y === 2019};
const CUP_MONTHS = ["08", "09", "10", "11", "12", "+01", "+02", "+03", "+04", "+05"];
const LEAGUES = {
  unl: {name:"UEFA 네이션스리그", short:"네이션스리그", mark:"UNL", color:"#1d4ed8", sport:"soccer", slug:"uefa.nations", sched:"months", scope:"all", national:true, comp:"UEFA Nations League", ...ESPN_LG(2395)},
  cnl: {name:"CONCACAF 네이션스리그", short:"북중미 네이션스리그", mark:"CNL", color:"#0f4c81", sport:"soccer", slug:"concacaf.nations.league", sched:"months", scope:"all", national:true, comp:"Concacaf Nations League", ...ESPN_LG(2406)},
  intfr: {name:"국가대표 친선경기", short:"A매치 친선", mark:"A매치", color:"#7c2d12", sport:"soccer", slug:"fifa.friendly", sched:"week", scope:"all", national:true, nostand:true, comp:"International Friendly", ...ESPN_LG(53)},
  epl: {name:"프리미어리그", short:"프리미어리그", mark:"EPL", color:"#3d195b", sport:"soccer", slug:"eng.1", sched:"week", scope:"all", comp:"English Premier League", ...ESPN_LG(23)},
  laliga: {name:"라리가", short:"라리가", mark:"LL", color:"#e8452c", sport:"soccer", slug:"esp.1", sched:"week", scope:"all", comp:"Spanish LALIGA", ...ESPN_LG(15)},
  seriea: {name:"세리에 A", short:"세리에 A", mark:"SA", color:"#1b3a8a", sport:"soccer", slug:"ita.1", sched:"week", scope:"all", comp:"Italian Serie A", ...ESPN_LG(12)},
  bundesliga: {name:"분데스리가", short:"분데스리가", mark:"BL", color:"#d20515", sport:"soccer", slug:"ger.1", sched:"week", scope:"all", comp:"German Bundesliga", ...ESPN_LG(10)},
  ucl: {name:"UEFA 챔피언스리그", short:"챔피언스리그", mark:"UCL", color:"#0a1f6b", sport:"soccer", slug:"uefa.champions", sched:"week", scope:"all", comp:"UEFA Champions League", ...ESPN_LG(2)},
  acl: {name:"AFC 챔피언스리그 엘리트", short:"AFC 챔스", mark:"ACL", color:"#1b365d", sport:"soccer", slug:"afc.champions", sched:"week", scope:"all", comp:"AFC Champions League Elite", ...ESPN_LG(2200)},
  j1: {name:"J리그 (J1)", short:"J리그", mark:"J1", color:"#c8102e", sport:"soccer", slug:"jpn.1", sched:"week", scope:"all", comp:"Japanese J.League", ...ESPN_LG(2199)},
  uel: {name:"UEFA 유로파리그", short:"유로파리그", mark:"UEL", color:"#f26b00", sport:"soccer", slug:"uefa.europa", sched:"week", scope:"all", comp:"UEFA Europa League", ...ESPN_LG(2310)},
  uecl: {name:"UEFA 컨퍼런스리그", short:"컨퍼런스리그", mark:"UECL", color:"#0f8a4f", sport:"soccer", slug:"uefa.europa.conf", sched:"week", scope:"all", comp:"UEFA Conference League", ...ESPN_LG(20296)},
  ligue1: {name:"리그앙", short:"리그앙", mark:"L1", color:"#0b2a5b", sport:"soccer", slug:"fra.1", sched:"week", scope:"all", comp:"French Ligue 1", ...ESPN_LG(9)},
  mls: {name:"MLS", short:"MLS", mark:"MLS", color:"#00205b", sport:"soccer", slug:"usa.1", sched:"week", scope:"all", comp:"MLS", ...ESPN_LG(19)},
  por: {name:"포르투갈 리그", short:"포르투갈", mark:"POR", color:"#00843d", sport:"soccer", slug:"por.1", sched:"week", scope:"all", comp:"Portuguese Primeira Liga", ...ESPN_LG(14)},
  bel: {name:"벨기에 프로리그", short:"벨기에", mark:"BEL", color:"#b8860b", sport:"soccer", slug:"bel.1", sched:"week", scope:"all", comp:"Belgian Pro League", ...ESPN_LG(6)},
  tur: {name:"튀르키예 쉬페르리그", short:"튀르키예", mark:"TUR", color:"#c8102e", sport:"soccer", slug:"tur.1", sched:"week", scope:"all", comp:"Turkish Super Lig", ...ESPN_LG(18)},
  champ: {name:"EFL 챔피언십", short:"챔피언십", mark:"EFL", color:"#14294a", sport:"soccer", slug:"eng.2", sched:"week", scope:"all", comp:"English League Championship", elim:true, ...ESPN_LG(24)},
  laliga2: {name:"라리가 2", short:"라리가 2", mark:"LL2", color:"#5b6b7f", sport:"soccer", slug:"esp.2", sched:"week", scope:"all", comp:"Spanish LALIGA 2", ...ESPN_LG(107)},
  nba: {name:"NBA", short:"NBA", mark:"NBA", color:"#c8102e", sport:"basketball", slug:"nba", sched:"week", scope:"league", wide:true,
        logo:"https://a.espncdn.com/i/teamlogos/leagues/500/nba.png", logoDark:"https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500-dark/nba.png&w=500&h=500&transparent=true"},
  mlb: {name:"MLB", short:"MLB", mark:"MLB", color:"#0b3d91", sport:"baseball", slug:"mlb", sched:"week", scope:"league", wide:true, standingsQuery:"?level=3",
        logo:"https://a.espncdn.com/i/teamlogos/leagues/500/mlb.png", logoDark:"https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500-dark/mlb.png&w=500&h=500&transparent=true"},
  facup: {name:"잉글랜드 FA컵", short:"FA컵", mark:"FA", color:"#a00d1f", sport:"soccer", slug:"eng.fa", sched:"months", months:CUP_MONTHS, scope:"all", nostand:true, cup:true, comp:"English FA Cup", ...ESPN_LG(40)},
  carabao: {name:"EFL컵 (카라바오컵)", short:"EFL컵", mark:"EFLC", color:"#00a650", sport:"soccer", slug:"eng.league_cup", sched:"months", months:CUP_MONTHS, scope:"all", nostand:true, cup:true, comp:"English Carabao Cup", ...ESPN_LG(41)},
  dfbpokal: {name:"DFB 포칼 (독일 FA컵)", short:"DFB 포칼", mark:"DFB", color:"#1a1a1a", sport:"soccer", slug:"ger.dfb_pokal", sched:"months", months:CUP_MONTHS, scope:"all", nostand:true, cup:true, comp:"German Cup", ...ESPN_LG(2061)},
  copadelrey: {name:"코파 델 레이 (스페인 FA컵)", short:"코파 델 레이", mark:"CDR", color:"#b91c1c", sport:"soccer", slug:"esp.copa_del_rey", sched:"months", months:CUP_MONTHS, scope:"all", nostand:true, cup:true, comp:"Spanish Copa del Rey", ...ESPN_LG(80)},
  coppaitalia: {name:"코파 이탈리아 (이탈리아 FA컵)", short:"코파 이탈리아", mark:"CI", color:"#15803d", sport:"soccer", slug:"ita.coppa_italia", sched:"months", months:CUP_MONTHS, scope:"all", nostand:true, cup:true, comp:"Coppa Italia", ...ESPN_LG(2192)},
  kleague1: {name:"K리그1", short:"K리그1", mark:"K1", color:"#0050a0", disabled:true},
  kleague2: {name:"K리그2", short:"K리그2", mark:"K2", color:"#2f7d32", disabled:true},
  npb: {name:"NPB (일본 프로야구)", short:"NPB", mark:"NPB", color:"#b91c1c", disabled:true},
  kbo: {name:"KBO", short:"KBO", mark:"KBO", color:"#0f766e", disabled:true},
};
// 리그 선택 메뉴: 종목별로 묶음
const SPORT_GROUPS = [
  {label:"⚽ 축구", keys:["epl", "laliga", "seriea", "bundesliga", "ucl", "uel", "uecl", "acl", "unl", "cnl", "intfr", "ligue1", "mls", "j1", "por", "bel", "tur", "champ", "laliga2", "facup", "carabao", "dfbpokal", "copadelrey", "coppaitalia", "kleague1", "kleague2"]},
  {label:"🏀 농구", keys:["nba"]},
  {label:"⚾ 야구", keys:["mlb", "npb", "kbo"]},
];
const DEFAULT_LG = "epl";
// 위키데이터 직업 코드 (선수 한국어 이름·사진 조회용)
const OCC = {soccer:"Q937857", basketball:"Q3665646", baseball:"Q10871364"};
