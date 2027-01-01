/* 지도와 연대표(#map). index.html의 큰 스크립트 다음에 불러오며 그쪽의 window.ebKit을 함께 씀.
   글과 자리는 atlas.json, 바탕 그림은 map-*.webp(tools/build-maps.py), 모양은 atlas.css.
   주소: #map-abraham(여정), #map-abraham-3(셋째 자리), #map-time(연대표)
   atlas.json의 trips.w: [이름, 경도, 위도, 표시(s 뱃길로 옴, x 자리를 짐작함), 글, 구절, 덧붙임]. 이름 없이 [경도, 위도, "s"]만 있으면 길이 꺾이는 점 */
(() => {
  const {$, el, btnOf, toBible, CODES, books} = window.ebKit, NS = "http://www.w3.org/2000/svg", calm = matchMedia("(prefers-reduced-motion:reduce)");
  let D = null, wait = null, trip = null, at = -1, pins = [], legs = [], names = [], cam = null, home = null, raf = 0, backY = -1;
  const st = $("mpS"), img = $("mpI"), svg = $("mpL"), over = $("mpO");
  /* 단추 줄 높이: 길과 이름이 단추 밑에 숨지 않게 비워 둠 */
  const BAR = 52, merc = lat => Math.asinh(Math.tan(lat * Math.PI / 180));
  const xy = (m, lon, lat) => { const [w, s, e, n] = m.box; return [(lon - w) / (e - w) * m.size[0], (merc(n) - merc(lat)) / (merc(n) - merc(s)) * m.size[1]]; };
  const ref = ([c, ch, v, w]) => { const b = books[CODES.indexOf(c)]; return `${b.name} ${b.n === 1 ? "" : ch + ":"}${v}${w ? "~" + w : ""}${b.n === 1 ? "절" : ""}`; };
  const read = (r, t) => btnOf(t || `${ref(r)} 읽기`, () => { backY = scrollY; toBible(CODES.indexOf(r[0]), r[1], r[2], r[3]); });
  const put = h => history.replaceState(null, "", "#map-" + h);

  /* 카메라: x, y는 그림에서 가운데 올 자리, k는 그림 한 점의 화면 크기 */
  const size = () => [st.clientWidth, st.clientHeight], low = () => { const [w, h] = size(), [W, H] = D.maps[trip.m].size; return Math.max(w / W, h / H); }, top = () => Math.max(2.2, low());
  function hold(c) {
    const [w, h] = size(), [W, H] = D.maps[trip.m].size, k = Math.min(Math.max(c.k, low()), top());
    return {k, x: Math.min(Math.max(c.x, w / 2 / k), W - w / 2 / k), y: Math.min(Math.max(c.y, h / 2 / k), H - h / 2 / k)};
  }
  function fit(p, pad, most) {
    const [w, H0] = size(), h = H0 - BAR, xs = p.map(a => a[0]), ys = p.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.max(low(), Math.min((w - pad * 2) / Math.max(x1 - x0, 1), (h - pad * 2) / Math.max(y1 - y0, 1), most)); return hold({x: (x0 + x1) / 2, y: (y0 + y1) / 2 + BAR / 2 / k, k});
  }
  function fly(to) {
    cancelAnimationFrame(raf); const a = cam, t0 = performance.now(); if (!a || calm.matches || document.hidden) { cam = to; return paint(); }
    const go = t => { const p = Math.min(1, Math.max(0, (t - t0) / 650)), e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2, k = a.k * (to.k / a.k) ** e, f = Math.abs(to.k - a.k) < 1e-6 ? e : (1 / a.k - 1 / k) / (1 / a.k - 1 / to.k); cam = p < 1 ? {k, x: a.x + (to.x - a.x) * f, y: a.y + (to.y - a.y) * f} : to; paint(); if (p < 1) raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go);
  }

  function paint() {
    const [w, h] = size(); if (!w || !cam) return; const {x, y, k} = cam, to = p => [(p[0] - x) * k + w / 2, (p[1] - y) * k + h / 2];
    img.style.transform = `translate(${w / 2 - x * k}px,${h / 2 - y * k}px) scale(${k})`;
    legs.forEach(l => { const d = "M" + l.p.map(p => to(p).map(n => n.toFixed(1)).join(" ")).join("L"); l.a.setAttribute("d", d); l.b.setAttribute("d", d); });
    const z = $("mpZ"), used = [[z.offsetLeft - 4, z.offsetTop - 4, w, h]], free = b => b[0] > 2 && b[1] > 2 && b[2] < w - 2 && b[3] < h - 2 && !used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]), set = (e, a, b) => { e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`; };
    /* 고른 자리가 먼저, 나머지는 차례대로. 겹치는 번호는 점으로, 겹치는 이름은 감춤 */
    const order = [...pins].sort((a, b) => (b.i === at) - (a.i === at) || a.i - b.i), seen = new Set(), shown = [];
    order.forEach(p => {
      const [a, b] = to(p.p), key = p.p.map(Math.round).join(); set(p.b, a, b); const twin = seen.has(key), out = a < -20 || b < -20 || a > w + 20 || b > h + 20; p.b.hidden = twin || out; if (twin || out) return; seen.add(key);
      const r = p.i === at ? 19 : 14, box = [a - r, b - r, a + r, b + r], big = p.i === at || !used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1]); p.b.classList.toggle("dot", !big); p.b.tabIndex = big ? 0 : -1; if (big) used.push(box); shown.push([p, a, b, big ? r : 6]);
    });
    pins.forEach(p => { p.n.style.visibility = "hidden"; }); shown.forEach(([, a, b, r]) => { if (r === 6) used.push([a - 6, b - 6, a + 6, b + 6]); });
    shown.forEach(([p, a, b, r]) => { const W = p.w, H = p.h; for (const [u, v] of [[a + r + 2, b - H / 2], [a - r - 2 - W, b - H / 2], [a - W / 2, b - r - H], [a - W / 2, b + r]]) { const box = [u, v, u + W, v + H]; if (free(box)) { used.push(box); set(p.n, u, v); p.n.style.visibility = ""; break; } } });
    names.forEach(n => { const [a, b] = to(n.p), u = a - n.w / 2, v = b - n.h / 2, box = [u, v, u + n.w, v + n.h], ok = free(box); if (ok) used.push(box); set(n.e, u, v); n.e.style.visibility = ok ? "" : "hidden"; });
    $("mpIn").disabled = k >= top() - .001; $("mpOut").disabled = k <= low() + .001; st.classList.toggle("zoom", k > low() * 1.02);
  }

  function legsOf() {
    svg.replaceChildren(); legs = []; const m = D.maps[trip.m]; let n = -1, from = null, cur = null;
    trip.w.forEach(p => {
      const stop = typeof p[0] === "string", q = xy(m, ...(stop ? [p[1], p[2]] : p)), sea = stop ? p[3].includes("s") : p[2] === "s", i = n + 1;
      if (from) { if (!cur || cur.sea !== sea || cur.i !== i) legs.push(cur = {sea, i, p: [from]}); cur.p.push(q); }
      from = q; if (stop) n++;
    });
    const g = ["a", "b"].map(c => { const x = document.createElementNS(NS, "g"); x.setAttribute("class", "mp-" + c); svg.append(x); return x; });
    legs.forEach(l => ["a", "b"].forEach((c, j) => { l[c] = document.createElementNS(NS, "path"); if (l.sea) l[c].classList.add("sea"); g[j].append(l[c]); }));
  }
  function openTrip(t, i) {
    const same = trip === t; if (!same) {
      trip = t; cam = null; const m = D.maps[t.m], f = `map-${t.m}.webp?v=1`; img.width = m.size[0]; img.height = m.size[1]; if (img.getAttribute("src") !== f) img.src = f; img.alt = `${t.t} 지도`;
      const stops = t.w.filter(p => typeof p[0] === "string"); legsOf(); over.replaceChildren();
      names = m.names.filter(x => !stops.some(s => s[0] === x[0])).map(([s, a, b, c]) => { const e = el("span", "mpA " + c, s); over.append(e); return {e, p: xy(m, a, b)}; });
      pins = stops.map((s, n) => { const b = btnOf(String(n + 1), () => pick(n), "mpP"), e = el("span", "mpN", s[0]); b.setAttribute("aria-label", `${n + 1}번 ${s[0]}`); over.append(e, b); return {i: n, s, b, n: e, p: xy(m, s[1], s[2])}; });
      [...names.map(x => [x, x.e]), ...pins.map(x => [x, x.n])].forEach(([x, e]) => { x.w = e.offsetWidth; x.h = e.offsetHeight; });
      document.querySelectorAll("#mpJ button").forEach(b => b.setAttribute("aria-pressed", b.dataset.id === t.id));
      $("mpLt").textContent = `${t.t}, 지나간 곳 ${stops.length}군데`;
      $("mpW").replaceChildren(...stops.map((s, n) => { const li = el("li"), b = el("button"), x = el("span"); b.type = "button"; x.append(el("b", "", s[0]), el("small", "", s[4])); b.append(el("i", "", n + 1), x); b.onclick = () => { pick(n); $("mpBox").style.scrollMarginTop = `calc(var(--topH, 65px) + ${document.querySelector("#navG").parentNode.offsetHeight + 6}px)`; $("mpBox").scrollIntoView({block: "start", behavior: calm.matches ? "auto" : "smooth"}); }; li.append(b); return li; }));
    }
    home = fit(pins.map(p => p.p), st.clientWidth < 600 ? 34 : 70, 1.4); pick(i, !same);
  }
  /* 고른 자리와, 앞뒤 가운데 더 가까운 자리가 함께 보이게 */
  const near = i => { const a = pins[i].p, l = [i - 1, i + 1].filter(n => pins[n]).map(n => pins[n].p).filter(p => Math.hypot(p[0] - a[0], p[1] - a[1]) > 2).sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1])); return fit([a, l[0] || a], st.clientWidth < 600 ? 60 : 130, 1.5); };
  function pick(i, jump) {
    at = i >= 0 && i < pins.length ? i : -1; const to = at < 0 ? home : near(at), s = at < 0 ? null : pins[at].s;
    if (s) { const [w, h] = size(), z = hold(to), [x, y] = pins[at].p, mx = (w / 2 - 60) / z.k, my = (h / 2 - 60) / z.k; z.x = Math.min(Math.max(z.x, x - mx), x + mx); z.y = Math.min(Math.max(z.y, y - my), y + my); Object.assign(to, hold(z)); }
    pins.forEach(p => p.b.classList.toggle("on", p.i === at)); legs.forEach(l => [l.a, l.b].forEach(x => x.classList.toggle("yet", at >= 0 && l.i > at)));
    [...$("mpW").children].forEach((li, n) => n === at ? li.firstChild.setAttribute("aria-current", "true") : li.firstChild.removeAttribute("aria-current"));
    const c = $("mpC"); c.replaceChildren();
    if (s) { c.append(el("p", "mpK", `${at + 1} / ${pins.length}`), el("h3", "", s[0]), el("p", "mpT", s[4])); if (s[6] || s[3].includes("x")) c.append(el("p", "mpQ", s[6] || "정확한 자리는 알 수 없어, 많이 받아들이는 곳에 표시했습니다.")); c.append(read(s[5])); }
    else c.append(el("p", "mpK", trip.d), el("h3", "", trip.t), el("p", "mpT", `${trip.s}. 지나간 곳 ${pins.length}군데를 차례로 따라갑니다.`));
    $("mpPrev").hidden = at < 0; $("mpPrev").textContent = at ? "이전" : "처음"; $("mpNext").textContent = at < 0 ? "따라가기 시작" : at === pins.length - 1 ? "전체 보기" : "다음";
    put(trip.id + (at < 0 ? "" : "-" + (at + 1))); if (jump) cam = to; fly(to);
  }

  /* 연대표 */
  function eras() {
    if ($("mpE").childElementCount) return;
    $("mpE").append(...D.eras.map((x, i) => {
      const d = el("details"), h = el("summary"), t = el("span"), ol = el("ol"); d.style.setProperty("--c", x.c); d.open = i === 0; t.append(el("b", "", x.t), el("small", "", x.d)); h.append(t); d.append(h, el("p", "mpT", x.s));
      ol.append(...x.e.map(([y, a, b, r, j]) => { const li = el("li"), act = el("div", "mpG"); if (y) li.append(el("p", "mpY", y)); li.append(el("h4", "", a), el("p", "mpT", b)); if (r) act.append(read(r)); if (j) act.append(btnOf("지도에서 보기", () => { history.pushState(null, "", "#map-" + j); show(); $("mpTab").scrollIntoView({block: "center"}); })); if (r) li.append(act); return li; })); d.append(ol);
      if (x.b.length) { const p = el("p", "mpB"); p.append(el("span", "", "이 시대의 성경")); p.append(...x.b.map(c => btnOf(books[CODES.indexOf(c)].name, () => { backY = scrollY; toBible(CODES.indexOf(c), 1); }))); d.append(p); }
      return d;
    }));
    const all = $("mpAll"), list = [...$("mpE").children], say = () => { all.textContent = list.every(d => d.open) ? "모두 접기" : "모두 펼치기"; }; say();
    all.onclick = () => { const o = !list.every(d => d.open); list.forEach(d => { d.open = o; }); say(); }; list.forEach(d => d.addEventListener("toggle", say));
  }

  const load = () => wait || (wait = fetch("atlas.json?v=1").then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { wait = null; throw e; }));
  async function show() {
    const old = D; try { D = await load(); } catch { $("mpMsg").textContent = "지도를 불러오지 못했습니다. 인터넷 연결을 확인하고 이 메뉴를 다시 눌러 주세요."; $("mpMsg").hidden = false; return; }
    $("mpMsg").hidden = true; const m = /^#map(?:-([a-z0-9]+))?(?:-(\d+))?$/.exec(location.hash); if (!m && location.hash && old) return;
    const time = m && m[1] === "time"; $("mpTime").hidden = !time; $("mpMap").hidden = time; document.querySelectorAll("#mpTab button").forEach(b => b.setAttribute("aria-pressed", (b.dataset.v === "time") === !!time));
    if (!old) $("mpJ").append(...D.trips.map(t => { const b = btnOf("", () => openTrip(t, -1)); b.dataset.id = t.id; b.append(el("b", "", t.t), el("small", "", t.d)); return b; }));
    if (time) eras(); else openTrip(m && D.trips.find(t => t.id === m[1]) || trip || D.trips[0], m && m[2] ? m[2] - 1 : m && m[1] ? -1 : at);
    if (backY >= 0) { const y = backY; backY = -1; setTimeout(() => scrollTo(0, y), 60); }
  }
  document.querySelectorAll("#mpTab button").forEach(b => b.onclick = () => { if (!D) return show(); put(b.dataset.v === "time" ? "time" : (trip || D.trips[0]).id + (at < 0 ? "" : "-" + (at + 1))); show(); });
  $("mpPrev").onclick = () => pick(at - 1); $("mpNext").onclick = () => pick(at === pins.length - 1 ? -1 : at + 1);
  const zoom = f => fly(hold({...cam, k: cam.k * f})); $("mpIn").onclick = () => cam && zoom(1.6); $("mpOut").onclick = () => cam && zoom(1 / 1.6); $("mpFit").onclick = () => trip && pick(-1);
  /* 끌어서 옮기기, 두 손가락으로 크게 보기. 전체가 보일 때 위아래 밀기는 화면 넘기기로 둠 */
  const hand = new Map(); let gap = 0, moved = 0;
  st.addEventListener("pointerdown", e => { if (!cam || e.button) return; if (!hand.size) moved = 0; hand.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; cancelAnimationFrame(raf); });
  addEventListener("pointermove", e => {
    const o = hand.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY], c = hand.size, dx = (n[0] - o[0]) / c, dy = (n[1] - o[1]) / c; hand.set(e.pointerId, n); moved += Math.abs(dx) + Math.abs(dy); if (moved < 5) return; let k = cam.k, {x, y} = cam;
    if (c === 2) { const [p, q] = [...hand.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]), b = st.getBoundingClientRect(), mx = (p[0] + q[0]) / 2 - b.left - b.width / 2, my = (p[1] + q[1]) / 2 - b.top - b.height / 2; if (gap) { const z = Math.min(Math.max(k * g / gap, low()), top()); x += mx / k - mx / z; y += my / k - my / z; k = z; } gap = g; }
    cam = hold({k, x: x - dx / k, y: y - dy / k}); paint();
  });
  ["pointerup", "pointercancel"].forEach(t => addEventListener(t, e => { hand.delete(e.pointerId); gap = 0; }));
  st.addEventListener("click", e => { if (moved >= 5) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true); st.addEventListener("dragstart", e => e.preventDefault());
  let wide = 0; if ("ResizeObserver" in window) new ResizeObserver(() => { const w = st.clientWidth; if (!trip || !w || w === wide) return; wide = w; cam = null; openTrip(trip, at); }).observe(st);
  window.ebMap = show; if ($("map").offsetParent && (document.body.dataset.tab === "map" || document.body.dataset.v === "map")) show();
})();
