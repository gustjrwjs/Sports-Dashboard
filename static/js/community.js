// SPORTS LIVE! · Copyright (c) 2026 gustjrwjs. All rights reserved.
// community.js — 커뮤니티 (자랑하기 · 문의 · FAQ)

// ================================================================ 커뮤니티 (자랑하기 · 문의 · FAQ)
// Supabase 프로젝트 주소와 공개(anon) 키. 공개 키는 원래 브라우저에서 쓰도록 만든 값이라 넣어도 됩니다.
// 비어 있으면 게시판은 '준비 중'으로 나오고 FAQ만 보입니다. 설정 방법: supabase_setup.sql 맨 위 설명.
const SB = {url:"https://tnvpyyuqkzovlvgstira.supabase.co", key:"sb_publishable_vmJqU0x2aypdT4rJk-s_RQ_990WrUta"};
// 새 형식 키(sb_publishable_)는 apikey 헤더만, 예전 anon 키(eyJ...)는 Authorization도 함께 보냄
const sbHeaders = () => SB.key.startsWith("eyJ") ? {apikey:SB.key, Authorization:"Bearer " + SB.key} : {apikey:SB.key};
const TK = {cat:"brag", posts:{}, t:{}, err:null, loading:false};
const sbOn = () => !!(SB.url && SB.key);
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const lsJson = (k, d) => { try { return JSON.parse(lsGet(k, "")) || d; } catch { return d; } };
function mySecret(){
  let s = lsGet("tk.secret", "");
  if (s.length < 32){ const a = new Uint8Array(24); crypto.getRandomValues(a); s = [...a].map(x => x.toString(16).padStart(2, "0")).join(""); lsSet("tk.secret", s); }
  return s;
}
const myNick = () => lsGet("tk.nick", "");
const isMine = (kind, id) => lsJson("tk.mine." + kind, []).includes(id);
const addMine = (kind, id) => { const a = lsJson("tk.mine." + kind, []); a.push(id); lsSet("tk.mine." + kind, JSON.stringify(a.slice(-300))); };
// 운영자: 운영자 계정으로 로그인했으면 로그인 토큰, 아니면 이 창에서 입력한 운영자 비밀번호 (서버 sl_is_admin 이 둘 다 확인)
const adminPass = () => { if (typeof ACC !== "undefined" && ACC.tok && ACC.admin) return ACC.tok; try { return sessionStorage.getItem("tk.admin") || ""; } catch { return ""; } };
const RESERVED = /(운영자|관리자|운영진|admin|sportslive|스포츠라이브)/i;

async function sb(path, opt = {}){
  let r;
  try { r = await fetch(SB.url.replace(/\/$/, "") + path, {...opt, headers:{...sbHeaders(), "Content-Type":"application/json", ...(opt.headers || {})}}); }
  catch { throw new Error("서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요."); }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch {}
  if (!r.ok) throw new Error((j && (j.message || j.error || j.msg)) || "서버 오류 (" + r.status + ")");
  return j;
}
const rpc = (fn, args) => sb("/rest/v1/rpc/" + fn, {method:"POST", body:JSON.stringify(args)});
