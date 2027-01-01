/* 가족·어린이(#kids). index.html의 큰 스크립트 다음에 불러오며 그쪽의 window.ebKit을 함께 씀.
   이야기는 kids.json(원고 tools/kids/, 만드는 법 tools/build-kids.py). 주소는 #kids(첫 화면)와 #kids-번호.
   읽음 도장과 글자 크기는 이 기기에만 저장하고 서버로 보내지 않음. 그림은 figart.js 로 그림 */
(() => {
  const {$, el, btnOf, hush, stopVids} = window.ebKit;
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const DAY = 864e5, now = () => new Date(Date.now() + 9 * 36e5), iso = t => new Date(t).toISOString().slice(0, 10), md = t => { const d = new Date(t); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
  const OLD = 29, NAME = {};
  "GEN 창세기 EXO 출애굽기 NUM 민수기 JOS 여호수아 JDG 사사기 RUT 룻기 1SA 사무엘상 1KI 열왕기상 2KI 열왕기하 NEH 느헤미야 EST 에스더 PSA 시편 PRO 잠언 DAN 다니엘 JON 요나 MAT 마태복음 MRK 마가복음 LUK 누가복음 JHN 요한복음 ACT 사도행전 2CO 고린도후서 PHP 빌립보서 1TH 데살로니가전서 JAS 야고보서".split(" ").forEach((x, i, a) => { if (i % 2) NAME[a[i - 1]] = x; });
  const refOf = ([b, c, v, w]) => `${NAME[b]} ${c}:${v}${w > v ? "~" + w : ""}`, bibOf = ([b, c, v, w]) => `#bible-${b}-${c}-${v}${w > v ? "-" + w : ""}`;

  /* 한 주에 하나. 주는 일요일에 시작하고, 새해 첫 일요일 앞의 며칠은 첫 주에 넣음. 절기 이야기는 그 주에 두고 나머지는 성경 차례대로 채움 */
  function easter(y) { const a = y % 19, b = y / 100 | 0, c = y % 100, f = (b + 8) / 25 | 0, g = (b - f + 1) / 3 | 0, h = (19 * a + b - (b >> 2) - g + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, n = h + l - 7 * ((a + 11 * h + 22 * l) / 451 | 0) + 114; return Date.UTC(y, (n / 31 | 0) - 1, n % 31 + 1); }
  function plan(y) {
    const one = Date.UTC(y, 0, 1), sun = one + (7 - new Date(one).getUTCDay()) % 7 * DAY, at = t => Math.floor((t - sun) / (7 * DAY)), nov = Date.UTC(y, 10, 1), E = easter(y), x = at(Date.UTC(y, 11, 25)), w = Array(at(Date.UTC(y, 11, 31)) + 1).fill(0);
    const set = [[at(E) - 1, 47, "고난주간"], [at(E), 48, "부활절"], [at(E) + 7, 49, "성령강림절"], [at(nov + ((7 - new Date(nov).getUTCDay()) % 7 + 14) * DAY), 44, "추수감사절"], [x - 1, 30, "대림절"], [x, 31, "성탄절"], [x + 1, 32, ""]].filter(s => s[0] < w.length), tag = {};
    set.forEach(([i, n, t]) => { w[i] = n; tag[i] = t; }); let n = 0; const fixed = [30, 31, 32, 44, 47, 48, 49];
    for (let i = 0; i < w.length; i++) if (!w[i]) { do n++; while (fixed.includes(n)); w[i] = n <= 52 ? n : w[i - 1]; }
    return {sun, w, tag};
  }
  function week(d = now()) { const y = d.getUTCFullYear(), p = plan(y), i = Math.max(0, Math.floor((Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - p.sun) / (7 * DAY))); return {n: p.w[i], i, tag: p.tag[i] || "", a: p.sun + i * 7 * DAY, b: p.sun + (i * 7 + 6) * DAY}; }

  let all = null, busy = null, part = "", size = Math.min(30, Math.max(18, +get("eb-kdfs") || 21)), listY = 0;
  const done = () => { try { const x = JSON.parse(get("eb-kids") || "{}"); return x && typeof x === "object" ? x : {}; } catch { return {}; } };
  const art = () => window.figDraw ? Promise.resolve() : new Promise(ok => { const s = el("script"); s.src = "figart.js?v=1"; s.onload = s.onerror = ok; document.head.append(s); });
  const load = () => all ? Promise.resolve() : busy = busy || Promise.all([fetch("kids.json", {cache: "no-cache"}).then(r => { if (!r.ok) throw 0; return r.json(); }), art()]).then(([x]) => { all = x; }).finally(() => { busy = null; });
  const pic = (x, n = 3) => { const w = el("div", "kdPic n" + n); w.setAttribute("aria-hidden", "true"); (n === 1 ? [x.a[0]] : x.a).forEach(s => { const c = el("span"); if (window.figDraw) c.innerHTML = figDraw(s); w.append(c); }); return w; };
  const linkTo = (x, cls, t) => { const a = el("a", cls || "", t || ""); a.href = "#kids-" + x.n; return a; };

  async function show() {
    const m = /^#kids(?:-(\d+))?$/.exec(location.hash); if (!m) return;
    if (!all) { $("kdMsg").textContent = "불러오는 중입니다."; try { await load(); } catch { $("kdMsg").textContent = "이야기를 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요."; return; } $("kdMsg").textContent = ""; if (!/^#kids/.test(location.hash)) return; return show(); }
    quiet(); const x = all.find(y => y.n === +m[1]), was = !$("kdOne").hidden; if (x && !was) listY = $("kdFront").hidden ? 0 : scrollY;
    $("kdOne").hidden = !x; $("kdFront").hidden = !!x; $("kids").classList.toggle("read", !!x);
    if (x) { one(x); $("kids").scrollIntoView(); return; }
    front(); if (was && listY) requestAnimationFrame(() => scrollTo(0, listY));
  }
  function front() {
    const w = week(), x = all[w.n - 1], l = el("div", "l"), h = el("h3"), d = done(), top = linkTo(x, "kdP"); top.tabIndex = -1; top.setAttribute("aria-hidden", "true"); top.append(pic(x));
    h.append(linkTo(x, "", x.t)); l.append(el("p", "kdG", `이번 주 이야기${w.tag ? ` · ${w.tag}` : ""}`), h, el("p", "s", `${w.i ? md(w.a) : "1월 1일"}부터 ${md(Math.min(w.b, Date.UTC(new Date(w.a).getUTCFullYear(), 11, 31)))}까지 · ${refOf(x.r)}`), linkTo(x, "go", d[x.n] ? "다시 읽기" : "함께 읽기"));
    $("kdTop").replaceChildren(top, l); list();
  }
  function list() {
    const d = done(), n = all.filter(x => d[x.n]).length, cur = week().n;
    $("kdCnt").textContent = n ? `52편 가운데 ${n}편을 읽었습니다.` : "다 읽은 이야기에는 도장이 찍힙니다.";
    $("kdK").replaceChildren(...[["", "모두"], ["o", "구약"], ["n", "신약"], ["x", "아직 안 읽은 이야기"]].map(([k, t]) => { const b = btnOf(t, () => { part = k; list(); }); b.setAttribute("aria-pressed", k === part); return b; }));
    const l = all.filter(x => !part || (part === "o" ? x.n <= OLD : part === "n" ? x.n > OLD : !d[x.n]));
    $("kdL").replaceChildren(...l.map(x => { const li = el("li"), a = linkTo(x), t = el("span", "t"); t.append(el("small", "", refOf(x.r) + (x.n === cur ? " · 이번 주" : "")), el("b", "", x.t)); a.append(pic(x, 1), t); if (d[x.n]) a.append(el("em", "kdS", "읽음")); li.append(a); return li; }));
    $("kdNone").hidden = !!l.length;
  }

  function one(x) {
    const box = $("kdOne"), bar = el("div", "kdB"), back = el("a", "", "‹ 이야기 목록"), sz = el("div"), fs = v => { size = Math.min(30, Math.max(18, v)); put("eb-kdfs", size); box.style.setProperty("--kf", size); }, sB = (h, n, w) => { const b = btnOf(h, () => fs(size + n)); b.setAttribute("aria-label", w); return b; };
    box.style.setProperty("--kf", size); back.href = "#kids"; sz.append(sB("가−", -1.5, "글자 작게"), sB("가+", 1.5, "글자 크게")); bar.append(back, sz);
    const head = el("p", "kdG", refOf(x.r)), tools = el("div", "kdT"), say = btnOf("소리로 듣기", () => on ? quiet() : talk(x), "kdSay"), msg = el("p", "fine kdM"); msg.setAttribute("role", "status"); msg.id = "kdSayM";
    if (canTalk) tools.append(say); const bib = el("a", "", "성경에서 읽기"); bib.href = bibOf(x.r); tools.append(bib);
    const story = el("div", "kdTxt"); story.append(...x.s.map(t => el("p", "", t)));
    const v = el("blockquote"), va = el("a", "", refOf(x.v.slice(0, 3))); va.href = bibOf(x.v.slice(0, 3)); v.append(el("h4", "", "마음에 담을 말씀"), el("p", "", x.v[3]), va, el("p", "e", `쉬운 말로: ${x.e}`));
    const q = el("div", "kdQ"); q.append(el("h4", "", "함께 나눌 질문"), ...[["어린아이", "4~7세"], ["초등학생", ""], ["온 가족", ""]].map(([t, a], i) => { const c = el("div"), b = el("b", "", t); if (a) b.append(el("small", "", a)); c.append(b, el("p", "", x.q[i])); return c; }));
    const act = el("div", "kdD"), pray = el("div", "kdD"); act.append(el("h4", "", "함께 해 보기"), el("p", "", x.d)); pray.append(el("h4", "", "함께 드리는 기도"), el("p", "", x.p));
    const end = el("div", "kdE"), ok = btnOf("", () => { const d = done(); if (d[x.n]) delete d[x.n]; else d[x.n] = iso(now()); put("eb-kids", JSON.stringify(d)); mark(); }, "kdOk"), mark = () => { const t = done()[x.n]; ok.textContent = t ? "참\n잘했어요" : "다 읽었어요"; ok.setAttribute("aria-pressed", !!t); note.textContent = t ? "도장을 찍었습니다. 한 번 더 누르면 지워집니다." : "누르면 도장이 찍힙니다. 도장은 이 기기에만 남습니다."; }, note = el("p", "fine"), row = el("div", "kdR");
    const url = `${location.origin}/#kids-${x.n}`, text = `[가족·어린이 성경 이야기] ${x.t} (${refOf(x.r)})`;
    row.append(btnOf("카카오톡 등으로 보내기", async () => { if (navigator.share) { try { await navigator.share({title: x.t, text, url}); } catch {} return; } try { await navigator.clipboard.writeText(`${text}\n${url}`); note.textContent = "주소를 복사했습니다. 보낼 곳에 붙여 넣으세요."; } catch { note.textContent = url; } }), btnOf("인쇄하기", () => print()));
    end.append(ok, note, row); mark();
    const nav = el("div", "kdN"); [[all[x.n - 2], "앞 이야기", ""], [all[x.n], "다음 이야기", "nx"]].forEach(([y, h, c]) => { if (y) { const a = linkTo(y, c); a.append(el("small", "", h), y.t); nav.append(a); } });
    box.replaceChildren(bar, pic(x), head, el("h3", "", x.t), tools, msg, story, v, q, act, pray, end, nav);
  }

  /* 소리로 듣기: 기기에 있는 한국어 음성으로 이야기만 읽음. 성경 낭독이나 라디오가 켜지면 함께 멈춤 */
  const synth = window.speechSynthesis, canTalk = !!synth && "SpeechSynthesisUtterance" in window; let on = false, turn = 0, held = null;
  const face = t => { const b = document.querySelector(".kdSay"); if (b) b.textContent = on ? "그만 듣기" : "소리로 듣기"; document.querySelectorAll(".kdTxt .now").forEach(p => p.classList.remove("now")); if ($("kdSayM")) $("kdSayM").textContent = t || ""; };
  function quiet(t) { if (!on) return; turn++; on = false; synth.cancel(); face(t); }
  function talk(x) {
    stopVids(); if (window.rdStop) rdStop(); hush(true); synth.cancel(); on = true; face(); const no = ++turn, ps = [...document.querySelectorAll(".kdTxt p")], voice = synth.getVoices().find(v => /^ko/i.test(v.lang));
    const parts = [[x.t, -1], ...x.s.flatMap((p, i) => p.match(/[^.!?]+[.!?…]*["'”’]*\s*/g).map(s => [s.trim(), i]))].filter(p => /[가-힣]/.test(p[0]));
    const go = k => {
      if (no !== turn) return; if (k >= parts.length) { on = false; return face(); } const [t, i] = parts[k], u = held = new SpeechSynthesisUtterance(t);
      u.lang = "ko-KR"; u.rate = .9; if (voice) u.voice = voice; ps.forEach((p, j) => p.classList.toggle("now", j === i));
      u.onend = () => go(k + 1); u.onerror = e => { if (no !== turn) return; turn++; on = false; face(/interrupted|canceled/.test(e.error) ? "" : "이 기기에서 소리를 내지 못했습니다. 한국어 음성이 설치되어 있는지 확인해 주세요."); }; synth.speak(u);
    }; go(0);
  }
  addEventListener("popstate", () => { if (!/^#kids/.test(location.hash)) quiet(); });
  addEventListener("pagehide", () => quiet());
  document.querySelectorAll("nav a").forEach(a => a.addEventListener("click", () => { if (a.hash !== "#kids") quiet(); }));
  window.kdHash = show; window.kdPlan = plan;
  if ($("kids").offsetParent && /^#kids/.test(location.hash)) show();
})();
