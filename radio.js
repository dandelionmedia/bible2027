/* 기독교 라디오(#radio). index.html의 큰 스크립트 다음에 불러오며 그쪽의 window.ebKit을 함께 씀.
   방송은 각 방송사의 실시간 주소를 그대로 재생하고 저장하거나 중계하지 않음. 주소가 바뀌면 아래 ST의 u만 고침.
   n 이름, a 지역, f 주파수(없으면 인터넷 전용), r 같은 방송이 나오는 중계소, l 로고, u 실시간 주소, h 방송사 공식 듣기 페이지(숫자는 극동방송 온에어 번호) */
(() => {
  const {$, el, btnOf, hush, stopVids} = window.ebKit;
  const C = x => `https://m-aac.cbs.co.kr/${x}.stream/playlist.m3u8`, c = x => C(`${x}/_definst_/${x}`), F = x => `https://mlive3.febc.net/live5/${x}/playlist.m3u8`;
  const CH = "https://www.cbs.co.kr/onair/";
  const LOGO = {cbs: ["radio-cbs.webp", "CBS"], febc: ["radio-febc.webp", "극동방송"], wow: ["radio-wowccm.webp", "WOWCCM"]};
  const AREA = [["전국·수도권", "전국 어디서나 듣는 대표 채널입니다. 적힌 주파수는 서울과 수도권 기준입니다."], ["강원"], ["대전·충청"], ["전북"], ["광주·전남"], ["대구·경북"], ["부산·울산·경남"], ["제주"]];
  const ST = [
    ["CBS 표준FM", 0, 98.1, "", "cbs", C("mweb_cbs981/_definst_/cbs981"), CH + "fm"],
    ["CBS 음악FM", 0, 93.9, "", "cbs", C("mweb_cbs939/_definst_/cbs939"), CH + "musicFm"],
    ["CBS JOY4U", 0, 0, "24시간 CCM", "cbs", C("mweb_cbscmc/_definst_/cbscmc"), CH + "joy4u"],
    ["극동방송 서울", 0, 106.9, "백령도 106.7", "febc", F("seoulfm"), 1],
    ["와우씨씨엠", 0, 0, "24시간 찬양", "wow", "https://live.wowccm.net/live.mp3", "https://wowccm.net/"],
    ["강원CBS", 1, 93.7, "원주 94.9", "cbs", c("chuncheon"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["강원영동CBS", 1, 91.5, "동해 91.9, 속초 91.9", "cbs", c("youngdong"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["강원극동방송", 1, 90.1, "춘천 92.9, 원주 104.3, 속초 102.9, 동해 100.9", "febc", F("ydlive"), 6],
    ["대전CBS", 2, 91.7, "홍성 99.3", "cbs", c("daejeon"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["충북CBS", 2, 91.5, "충주 99.3", "cbs", c("cheongju"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["대전극동방송", 2, 93.3, "청주·충주 104.7", "febc", F("djlive"), 3],
    ["전북CBS", 3, 103.7, "남원 90.7, 고창 96.3", "cbs", c("jeonbuk"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["전북극동방송", 3, 91.1, "", "febc", F("jblive"), 13],
    ["광주CBS", 4, 103.1, "", "cbs", c("gwangju"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["광주CBS 음악FM", 4, 98.1, "", "cbs", c("gwangju939"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["전남CBS", 4, 102.1, "순천 89.5", "cbs", c("jeonnam"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["광주극동방송", 4, 93.1, "", "febc", F("gjlive"), 11],
    ["목포극동방송", 4, 100.5, "", "febc", F("mplive"), 5],
    ["전남동부극동방송", 4, 97.5, "여수 92.9", "febc", F("jndblive").replace("live5", "live"), 12],
    ["대구CBS", 5, 103.1, "안동 92.3", "cbs", c("daegu"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["대구CBS 음악FM", 5, 97.1, "", "cbs", c("daegu939"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["포항CBS", 5, 91.5, "", "cbs", c("pohang"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["대구극동방송", 5, 91.9, "구미 105.9", "febc", F("daegulive"), 10],
    ["포항극동방송", 5, 90.3, "울릉 96.7", "febc", F("phlive"), 7],
    ["부산CBS", 6, 102.9, "", "cbs", c("busan939"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["부산CBS 음악FM", 6, 102.1, "서부산 105.3", "cbs", c("busan981"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["울산CBS", 6, 100.3, "", "cbs", c("ulsan"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["경남CBS", 6, 106.9, "진주 94.1", "cbs", c("gyeongnam"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["부산극동방송", 6, 93.3, "녹산 96.7", "febc", F("bsfebc"), 9],
    ["울산극동방송", 6, 107.3, "", "febc", F("uslive"), 8],
    ["창원극동방송", 6, 98.1, "진주 92.5", "febc", F("cwlive"), 4],
    ["제주CBS", 7, 93.3, "서귀포·어음 90.9", "cbs", c("jeju"), "https://www.cbs.co.kr/event/view/aboutCBS_network"],
    ["제주극동방송", 7, 104.7, "서귀포 101.1", "febc", F("jejufm"), 2],
  ].map(([n, a, f, r, l, u, h], i) => ({i, n, a, f, r, l, u, h: typeof h === "number" ? `https://seoul.febc.net/radio/schedule/live/${h}` : h}));
  const LO = 87, HI = 109, pos = f => (f - LO) / (HI - LO) * 100, au = new Audio(), calm = matchMedia("(prefers-reduced-motion:reduce)");
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  /* st: "" 꺼짐, wait 연결 중, live 나오는 중, bad 안 됨 */
  let cur = ST.find(s => s.n === get("eb-rd")) || ST[0], area = get("eb-rdA") || "", st = "", turn = 0, hls = null, late = 0, tries = 0, seen = false, at = cur.f || LO, raf = 0;
  au.preload = "none";

  const logo = s => { const w = el("span", "rdLg " + s.l), m = el("img"); m.src = LOGO[s.l][0]; m.alt = LOGO[s.l][1]; m.loading = "lazy"; w.append(m); return w; };
  const fm = s => s.f ? `FM ${s.f.toFixed(1)}` : "인터넷 방송";

  /* 눈금판 */
  for (let f = 88; f <= 108; f++) { const i = el("i", f % 4 ? "" : "m"); i.style.left = pos(f) + "%"; $("rdDial").append(i); if (f % 4 === 0) { const s = el("span", "", f); s.style.left = pos(f) + "%"; $("rdDial").append(s); } }
  [...new Set(ST.map(s => s.f).filter(Boolean))].forEach(f => { const u = el("u"); u.style.left = pos(f) + "%"; $("rdDial").append(u); });
  const pin = el("b"); pin.id = "rdPin"; $("rdDial").append(pin);
  function hz(f) { at = f; pin.style.left = pos(f) + "%"; $("rdHz").firstChild.textContent = f.toFixed(1); }
  /* 바늘과 숫자가 지금 자리에서 고른 주파수까지 함께 움직임 */
  function tune(jump) {
    cancelAnimationFrame(raf); const net = !cur.f; $("rdHz").className = net ? "rdHz net" : "rdHz"; pin.className = net ? "net" : "";
    $("rdHz").lastChild.hidden = net; if (net) { $("rdHz").firstChild.textContent = "인터넷"; return; }
    const a = at, b = cur.f, t0 = performance.now(), ms = 500 + Math.abs(b - a) * 45; if (jump || calm.matches || document.hidden || a === b) return hz(b); hz(a);
    const go = t => { const p = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - p) ** 3; hz(p < 1 ? a + (b - a) * e : b); if (p < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go);
  }

  function draw() {
    const on = st === "wait" || st === "live"; $("rdSet").classList.toggle("on", on); $("rdSet").classList.toggle("live", st === "live");
    $("rdLogo").replaceChildren(logo(cur)); $("rdName").textContent = cur.n; $("rdRel").textContent = cur.r && cur.f ? `중계소 ${cur.r}` : cur.r || AREA[cur.a][0];
    $("rdAir").textContent = st === "live" ? "ON AIR" : st === "wait" ? "연결 중" : "꺼짐"; $("rdGo").textContent = on ? "끄기" : "듣기"; $("rdGo").setAttribute("aria-label", `${cur.n} ${on ? "끄기" : "듣기"}`);
    const m = $("rdMsg"); m.replaceChildren();
    if (st === "live") m.textContent = "다른 메뉴로 옮겨도 계속 나옵니다."; else if (st === "wait") m.textContent = `${cur.n}에 맞추고 있습니다.`;
    else if (st === "bad") { const a = el("a", "", `${LOGO[cur.l][1]} 홈페이지 열기`); a.href = cur.h; a.target = "_blank"; a.rel = "noopener"; m.append("지금은 이 방송을 연결하지 못했습니다. 잠시 뒤 다시 누르거나 방송사에서 들어 주세요. ", a); }
    else m.textContent = "아래에서 방송국을 누르면 주파수를 맞추고 바로 들려 드립니다.";
    document.querySelectorAll(".rdL button").forEach(b => { const me = +b.dataset.i === cur.i && !!st; b.setAttribute("aria-pressed", me); const s = b.querySelector("em"), t = ST[b.dataset.i]; s.replaceChildren(fm(t)); if (me && st !== "bad") s.append(el("span", "rdOn", st === "live" ? " · 듣는 중" : " · 연결 중")); });
    const out = !!st && !seen; $("rdBar").hidden = !out; document.body.classList.toggle("rdOut", out); $("rdBarN").textContent = cur.n; $("rdBarF").textContent = st === "bad" ? "연결하지 못했습니다" : st === "wait" ? "연결 중" : fm(cur);
  }
  function list() {
    $("rdArea").replaceChildren(...[["", "모두"], ...AREA.map((x, i) => [String(i), x[0]])].map(([k, t]) => { const b = btnOf(t, () => { area = k; put("eb-rdA", k); list(); }); b.setAttribute("aria-pressed", k === area); return b; }));
    $("rdBox").replaceChildren(...AREA.map(([t, d], i) => { if (area && area !== String(i)) return ""; const g = el("div", "rdG"), ul = el("ul", "rdL"); g.append(el("h3", "", t)); if (d) g.append(el("p", "", d));
      ul.append(...ST.filter(s => s.a === i).map(s => { const li = el("li"), b = el("button"), x = el("span"); b.type = "button"; b.dataset.i = s.i; x.append(el("b", "", s.n), el("em")); if (s.r) x.append(el("small", "", s.r)); b.append(logo(s), x); b.onclick = () => cur === s && (st === "live" || st === "wait") ? stop() : play(s); li.append(b); return li; })); g.append(ul); return g; }).filter(Boolean));
    draw();
  }

  /* 재생. 기기가 HLS를 바로 틀 수 있으면 그대로, 아니면 hls.js를 그때 불러옴 */
  const lib = () => window.Hls ? Promise.resolve() : new Promise((ok, no) => { const s = el("script"); s.src = "hls.light.min.js"; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("hls")); }; document.head.append(s); });
  function cut() { clearTimeout(late); if (hls) { hls.destroy(); hls = null; } au.pause(); au.removeAttribute("src"); au.load(); }
  function stop() { if (!st) return; turn++; st = ""; cut(); if ("mediaSession" in navigator) { navigator.mediaSession.playbackState = "none"; navigator.mediaSession.metadata = null; } draw(); }
  const native = () => !!au.canPlayType("application/vnd.apple.mpegurl");
  function fail(no, soft) { if (no !== turn) return; if (soft && native() && /m3u8/.test(cur.u) && !hls && soft !== "end") return open(true); if (tries++ < 2) { const s = turn; cut(); st = "wait"; draw(); late = setTimeout(() => { if (s === turn) open(); }, 1500 * tries); return; } cut(); st = "bad"; draw(); }
  async function open(js) {
    const no = ++turn, u = cur.u; cut(); late = setTimeout(() => fail(no), 15000);
    au.onerror = () => { if (no === turn && au.getAttribute("src")) fail(no, js || hls ? "" : "native"); }; au.onended = () => fail(no, "end");
    au.onplaying = () => { if (no !== turn) return; clearTimeout(late); tries = 0; st = "live"; if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing"; draw(); };
    /* 전화가 오거나 잠금 화면에서 멈춘 경우. 실시간 방송이라 다시 켤 때는 새로 연결함 */
    au.onpause = () => { if (no === turn && st === "live" && !au.ended) stop(); };
    const go = () => { const p = au.play(); if (p) p.catch(e => { if (no !== turn) return; if (e.name === "NotAllowedError") stop(); }); };
    if (!/m3u8/.test(u) || native() && !js) { au.src = u; return go(); }
    try { await lib(); } catch { return fail(no); } if (no !== turn) return; if (!Hls.isSupported()) return fail(no);
    hls = new Hls({liveSyncDurationCount: 3}); hls.on(Hls.Events.ERROR, (e, d) => { if (no === turn && d.fatal) fail(no); }); hls.loadSource(u); hls.attachMedia(au); go();
  }
  function play(s) {
    stopVids(); hush(true); cur = s; tries = 0; st = "wait"; put("eb-rd", s.n); tune(); draw(); open();
    if ("mediaSession" in navigator) { const m = navigator.mediaSession; m.metadata = new MediaMetadata({title: s.n, artist: fm(s), album: "EVERYDAY BIBLE 기독교 라디오", artwork: [{src: "cover-512.png", sizes: "512x512", type: "image/png"}]}); [["play", () => play(cur)], ["pause", stop], ["stop", stop], ["previoustrack", () => step(-1)], ["nexttrack", () => step(1)]].forEach(([k, f]) => { try { m.setActionHandler(k, f); } catch {} }); }
  }
  /* 이전, 다음은 지금 화면에 나온 방송국 안에서 차례로 */
  function step(d) { const l = ST.filter(s => !area || s.a === +area), i = l.indexOf(cur); play(l[i < 0 ? 0 : (i + d + l.length) % l.length]); }
  window.rdStop = stop;
  $("rdGo").onclick = () => st === "wait" || st === "live" ? stop() : play(cur); $("rdPrev").onclick = () => step(-1); $("rdNext").onclick = () => step(1); $("rdBarX").onclick = stop;
  $("rdBarO").onclick = () => { const a = $("navRd"); if (a.offsetParent || document.body.classList.contains("reader")) a.click(); else location.hash = "#radio"; };
  /* 아이폰은 웹에서 소리 크기를 바꿀 수 없어 감춤 */
  au.volume = .5; const canV = au.volume === .5; $("rdVolL").hidden = !canV; au.volume = canV ? Math.min(1, Math.max(0, +(get("eb-rdV") ?? 1))) : 1; $("rdVol").value = au.volume * 100;
  $("rdVol").oninput = e => { au.volume = e.target.value / 100; put("eb-rdV", au.volume); };
  addEventListener("online", () => { if (st === "bad") play(cur); });
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; draw(); }).observe($("rdSet"));
  tune(true); list();
})();
