/* Примерка: лента снимается прямо с фото клиента.
   Человек проводит линию поперёк ленты, мы читаем цвета вдоль неё, собираем их в полосы
   и надеваем на 3D-изделие. Каталог лент не нужен. Фото при этом никуда не отправляются. */
(function () {
  "use strict";
  const P = window.PL; if (!P) return;
  const { $, $$, el, safe, onLang, L, bag, drawProduct, spinner, reduce } = P, SVG = "http://www.w3.org/2000/svg";

  /* ---------- Полосы ленты из строки пикселей ---------- */
  function stripes(px) {
    const lum = px.map((c) => c[0] * .3 + c[1] * .59 + c[2] * .11).sort((a, b) => a - b), top = lum[Math.floor(lum.length * .97)], gain = top > 165 ? Math.min(1.25, Math.max(1, 232 / top)) : 1;   // осветляем, только если на ленте есть белое: тёмные ленты остаются тёмными
    let seg = px.map((c, i) => ({ a: i, b: i + 1, m: c.map((v) => Math.min(255, v * gain) / 255) }));
    const cost = (p, q) => { const n = p.b - p.a, k = q.b - q.a; return n * k / (n + k) * p.m.reduce((s, v, i) => s + (v - q.m[i]) ** 2, 0); };
    while (seg.length > 1) {                                  // склеиваем самые похожие соседние участки
      let best = 0, min = Infinity; for (let i = 0; i < seg.length - 1; i++) { const c = cost(seg[i], seg[i + 1]); if (c < min) { min = c; best = i; } }
      if (min > .62 && seg.length <= 21) break;
      const p = seg[best], q = seg[best + 1], n = p.b - p.a, k = q.b - q.a; seg.splice(best, 2, { a: p.a, b: q.b, m: p.m.map((v, i) => (v * n + q.m[i] * k) / (n + k)) });
    }
    return seg.map((s) => {                                   // цвет берём из середины полосы, без смазанных краёв
      const n = s.b - s.a, cut = Math.floor(n * .2), part = px.slice(s.a + cut, s.b - cut), mid = (k) => part.map((c) => c[k]).sort((a, b) => a - b)[part.length >> 1];
      return ["#" + [0, 1, 2].map((k) => Math.round(Math.min(255, mid(k) * gain)).toString(16).padStart(2, "0")).join(""), n];
    });
  }
  function read(ctx, W, H, l) {
    const N = 240, x0 = l[0] * W, y0 = l[1] * H, dx = l[2] * W - x0, dy = l[3] * H - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, w = Math.max(1, len * .022), D = ctx.getImageData(0, 0, W, H).data, out = [];
    for (let i = 0; i < N; i++) {
      const t = (i + .5) / N, c = [0, 0, 0]; let n = 0;
      for (let k = -3; k <= 3; k++) { const x = Math.round(x0 + dx * t + nx * k * w), y = Math.round(y0 + dy * t + ny * k * w); if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = (y * W + x) * 4; c[0] += D[o]; c[1] += D[o + 1]; c[2] += D[o + 2]; n++; }
      out.push(n ? c.map((v) => v / n) : out[i - 1] || [128, 128, 128]);
    }
    return stripes(out);
  }

  safe("fit", () => {
    const pane = el("fitpic"), photo = $("img", pane), svg = $("svg", pane), cv = el("fitcv"), strip = el("fitshots"), list = el("fitlist"), MAXR = 24;
    const DEMO = { url: "assets/works/m1.webp", demo: true }, demoLines = [[.247, .16, .439, .16], [.445, .16, .632, .16], [.645, .16, .833, .16]];
    let shots = [], cur = null, items = [], sel = -1, uid = 0, dot = null, st = null, raf = 0, last = 0, seen = false, until = 0, kind = "planka", open = 0, openTo = 0;
    const spin = spinner(cv, () => go());
    const say = (k) => { el("fitmsg").textContent = k ? L()[k] : ""; };

    /* фото */
    async function show(s) {
      if (!s.ctx) { const im = new Image(); im.src = s.url; await im.decode(); const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); s.W = c.width = Math.round(im.naturalWidth * k); s.H = c.height = Math.round(im.naturalHeight * k); s.ctx = c.getContext("2d", { willReadFrequently: true }); s.ctx.drawImage(im, 0, 0, s.W, s.H); }
      cur = s; dot = null; photo.src = s.url; svg.setAttribute("viewBox", `0 0 ${s.W} ${s.H}`); pane.style.setProperty("--ar", s.W / s.H); el("fit").classList.add("has-pic"); lines(); tabs();
    }
    function tabs() {
      strip.hidden = shots.length < 2;
      strip.replaceChildren(...shots.map((s, i) => { const b = document.createElement("button"), im = new Image(); b.type = "button"; im.src = s.url; im.alt = ""; b.setAttribute("aria-label", `${L().m.p} ${i + 1}`); b.setAttribute("aria-pressed", s === cur); b.onclick = () => show(s); b.append(im); return b; }));
    }
    /* линии поверх фото */
    const mk = (n, a) => { const e = document.createElementNS(SVG, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    let live = null;
    function lines() {
      if (!cur) return; const u = cur.W / (svg.clientWidth || cur.W), out = [];
      const line = (l, on, it) => {
        const [x0, y0, x1, y1] = [l[0] * cur.W, l[1] * cur.H, l[2] * cur.W, l[3] * cur.H];
        out.push(mk("line", { x1: x0, y1: y0, x2: x1, y2: y1, class: "ln0", "stroke-width": 7 * u }), mk("line", { x1: x0, y1: y0, x2: x1, y2: y1, class: on ? "ln1 is-on" : "ln1", "stroke-width": 3 * u }));
        [[x0, y0, 0], [x1, y1, 2]].forEach(([x, y, k]) => { const h = mk("circle", { cx: x, cy: y, r: (on ? 8 : 5) * u, class: on ? "hd is-on" : "hd", "stroke-width": 2 * u }); out.push(h); if (it) { const hit = mk("circle", { cx: x, cy: y, r: 20 * u, class: "hit" }); hit.dataset.id = it.id; hit.dataset.k = k; out.push(hit); } });
      };
      items.forEach((it, i) => it.shot === cur && line(it.line, i === sel, it)); if (live) line(live, true);
      if (dot) out.push(mk("circle", { cx: dot[0] * cur.W, cy: dot[1] * cur.H, r: 8 * u, class: "hd is-on", "stroke-width": 2 * u }));
      svg.replaceChildren(...out);
    }
    const pos = (e) => { const r = svg.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    const far = (l) => Math.hypot((l[2] - l[0]) * svg.clientWidth, (l[3] - l[1]) * svg.clientHeight);
    function apply(it) { const id = "own" + ++uid; RIBBONS.by[id] = { id, k: it.k, s: read(it.shot.ctx, it.shot.W, it.shot.H, it.line) }; st && it.rid && st.drop(it.rid); delete RIBBONS.by[it.rid]; it.rid = id; }
    function addLine(l, quiet) {
      if (items.length >= MAXR) return say("fitmax");
      const down = Math.abs(l[3] - l[1]) * cur.H > Math.abs(l[2] - l[0]) * cur.W;   // провели сверху вниз: полосы на ленте лежат
      if (down ? l[3] < l[1] : l[2] < l[0]) l = [l[2], l[3], l[0], l[1]];           // читаем всегда слева направо или сверху вниз
      const it = { id: ++uid, shot: cur, line: l, k: down ? "h" : "v", born: performance.now() + (quiet || 0) }; apply(it); items.push(it); sel = items.length - 1; changed(); say(items.length === 1 && !quiet ? "fitmore" : "");
    }
    let grab = null, start = null;
    svg.addEventListener("pointerdown", (e) => {
      if (!cur || (e.pointerType === "mouse" && e.button)) return; const h = e.target.closest(".hit");
      if (h) { sel = items.findIndex((i) => i.id === +h.dataset.id); grab = { it: items[sel], k: +h.dataset.k }; chips(); lines(); } else start = pos(e);
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      if (grab) { const p = pos(e); grab.it.line = grab.it.line.slice(); grab.it.line[grab.k] = p[0]; grab.it.line[grab.k + 1] = p[1]; grab.moved = true; return lines(); }
      if (start) { live = [...start, ...pos(e)]; if (far(live) < 10) live = null; lines(); }
    });
    svg.addEventListener("pointerup", (e) => {
      if (grab) { if (grab.moved && far(grab.it.line) > 14) { apply(grab.it); changed(); } grab = null; return; }
      if (!start) return; const p = pos(e), l = live; live = null; start = null;
      if (l && far(l) > 14) { dot = null; return addLine(l); }
      if (dot && far([...dot, ...p]) > 14) { const d = dot; dot = null; addLine([...d, ...p]); } else { dot = p; lines(); say("fitdot"); }
    });
    svg.addEventListener("pointercancel", () => { grab = start = live = null; lines(); });

    /* снятые ленты: порядок, поворот, удаление */
    function chips() {
      list.replaceChildren(...items.map((it, i) => { const b = document.createElement("button"); b.type = "button"; b.style.background = RIBBONS.css(RIBBONS.by[it.rid]); b.setAttribute("aria-label", `${L().rib} ${i + 1}`); b.setAttribute("aria-pressed", i === sel); b.onclick = () => { sel = i; if (it.shot !== cur) show(it.shot); chips(); lines(); }; return b; }));
      el("fitedit").hidden = sel < 0 || !items.length; el("fitl").disabled = sel <= 0; el("fitr").disabled = sel >= items.length - 1;
    }
    function changed() {
      const n = items.length; if (sel >= n) sel = n - 1; el("fit").classList.toggle("has-rib", n > 0); chips(); lines();
      const p = P.C.prices[kind] * n; el("fitsum").textContent = n ? `${n} × ${P.fmt(P.C.prices[kind])} = ${P.fmt(p)}\u00a0${L().sum}` : "";
      until = performance.now() + 1600; go(); P.refresh && P.refresh();
    }
    const swap = (d) => { const j = sel + d; if (j < 0 || j >= items.length) return; [items[sel], items[j]] = [items[j], items[sel]]; sel = j; changed(); };
    el("fitl").onclick = () => swap(-1); el("fitr").onclick = () => swap(1);
    el("fitturn").onclick = () => { const it = items[sel]; if (!it) return; it.k = it.k === "v" ? "h" : "v"; apply(it); changed(); };
    el("fitdel").onclick = () => { const it = items[sel]; if (!it) return; st && st.drop(it.rid); delete RIBBONS.by[it.rid]; items.splice(sel, 1); changed(); };
    el("fitopen").onclick = () => { openTo = openTo ? 0 : 1; label(); until = performance.now() + 1600; go(); };
    const label = () => { el("fitopen").textContent = L()[openTo ? "join" : "split"]; };
    function setKind(k) { kind = k; $$("[data-fitkind]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.fitkind === k)); changed(); }
    $$("[data-fitkind]").forEach((b) => (b.onclick = () => setKind(b.dataset.fitkind)));

    /* 3D */
    function paint(now) {
      st.bg = [.36, .002, .012]; st.begin(); const o = GL3.outExpo;
      drawProduct(st, kind, items.map((i) => i.rid), 1, { x: 0, y: 0, w: st.W * .84, h: st.H * .74, max: 1.7 }, [.12 + spin.pitch, -.22 + spin.yaw, .06, 0], (i) => (reduce || !items[i] ? 1 : o(GL3.clamp((now - items[i].born) / 1100))), open);
    }
    function frame(now) {
      raf = 0; if (!st || !seen) return; const dt = Math.min(50, now - last); last = now; const moving = spin.step(dt);
      open += (openTo - open) * (reduce ? 1 : 1 - Math.exp(-dt / 160)); paint(now); if (moving || now < until || Math.abs(openTo - open) > .002) go();
    }
    function go() { if (!raf && st && seen) raf = requestAnimationFrame(frame); }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !st) { try { st = new GL3.Stage(cv); } catch { el("fit").classList.add("no-gl"); } } until = performance.now() + 300; go(); }, { rootMargin: "200px" }).observe(cv);
    addEventListener("resize", () => { lines(); go(); });
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); st = null; el("fit").classList.add("no-gl"); });

    /* связь с фото заказа */
    bag.on(() => {
      const gone = shots.filter((s) => !s.demo && !bag.pics.includes(s.pic)); if (gone.length) { items = items.filter((i) => !gone.includes(i.shot)); shots = shots.filter((s) => !gone.includes(s)); }
      const fresh = bag.pics.filter((p) => !shots.some((s) => s.pic === p)).map((p) => ({ url: p.url, pic: p }));
      if (fresh.length) { if (shots.some((s) => s.demo)) { items = []; shots = shots.filter((s) => !s.demo); } shots.push(...fresh); show(fresh[0]); say("fithint"); }
      else if (!shots.includes(cur)) { if (shots[0]) show(shots[0]); else { cur = null; el("fit").classList.remove("has-pic"); } }
      tabs(); changed();
    });
    el("fitfile").addEventListener("change", async (e) => { const f = [...e.target.files]; e.target.value = ""; say("adding"); const m = await bag.add(f); if (m) say(m); });
    el("fitdemo").onclick = async () => { shots = [DEMO]; items = []; try { await show(DEMO); demoLines.forEach((l, i) => addLine(l, i * 320)); say("fitdemo1"); } catch { cur = null; shots = []; items = []; changed(); el("fit").classList.remove("has-pic"); say("fitfile"); } };
    el("fitgo").addEventListener("click", () => P.take && P.take(kind, own().length));
    const own = () => items.filter((i) => !i.shot.demo);

    P.fit = {
      count: () => own().length, kind: () => kind, clear() { items = []; changed(); },
      async blob() {                                          // снимок примерки для мастера, лицом к зрителю
        if (!own().length || !st) return null; const y = spin.yaw, p = spin.pitch, o = open; spin.yaw = spin.pitch = open = 0; paint(performance.now() + 9999);
        const c = document.createElement("canvas"), k = Math.min(1, 1100 / cv.width); c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); const g = c.getContext("2d"); g.fillStyle = "#A5081C"; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0, c.width, c.height);
        spin.yaw = y; spin.pitch = p; open = o; go(); return new Promise((r) => c.toBlob(r, "image/jpeg", .82));
      },
    };
    onLang.push(() => { label(); chips(); tabs(); changed(); say(""); }); label(); changed();
  });
})();
