(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const C = window.PLANKA, root = document.documentElement, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error("planka:", name, e); } };
  const store = { get(k) { try { return localStorage.getItem("planka." + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("planka." + k, v); } catch {} } };
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
  let lang = store.get("lang") || ((navigator.language || "").startsWith("uz") ? "uz" : "ru");
  const L = () => I18N[lang], onLang = [];

  /* ---------- Контакты и язык ---------- */
  safe("links", () => {
    $$("[data-tg]").forEach((a) => { a.href = "https://t.me/" + C.telegram; a.target = "_blank"; a.rel = "noopener"; });
    $$("[data-group]").forEach((a) => { a.href = "https://t.me/" + C.group; a.target = "_blank"; a.rel = "noopener"; });
    $$("[data-tel]").forEach((a) => (a.href = "tel:" + C.phone)); $("[data-teltext]").textContent = C.phoneText; $("[data-map]").href = C.map;
    if (C.instagram) { const a = $("[data-ig]"); a.hidden = false; a.href = "https://www.instagram.com/" + C.instagram + "/"; a.target = "_blank"; a.rel = "noopener"; $("[data-igtext]").textContent = "@" + C.instagram; }
  });
  const ATTR = [["i18n", null], ["i18nAria", "aria-label"], ["i18nPh", "placeholder"]];
  safe("collect", () => ATTR.forEach(([d, at]) => $$(`[data-${d.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}]`).forEach((e) => { const k = e.dataset[d]; I18N.ru[k] = at ? e.getAttribute(at) : e.textContent; })));
  function setLang(l) {
    lang = l; store.set("lang", l); root.lang = l; document.title = L().title;
    ATTR.forEach(([d, at]) => $$(`[data-${d.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}]`).forEach((e) => { const t = L()[e.dataset[d]] ?? I18N.ru[e.dataset[d]]; at ? e.setAttribute(at, t) : (e.textContent = t); }));
    $$("[data-price]").forEach((e) => (e.textContent = fmt(C.prices[e.dataset.price]) + "\u00a0" + L().sum));
    $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === l)); onLang.forEach((f) => safe("lang", f));
  }
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

  /* ---------- Рисуем изделие, вписанное в прямоугольник сцены ---------- */
  const PER = { planka: 4, kolodka: 5, kvadroplanka: 4, kvadrokolodka: 4 };
  const split = (ids, n) => { const r = []; for (let i = 0; i < ids.length; i += n) r.push(ids.slice(i, i + n)); return r; };
  function drawProduct(st, kind, ids, a, box, rot, at) {
    if (!ids.length || a <= .001) return;
    const rows = split(ids, PER[kind]), n = rows.length, cols = Math.max(...rows.map((r) => r.length));
    const quad = kind.startsWith("kv"), rh = kind === "planka" ? .7 : quad ? (kind === "kvadrokolodka" ? 1.65 : 1.3) : 2.15;
    const w = quad ? cols * 1.32 + .1 : kind === "kolodka" ? cols + .75 : Math.max(cols, 2), h = n * rh;
    const s = Math.min(box.w / w, box.h / h, box.max || 1.9), { T, Sc, RX, RY, RZ, chain } = GL3;
    const G = chain(T(box.x, box.y, 0), RX(rot[0]), RY(rot[1]), RZ(rot[2]), Sc(s));
    const flat = (j) => (_, i) => (at ? at(j * PER[kind] + i) : 1);
    if (kind === "planka") return st.tubes(G, rows, a, { spin: rot[3] || 0, right: !at && innerWidth > 820, at: (j, i) => (at ? at(j * PER.planka + i) : 1) });
    rows.forEach((row, j) => {
      const g = chain(G, T(0, ((n - 1) / 2 - j) * rh + (kind === "kvadrokolodka" ? .12 : 0), j * .02));
      quad ? st.quadro(g, row, a, { rings: kind === "kvadrokolodka", at: flat(j) }) : st.kolodka(g, row, a, { at: flat(j) });
    });
  }

  /* ---------- Главная сцена ---------- */
  const SCENES = [
    { k: "planka", ids: ["diag", "flag", "guard", "navy3", "navy1", "sky", "maroon", "flagh", "red3", "navy2", "green", "grey"], bg: [165, 8, 28] },
    { k: "planka", ids: ["flag", "navy3", "guard", "red3", "diag", "navy1", "sky"], bg: [18, 62, 122] },
    { k: "kolodka", ids: ["guard", "flag", "red3", "amber"], bg: [165, 8, 28] },
    { k: "kvadroplanka", ids: ["flag", "flagh", "navy1", "navy2"], bg: [44, 47, 56] },
    { k: "kvadrokolodka", ids: ["flagh", "guard", "sky"], bg: [9, 92, 106] },
  ];
  safe("stage", () => {
    const cv = $("#stage"), show = $("#show"), pin = $(".show__pin"), caps = $$(".cap"), bars = $(".bars");
    const st = new GL3.Stage(cv); root.classList.add("gl");
    const { clamp, inOut } = GL3, N = SCENES.length;
    const y = () => window.scrollY, top = () => show.offsetTop, span = () => show.offsetHeight - pin.offsetHeight;
    SCENES.forEach((s, i) => { const b = document.createElement("button"); b.type = "button"; b.addEventListener("click", () => scrollTo({ top: top() + span() * i / (N - 1), behavior: reduce ? "auto" : "smooth" })); bars.append(b); });
    onLang.push(() => $$("button", bars).forEach((b, i) => b.setAttribute("aria-label", i ? L().kinds[SCENES[i].k] : L().hero)));
    let p = -1, cur = -1, t0 = 0, mx = 0, my = 0, tx = 0, ty = 0, on = true, raf = 0, last = 0;
    if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    function frame(now) {
      raf = 0; if (!on) return; t0 = t0 || now; const ease = 1 - Math.exp(-(now - last) / 110); last = now;
      const goal = clamp((y() - top()) / Math.max(1, span())) * (N - 1); p = p < 0 || reduce ? goal : p + (goal - p) * ease;
      const i = Math.round(p);
      if (i !== cur) { cur = i; caps.forEach((c, j) => c.classList.toggle("is-on", j === i)); $$("button", bars).forEach((b, j) => b.setAttribute("aria-current", j === i)); }
      // цвет сукна перетекает от изделия к изделию
      const f = Math.floor(p), q = inOut(clamp((p - f - .3) / .4)), A = SCENES[f].bg, B = SCENES[Math.min(N - 1, f + 1)].bg, c = A.map((v, k) => v + (B[k] - v) * q);
      pin.style.setProperty("--bg", `rgb(${c.map(Math.round)})`); st.bg = c.map((v) => Math.pow(v / 255, 2.2));
      mx += (tx - mx) * ease * .5; my += (ty - my) * ease * .5; st.begin();
      const tall = innerWidth <= 820 || st.asp < 1; let y0 = 0, y1 = 0;
      if (tall) { const last = caps[cur].querySelector(":scope > .row, :scope > .btn"), r = pin.getBoundingClientRect(); y0 = (last.getBoundingClientRect().bottom - r.top + 14) / r.height; y1 = 1 - 60 / r.height; }
      const box = tall ? { x: 0, y: st.H * (.5 - (y0 + y1) / 2), w: st.W * .86, h: st.H * Math.max(.12, y1 - y0) * .74, max: 1.5 } : { x: st.W * .235, y: 0, w: st.W * .46, h: st.H * .58 };
      const d = p - i, sway = reduce ? 0 : Math.sin(now / 2600) * .06;
      let a = reduce ? 1 : clamp(1 - (Math.abs(d) - .16) / .3); if (i === 0 && !reduce) a *= clamp((now - t0 - 150) / 2300);
      const s = SCENES[i]; drawProduct(st, s.k, s.ids, a, box, [.1 + my * .25, -.24 + sway + mx * .5 + d * 1.1, .1, reduce ? 0 : Math.sin(now / 1900) * .1]);
      if (!reduce) raf = requestAnimationFrame(frame);
    }
    const go = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }).observe(pin);
    addEventListener("scroll", go, { passive: true }); addEventListener("resize", go);
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); on = false; root.classList.remove("gl"); });
    go();
  });
  safe("top", () => { const h = $(".top"), f = () => h.classList.toggle("is-solid", scrollY > (root.classList.contains("gl") ? $("#show").offsetHeight - 80 : 20)); addEventListener("scroll", f, { passive: true }); f(); });

  /* ---------- Работы ---------- */
  safe("works", () => {
    const S = [[800, 667], [800, 737], [800, 663], [770, 800], [800, 748], [800, 697], [800, 679], [800, 594], [800, 520], [734, 800], [743, 800], [800, 620], [788, 800], [800, 727], [800, 600], [800, 683]];
    const lanes = $$(".lane"), inner = $$(".lane__in"), box = $("#box"), big = $("img", box); let at = 0;
    const src = (i) => `assets/works/w${String(i + 1).padStart(2, "0")}.webp`;
    const label = (i) => `${L().photo} ${i + 1}`, open = (i) => { at = (i + S.length) % S.length; big.src = src(at); big.alt = label(at); if (!box.open) box.showModal(); };
    S.forEach(([w, h], i) => { const b = document.createElement("button"), m = new Image(w, h); b.type = "button"; m.loading = "lazy"; m.decoding = "async"; m.src = src(i); b.append(m); b.dataset.i = i; b.addEventListener("click", () => open(i)); inner[i % 2].append(b); });
    onLang.push(() => $$(".lane img").forEach((m) => (m.alt = label(+m.parentNode.dataset.i))));
    $(".box__x").onclick = () => box.close(); $(".box__p").onclick = () => open(at - 1); $(".box__n").onclick = () => open(at + 1);
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
    box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") open(at - 1); if (e.key === "ArrowRight") open(at + 1); });
    // на компьютере ряды едут от прокрутки, на сенсорных экранах листаются пальцем
    if (reduce || !matchMedia("(hover:hover) and (min-width:821px)").matches) return lanes.forEach((l) => l.classList.add("is-swipe"));
    const move = () => { const r = $("#works").getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const k = GL3.clamp((innerHeight - r.top) / (innerHeight + r.height)); inner.forEach((l, j) => { const d = Math.max(0, l.scrollWidth - innerWidth); l.style.transform = `translate3d(${-(j ? 1 - k : k) * d}px,0,0)`; }); };
    addEventListener("scroll", move, { passive: true }); addEventListener("resize", move); addEventListener("load", move); move();
    // фокус с клавиатуры: показать снимок целиком, даже если ряд уехал
    lanes.forEach((l) => l.addEventListener("focusin", (e) => { if (!e.target.matches(":focus-visible")) return; l.scrollLeft = 0; const r = e.target.getBoundingClientRect(), t = e.target.closest(".lane__in"), x = new DOMMatrix(getComputedStyle(t).transform).m41; if (r.left < 0 || r.right > innerWidth) t.style.transform = `translate3d(${x - r.left + 40}px,0,0)`; }));
  });

  /* ---------- Конструктор ---------- */
  safe("order", () => {
    const MAX = 20, kinds = Object.keys(C.prices), form = $("#form"), el = (id) => document.getElementById(id);
    let s = { kind: "planka", ids: ["flag", "navy3", "guard", "red3"], ship: "UzPost", awards: "", city: "" };
    try { const o = JSON.parse(store.get("order")); if (o && kinds.includes(o.kind) && Array.isArray(o.ids)) s = { ...s, ...o, ids: o.ids.filter((i) => RIBBONS.by[i]).slice(0, MAX) }; } catch {}
    let born = s.ids.map(() => 0), switched = 0, kick = () => {}, warn = "";
    const name = (id) => RIBBONS.by[id][lang];
    RIBBONS.list.forEach((r) => { const b = document.createElement("button"); b.type = "button"; b.style.background = RIBBONS.css(r); b.dataset.id = r.id; if (r.k === "q") b.textContent = "?"; b.addEventListener("click", () => { if (s.ids.length >= MAX) warn = "full"; else { s.ids.push(r.id); born.push(performance.now()); } render(); }); el("pal").append(b); });
    function text() {
      const m = L().m, cnt = {}; s.ids.forEach((i) => (cnt[i] = (cnt[i] || 0) + 1));
      return [m.hi, "", `${m.kind}: ${L().kinds[s.kind]}`, `${m.n}: ${s.ids.length}`, s.ids.length && `${m.r}:\n${s.ids.map((i, n) => `${n + 1}) ${name(i)}`).join("\n")}`, s.awards.trim() && `${m.a}: ${s.awards.trim()}`, `${m.s}: ${s.ship}`, s.city.trim() && `${m.c}: ${s.city.trim()}`, `${m.t}: ${fmt(s.ids.length * C.prices[s.kind])} ${L().sum}`].filter((x) => x !== false && x !== "" && x !== 0 || x === "").join("\n").replace(/\n{3,}/g, "\n\n");
    }
    function render(note) {
      const n = s.ids.length, pr = C.prices[s.kind]; store.set("order", JSON.stringify(s));
      el("count").textContent = n; el("sum").textContent = `${fmt(n * pr)}\u00a0${L().sum}`; el("calc").textContent = `${n} × ${fmt(pr)}, ${L().calc}`;
      el("empty").classList.toggle("is-on", !n); el("clear").hidden = !n;
      el("picked").replaceChildren(...s.ids.map((id, i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.style.background = RIBBONS.css(RIBBONS.by[id]); b.setAttribute("aria-label", `${L().del}: ${name(id)}`); b.title = name(id); b.onclick = () => { s.ids.splice(i, 1); born.splice(i, 1); render(); ($$("button", el("picked"))[Math.min(i, s.ids.length - 1)] || $("#pal button")).focus({ preventScroll: true }); }; li.append(b); return li; }));
      $$("button", el("pal")).forEach((b) => { b.title = name(b.dataset.id); b.setAttribute("aria-label", `${L().add}: ${name(b.dataset.id)}`); });
      el("send").href = `https://t.me/${C.telegram}?text=${encodeURIComponent(text())}`; el("msg").textContent = L()[note || warn || "sendn"]; warn = ""; kick();
    }
    const setKind = (k) => { s.kind = k; switched = performance.now(); born = s.ids.map(() => 0); $(`[name=kind][value=${k}]`).checked = true; render(); };
    $$("[name=kind]").forEach((r) => r.addEventListener("change", () => setKind(r.value))); $$("[data-pick]").forEach((a) => a.addEventListener("click", () => setKind(a.dataset.pick)));
    $$("[name=ship]").forEach((r) => { r.checked = r.value === s.ship; r.addEventListener("change", () => { s.ship = r.value; render(); }); });
    ["awards", "city"].forEach((k) => { el(k).value = s[k]; el(k).addEventListener("input", () => { s[k] = el(k).value; render(); }); });
    el("clear").onclick = () => { s.ids = []; born = []; render(); $("#pal button").focus({ preventScroll: true }); };
    form.addEventListener("submit", (e) => e.preventDefault());
    el("send").addEventListener("click", (e) => { if (!s.ids.length && !s.awards.trim()) { e.preventDefault(); render("pick"); } });
    el("copy").onclick = async () => {
      if (!s.ids.length && !s.awards.trim()) return render("pick");
      try { await navigator.clipboard.writeText(text()); render("copied"); }
      catch { const t = document.createElement("textarea"); t.value = text(); document.body.append(t); t.select(); const ok = document.execCommand("copy"); t.remove(); render(ok ? "copied" : "copyfail"); }
    };
    $(`[name=kind][value=${s.kind}]`).checked = true; onLang.push(() => render());

    safe("mini", () => {
      const cv = el("mini"), st = new GL3.Stage(cv), { clamp, outExpo } = GL3; st.bg = [.5, .01, .03]; let on = false, raf = 0, seen = false, mx = 0, tx = 0;
      cv.parentNode.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; });
      const frame = (now) => {
        raf = 0; if (!on) return; mx += (tx - mx) * .08; st.begin();
        const a = reduce ? 1 : clamp((now - switched) / 1500), at = (i) => (reduce || !born[i] ? 1 : outExpo(clamp((now - born[i]) / 900)));
        drawProduct(st, s.kind, s.ids, a, { x: 0, y: 0, w: st.W * .84, h: st.H * .74, max: 1.5 }, [.12, (reduce ? 0 : Math.sin(now / 2400) * .13) + mx * .7, 0, 0], at);
        if (!reduce) raf = requestAnimationFrame(frame);
      };
      kick = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
      new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !seen) { seen = true; switched = performance.now(); } kick(); }).observe(cv); addEventListener("resize", () => kick());
    });
  });

  /* ---------- Шаги, основатель, отзывы ---------- */
  safe("steps", () => { const s = $(".steps"), ids = ["flag", "navy3", "guard", "red3", "sky"], tall = matchMedia("(max-width:1000px)"); const paint = () => $$("i", s).forEach((e, i) => (e.style.background = RIBBONS.css(RIBBONS.by[ids[i]]).replace(/^linear-gradient\(90deg/, tall.matches ? "linear-gradient(180deg" : "linear-gradient(90deg"))); paint(); tall.addEventListener("change", paint); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { s.classList.add("is-in"); o.disconnect(); } }, { threshold: .15 }).observe(s); });
  safe("founder", () => { const f = C.founder; if (!f.name.ru || !f.quote.ru) return; $("#founder").hidden = false; const im = $("#f-photo"); if (f.photo) { im.src = f.photo; im.hidden = false; } onLang.push(() => { const t = (o) => o[lang] || o.ru; $("#f-quote").textContent = `«${t(f.quote)}»`; $("#f-name").textContent = im.alt = t(f.name); $("#f-role").textContent = t(f.role); }); });
  safe("reviews", () => { if (!C.reviews.length) return; $("#reviews").hidden = false; onLang.push(() => $("#r-list").replaceChildren(...C.reviews.map((r) => { const d = document.createElement("div"), p = document.createElement("p"), b = document.createElement("b"); p.textContent = r[lang] || r.ru; b.textContent = r.name; d.append(p, b); return d; }))); });
  setLang(I18N[lang] ? lang : "ru");
})();
