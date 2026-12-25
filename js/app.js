(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const C = window.PLANKA, root = document.documentElement, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error("planka:", name, e); } };
  const store = { get(k) { try { return localStorage.getItem("planka." + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("planka." + k, v); } catch {} } };
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
  const want = store.get("lang"), LANGS = { ru: "ru", uz: "uz", uzc: "uz-Cyrl" };
  let lang = LANGS[want] ? want : (navigator.language || "").startsWith("uz") ? "uz" : "ru";
  const L = () => I18N[lang], onLang = [];

  /* ---------- Контакты и язык ---------- */
  safe("links", () => {
    $$("[data-tg]").forEach((a) => { a.href = "https://t.me/" + C.telegram; a.target = "_blank"; a.rel = "noopener"; });
    $$("[data-group]").forEach((a) => { a.href = "https://t.me/" + C.group; a.target = "_blank"; a.rel = "noopener"; });
    $$("[data-tel]").forEach((a) => (a.href = "tel:" + C.phone)); $("[data-teltext]").textContent = C.phoneText; $$("[data-map]").forEach((a) => (a.href = C.map));
    $("[data-route]").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(C.point);
    if (C.instagram) { const a = $("[data-ig]"); a.hidden = false; a.href = "https://www.instagram.com/" + C.instagram + "/"; a.target = "_blank"; a.rel = "noopener"; $("[data-igtext]").textContent = "@" + C.instagram; }
  });
  const ATTR = [["i18n", null], ["i18nAria", "aria-label"], ["i18nPh", "placeholder"], ["i18nTitle", "title"]];
  safe("collect", () => ATTR.forEach(([d, at]) => $$(`[data-${d.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}]`).forEach((e) => { const k = e.dataset[d]; I18N.ru[k] = at ? e.getAttribute(at) : e.textContent; })));
  function setLang(l) {
    lang = l; store.set("lang", l); root.lang = LANGS[l];
    // у Sofia Sans привычные л, д, т включаются только для русского языка
    document.body.lang = l === "uzc" ? "ru" : LANGS[l]; root.classList.toggle("cyr", l === "uzc"); $("#lang").value = l; document.title = L().title;
    ATTR.forEach(([d, at]) => $$(`[data-${d.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}]`).forEach((e) => { const t = L()[e.dataset[d]] ?? I18N.ru[e.dataset[d]]; at ? e.setAttribute(at, t) : (e.textContent = t); }));
    $$("[data-price]").forEach((e) => (e.textContent = fmt(C.prices[e.dataset.price]) + "\u00a0" + L().sum));
    const mapSrc = `https://www.google.com/maps?q=${C.point}&z=17&hl=${l === "ru" ? "ru" : "uz"}&output=embed`; if ($("#gmap").src !== mapSrc) $("#gmap").src = mapSrc;
    onLang.forEach((f) => safe("lang", f));
  }
  $("#lang").addEventListener("change", (e) => setLang(e.target.value));

  /* ---------- Рисуем изделие, вписанное в прямоугольник сцены ---------- */
  const PER = { planka: 4, kolodka: 5, kvadrokolodka: 4 };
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

  /* ---------- Первый экран: изделия меняются сами по кругу или нажатием ---------- */
  const SCENES = [
    { k: "planka", ids: ["diag", "flag", "guard", "navy3", "navy1", "sky", "maroon", "flagh", "red3", "navy2", "green", "grey"], bg: [165, 8, 28] },
    { k: "kolodka", ids: ["guard", "flag", "red3", "amber"], bg: [18, 62, 122] },
    { k: "kvadrokolodka", ids: ["flagh", "guard", "sky"], bg: [9, 92, 106] },
  ];
  safe("stage", () => {
    const cv = $("#stage"), show = $("#show"), tabs = $$(".tabs button"), hero = $(".hero"), bar = $(".tabs");
    const st = new GL3.Stage(cv); root.classList.add("gl");
    const { clamp, inOut } = GL3;
    let cur = 0, prev = -1, t0 = 0, mx = 0, my = 0, tx = 0, ty = 0, on = true, raf = 0, last = 0, auto = !reduce, turns = 0;
    const pick = (i) => { if (i === cur) return; prev = cur; cur = i; t0 = 0; tabs.forEach((b, j) => b.setAttribute("aria-pressed", j === i)); go(); };
    tabs.forEach((b, i) => b.addEventListener("click", () => { auto = false; pick(i); }));
    if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    function frame(now) {
      raf = 0; if (!on) return; t0 = t0 || now; const ease = 1 - Math.exp(-(now - last) / 110); last = now;
      const t = now - t0, out = prev < 0 || reduce ? 0 : 380, q = prev < 0 || reduce ? 1 : inOut(clamp(t / 900)), A = SCENES[Math.max(prev, 0)].bg, B = SCENES[cur].bg, c = A.map((v, k) => v + (B[k] - v) * q);
      show.style.setProperty("--bg", `rgb(${c.map(Math.round)})`); st.bg = c.map((v) => Math.pow(v / 255, 2.2));
      mx += (tx - mx) * ease * .5; my += (ty - my) * ease * .5; st.begin();
      const H = show.clientHeight, tall = innerWidth <= 820 || st.asp < 1, y0 = tall ? (hero.offsetTop + hero.offsetHeight + 14) / H : .1, y1 = bar.offsetTop / H - .015, mid = st.H * (.5 - (y0 + y1) / 2);
      const box = tall ? { x: 0, y: mid, w: st.W * .86, h: st.H * Math.max(.12, y1 - y0) * .74, max: 1.5 } : { x: st.W * .235, y: mid, w: st.W * .43, h: st.H * (y1 - y0) * .72 };
      const leaving = t < out, s = SCENES[leaving ? prev : cur], a = reduce ? 1 : leaving ? 1 - t / out : clamp((t - out) / 1700);
      drawProduct(st, s.k, s.ids, a, box, [.1 + my * .25, -.24 + (reduce ? 0 : Math.sin(now / 2600) * .06) + mx * .5, .1, reduce ? 0 : Math.sin(now / 1900) * .1]);
      // один круг показа, потом первый экран успокаивается
      if (auto && t > 6000) { if (++turns >= SCENES.length) auto = false; pick((cur + 1) % SCENES.length); }
      if (!reduce) go();
    }
    function go() { if (!raf && on) raf = requestAnimationFrame(frame); }
    new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }).observe(show);
    addEventListener("resize", go); if (document.fonts) document.fonts.ready.then(go); onLang.push(go);
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); on = false; root.classList.remove("gl"); });
    go();
  });
  safe("top", () => { const h = $(".top"), f = () => h.classList.toggle("is-solid", scrollY > 40); addEventListener("scroll", f, { passive: true }); f(); });

  /* ---------- Работы: стрелки, колесо вбок, перетаскивание мышью, палец ---------- */
  safe("works", () => {
    const S = [[776, 800], [800, 697], [800, 727], [800, 679], [800, 799], [800, 594], [769, 800], [800, 654], [800, 786], [800, 761], [751, 800], [800, 744], [800, 520], [800, 575], [800, 557], [687, 800]];
    const lane = $(".lane"), box = $("#box"), big = $("img", box), lp = $("#lp"), ln = $("#ln"), lc = $("#lc");
    const meds = $$(".medals button"), all = [...meds.map((b) => b.dataset.src), ...S.map((_, i) => `assets/works/r${String(i + 1).padStart(2, "0")}.webp`)];
    let at = 0; const names = (i) => (i < 3 ? $$("li", meds[i].closest("figure")).map((l) => l.textContent).join("; ") : `${L().photo} ${i - 2}`);
    const open = (i) => { at = (i + all.length) % all.length; big.src = all[at]; big.alt = names(at); if (!box.open) box.showModal(); };
    meds.forEach((b, i) => b.addEventListener("click", () => open(i)));
    S.forEach(([w, h], i) => { const b = document.createElement("button"), m = new Image(w, h); b.type = "button"; m.loading = "lazy"; m.decoding = "async"; m.draggable = false; m.src = all[i + 3]; b.append(m); b.addEventListener("click", () => open(i + 3)); lane.append(b); });
    const cards = $$("button", lane), pad = () => parseFloat(getComputedStyle(lane).paddingLeft), end = () => lane.scrollLeft >= lane.scrollWidth - lane.clientWidth - 4;
    const now = () => { const x = lane.scrollLeft + pad() + 4; let k = 0; cards.forEach((c, i) => { if (c.offsetLeft - lane.offsetLeft <= x) k = i; }); return k; };
    const to = (i) => { const c = cards[Math.max(0, Math.min(cards.length - 1, i))]; lane.scrollTo({ left: c.offsetLeft - lane.offsetLeft - pad(), behavior: reduce ? "auto" : "smooth" }); };
    const paint = () => { lp.disabled = lane.scrollLeft < 4; ln.disabled = end(); lc.textContent = `${end() ? cards.length : now() + 1} / ${cards.length}`; };
    lp.onclick = () => to(now() - 1); ln.onclick = () => to(now() + 1); lane.addEventListener("scroll", paint, { passive: true }); addEventListener("resize", paint); addEventListener("load", paint); paint();
    lane.addEventListener("keydown", (e) => { if (e.target !== lane) return; if (e.key === "ArrowRight") { e.preventDefault(); to(now() + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); to(now() - 1); } });
    let x0 = null, s0 = 0, moved = false;
    lane.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button) return; x0 = e.clientX; s0 = lane.scrollLeft; moved = false; });
    addEventListener("pointermove", (e) => { if (x0 === null) return; if (!moved && Math.abs(e.clientX - x0) > 6) { moved = true; lane.classList.add("is-drag"); } if (moved) lane.scrollLeft = s0 - (e.clientX - x0); });
    addEventListener("pointerup", () => { if (x0 === null) return; x0 = null; lane.classList.remove("is-drag"); setTimeout(() => (moved = false)); });
    lane.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    onLang.push(() => { meds.forEach((b, i) => ($("img", b).alt = names(i))); cards.forEach((b, i) => ($("img", b).alt = names(i + 3))); });
    $(".box__x").onclick = () => box.close(); $(".box__p").onclick = () => open(at - 1); $(".box__n").onclick = () => open(at + 1);
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
    box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") open(at - 1); if (e.key === "ArrowRight") open(at + 1); });
  });

  /* ---------- Заказ с фото ---------- */
  safe("order", () => {
    const el = (id) => document.getElementById(id), form = el("form"), val = (n) => $(`[name=${n}]:checked`).value, MAX = 6;
    let bot = false, pics = [], busy = false, loading = 0, note = "";
    const count = () => Math.max(1, Math.min(99, Math.round(+el("num").value) || 1));
    const files = () => pics.map((p, i) => new File([p.blob], `medal${i + 1}.jpg`, { type: "image/jpeg" }));
    const canShare = () => pics.length > 0 && matchMedia("(pointer:coarse)").matches && !!navigator.canShare && navigator.canShare({ files: files() });
    const total = () => count() * C.prices[val("kind")] + (val("ship") === "uzpost" ? C.uzpost : 0);
    function render(msg = "") {
      const ship = val("ship"), n = count(), l = L(); note = msg;
      el("sum").textContent = `${fmt(total())}\u00a0${l.sum}`;
      el("calc").textContent = `${n} × ${fmt(C.prices[val("kind")])}${ship === "uzpost" ? ` + ${fmt(C.uzpost)}` : ""}, ${ship === "uzpost" ? l.withship : ship === "bts" ? l.btsship : l.noship}`;
      el("uzp").textContent = el("uzp2").textContent = `${fmt(C.uzpost)}\u00a0${l.sum}`;
      el("cityf").hidden = ship === "self"; el("selfmap").hidden = ship !== "self"; el("whof").hidden = !bot;
      el("msg").textContent = msg ? l[msg] : bot ? "" : l[canShare() ? "hintShare" : pics.length ? "hintPhotos" : "hintChat"];
      el("send").disabled = busy || loading > 0;
      $$("button", el("thumbs")).forEach((b) => b.setAttribute("aria-label", l.del));
    }
    // уменьшаем снимок до 1600 px: быстрее уходит и пропадают GPS-данные из файла
    async function shrink(f) {
      const url = URL.createObjectURL(f);
      try {
        const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; }); const lim = 3600000 / 4 * 3 / MAX;
        for (const [side, q] of [[1600, .85], [1600, .7], [1280, .65], [1000, .55]]) {
          const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          const b = await new Promise((r) => c.toBlob(r, "image/jpeg", q)); if (b && (b.size <= lim || side === 1000)) return b;
        }
      } finally { URL.revokeObjectURL(url); }
    }
    async function add(list) {
      let msg = ""; loading++; render("adding");
      for (const f of list) { if (pics.length >= MAX) { msg = "toomany"; break; } try { const blob = await shrink(f); if (!blob) throw 0; if (pics.length < MAX) pics.push({ blob, url: URL.createObjectURL(blob) }); } catch { msg = "badphoto"; } }
      loading--; thumbs(); render(msg);
    }
    function thumbs() { el("thumbs").replaceChildren(...pics.map((p) => { const li = document.createElement("li"), im = new Image(), b = document.createElement("button"); im.src = p.url; im.alt = ""; b.type = "button"; b.onclick = () => { URL.revokeObjectURL(p.url); pics = pics.filter((x) => x !== p); thumbs(); render(); el("files").focus({ preventScroll: true }); }; li.append(im, b); return li; })); }
    el("files").addEventListener("change", async (e) => { const l = [...e.target.files]; e.target.value = ""; await add(l); });
    const drop = el("drop"); ["dragenter", "dragover"].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add("is-over"); })); ["dragleave", "drop"].forEach((n) => drop.addEventListener(n, () => drop.classList.remove("is-over")));
    drop.addEventListener("drop", (e) => { e.preventDefault(); add([...e.dataTransfer.files]); });
    const text = () => { const l = L(), m = l.m, ship = val("ship"); return [m.hi, `${m.kind}: ${l.kinds[val("kind")]}`, `${m.n}: ${count()}`, `${m.s}: ${l.ships[ship]}`, ship !== "self" && el("city").value.trim() && `${m.c}: ${el("city").value.trim()}`, el("note").value.trim() && `${m.w}: ${el("note").value.trim()}`, `${m.t}: ${fmt(total())} ${l.sum}${ship === "bts" ? ", " + l.btsship : ""}`].filter(Boolean).join("\n"); };
    const b64 = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(b); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); if (busy || loading) return; el("num").value = count(); el("who").classList.remove("is-bad");
      if (bot) {
        if (!pics.length && !el("note").value.trim()) { render("nophoto"); return el("files").focus(); }
        if (el("who").value.trim().length < 3) { el("who").classList.add("is-bad"); render("nowho"); return el("who").focus(); }
        busy = true; render("sending");
        try {
          const photos = await Promise.all(pics.map((p) => b64(p.blob)));
          const r = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: val("kind"), count: count(), ship: val("ship"), city: val("ship") === "self" ? "" : el("city").value, who: el("who").value, note: el("note").value, site: el("site").value, photos }) });
          const j = await r.json(); if (!r.ok || !j.ok) throw 0; busy = false;
          pics.forEach((p) => URL.revokeObjectURL(p.url)); pics = []; el("note").value = ""; thumbs(); render(j.photos === false ? "sentnophoto" : "sent");
        } catch { busy = false; render("fail"); }
        return;
      }
      if (canShare()) { try { await navigator.share({ files: files(), text: text() }); return; } catch (x) { if (x && x.name === "AbortError") return; } }
      const url = `https://t.me/${C.telegram}?text=${encodeURIComponent(text())}`; window.open(url, "_blank", "noopener");
    });
    $$("[data-step]").forEach((b) => b.addEventListener("click", () => { el("num").value = Math.max(1, Math.min(99, count() + +b.dataset.step)); render(); }));
    el("num").addEventListener("input", () => render()); el("num").addEventListener("change", () => { el("num").value = count(); render(); });
    $$("[name=kind],[name=ship]").forEach((r) => r.addEventListener("change", () => render()));
    onLang.push(() => render(note));
    if (location.protocol.startsWith("http")) fetch("/api/order", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { bot = !!(j && j.ready); render(note); }).catch(() => {});
  });

  /* ---------- Шаги, основатель, отзывы ---------- */
  safe("steps", () => { const s = $(".steps"), ids = ["flag", "navy3", "guard", "red3", "sky"], tall = matchMedia("(max-width:1000px)"); const paint = () => $$("i", s).forEach((e, i) => (e.style.background = RIBBONS.css(RIBBONS.by[ids[i]]).replace(/^linear-gradient\(90deg/, tall.matches ? "linear-gradient(180deg" : "linear-gradient(90deg"))); paint(); tall.addEventListener("change", paint); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { s.classList.add("is-in"); o.disconnect(); } }, { threshold: .15 }).observe(s); });
  safe("founder", () => { const f = C.founder; if (!f.name.ru || !f.quote.ru) return; $("#founder").hidden = false; const im = $("#f-photo"); if (f.photo) { im.src = f.photo; im.hidden = false; } onLang.push(() => { const t = (o) => (lang === "uzc" && o.uz ? I18N.toCyr(o.uz) : o[lang] || o.ru); $("#f-quote").textContent = `«${t(f.quote)}»`; $("#f-name").textContent = im.alt = t(f.name); $("#f-role").textContent = t(f.role); }); });
  safe("reviews", () => { if (!C.reviews.length) return; $("#reviews").hidden = false; onLang.push(() => $("#r-list").replaceChildren(...C.reviews.map((r) => { const d = document.createElement("div"), p = document.createElement("p"), b = document.createElement("b"); p.textContent = lang === "uzc" && r.uz ? I18N.toCyr(r.uz) : r[lang] || r.ru; b.textContent = r.name; d.append(p, b); return d; }))); });
  setLang(lang);
})();
