(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const C = window.PLANKA, root = document.documentElement, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error("planka:", name, e); } };
  const store = { get(k) { try { return localStorage.getItem("planka." + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("planka." + k, v); } catch {} } };
  const el = (id) => document.getElementById(id);
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
  const LANGS = { ru: "ru", uz: "uz", uzc: "uz-Cyrl" };
  const asked = new URLSearchParams(location.search).get("lang"), want = LANGS[asked] ? asked : store.get("lang");   // ссылку ?lang=uz можно отправлять друзьям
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
  function drawProduct(st, kind, ids, a, box, rot, at, x = 0) {
    if (!ids.length || a <= .001) return;
    const rows = split(ids, PER[kind]), n = rows.length, cols = Math.max(...rows.map((r) => r.length));
    const quad = kind.startsWith("kv"), rh = kind === "planka" ? .7 : quad ? (kind === "kvadrokolodka" ? 1.65 : 1.3) : 2.15;
    const w = quad ? cols * 1.32 + .1 : kind === "kolodka" ? cols + .75 : Math.max(cols, 2), h = n * rh;
    const s = Math.min(box.w / w, box.h / h, box.max || 1.9) / (1 + x * .38), { T, Sc, RX, RY, RZ, chain } = GL3;
    const G = chain(T(box.x, box.y, 0), RX(rot[0]), RY(rot[1]), RZ(rot[2]), Sc(s));
    st.sh = Math.max(0, Math.cos(rot[1])) * (1 - x * .5);  st.back = .15 - Math.cos(rot[1]) * 3;   // зажимы видны только с оборота
    const flat = (j) => (_, i) => (at ? at(j * PER[kind] + i) : 1);
    if (kind === "planka") return st.tubes(G, rows, a, { x, spin: rot[3] || 0, right: !at && innerWidth > 820, at: (j, i) => (at ? at(j * PER.planka + i) : 1) });
    rows.forEach((row, j) => {
      const g = chain(G, T(0, ((n - 1) / 2 - j) * rh + (kind === "kvadrokolodka" ? .12 : 0), j * .02));
      quad ? st.quadro(g, row, a, { x, rings: kind === "kvadrokolodka", at: flat(j) }) : st.kolodka(g, row, a, { x, at: flat(j) });
    });
  }

  /* ---------- Вращение пальцем или мышью: с инерцией, потом возврат лицом ---------- */
  function spinner(cv, wake) {
    const s = { yaw: 0, pitch: 0, v: 0, held: false, used: 0, on: null }; let px = 0, py = 0, pt = 0, mouse = false;
    cv.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button) return; s.held = true; mouse = e.pointerType === "mouse"; px = e.clientX; py = e.clientY; pt = e.timeStamp; s.v = 0; cv.setPointerCapture(e.pointerId); cv.classList.add("is-held"); if (s.on) s.on(); wake(); });
    cv.addEventListener("pointermove", (e) => { if (!s.held) return; const d = (e.clientX - px) * .009, dt = Math.max(1, e.timeStamp - pt); s.yaw += d; s.v = s.v * .4 + d / dt * .6; if (mouse) s.pitch = Math.max(-.8, Math.min(.8, s.pitch + (e.clientY - py) * .006)); px = e.clientX; py = e.clientY; pt = e.timeStamp; wake(); });
    const end = () => { if (!s.held) return; s.held = false; s.used = 0; cv.classList.remove("is-held"); wake(); };
    ["pointerup", "pointercancel"].forEach((n) => cv.addEventListener(n, end));
    s.step = (dt) => {
      if (s.held) return true; if (reduce) s.v = 0; s.used += dt; s.yaw += s.v * dt; s.v *= Math.exp(-dt / 420);
      const home = Math.round(s.yaw / 6.28318) * 6.28318, rest = Math.abs(s.yaw - home) < .002 && Math.abs(s.pitch) < .002;
      if (s.used > 1800) { const k = 1 - Math.exp(-dt / 500); s.yaw += (home - s.yaw) * k; s.pitch -= s.pitch * k; }
      if (rest && Math.abs(s.v) < 1e-5) { s.yaw = s.pitch = 0; return false; } return true;
    };
    return s;
  }

  /* ---------- Первый экран: изделия меняются сами по кругу или нажатием ---------- */
  const SCENES = [
    { k: "planka", ids: ["diag", "flag", "guard", "navy3", "navy1", "sky", "maroon", "flagh", "red3", "navy2", "green", "grey"], bg: [165, 8, 28] },
    { k: "kolodka", ids: ["guard", "flag", "red3", "amber"], bg: [18, 62, 122] },
    { k: "kvadrokolodka", ids: ["flagh", "guard", "sky"], bg: [9, 92, 106] },
  ];
  safe("stage", () => {
    const cv = $("#stage"), show = $("#show"), tabs = $$(".tabs > button"), hero = $(".hero"), bar = $(".tabs");
    const st = new GL3.Stage(cv); root.classList.add("gl");
    const { clamp, inOut } = GL3;
    let cur = 0, prev = -1, t0 = 0, mx = 0, my = 0, tx = 0, ty = 0, on = true, raf = 0, last = 0, auto = !reduce, turns = 0, open = 0, openTo = 0;
    const spin = spinner(cv, () => go()), split3 = $("#split"); spin.on = () => (auto = false);
    const label = () => (split3.textContent = L()[openTo ? "join" : "split"]); onLang.push(label);
    split3.addEventListener("click", () => { auto = false; openTo = openTo ? 0 : 1; label(); go(); });
    const pick = (i) => { if (i === cur) return; prev = cur; cur = i; t0 = 0; tabs.forEach((b, j) => b.setAttribute("aria-pressed", j === i)); go(); };
    tabs.forEach((b, i) => b.addEventListener("click", () => { auto = false; pick(i); }));
    if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    function frame(now) {
      raf = 0; if (!on) return; t0 = t0 || now; const dt = Math.min(60, now - last), ease = 1 - Math.exp(-(now - last) / 110); last = now; const moving = spin.step(dt);
      // листаем вниз: изделие само раскрывается, страницу это не держит
      const slip = reduce ? 0 : clamp(scrollY / show.clientHeight) * .9; open += (Math.max(openTo, slip) - open) * (reduce ? 1 : 1 - Math.exp(-dt / 150));
      const t = now - t0, out = prev < 0 || reduce ? 0 : 380, q = prev < 0 || reduce ? 1 : inOut(clamp(t / 900)), A = SCENES[Math.max(prev, 0)].bg, B = SCENES[cur].bg, c = A.map((v, k) => v + (B[k] - v) * q);
      show.style.setProperty("--bg", `rgb(${c.map(Math.round)})`); st.bg = c.map((v) => Math.pow(v / 255, 2.2));
      mx += (tx - mx) * ease * .5; my += (ty - my) * ease * .5; st.begin();
      const H = show.clientHeight, tall = innerWidth <= 820 || st.asp < 1, y0 = tall ? (hero.offsetTop + hero.offsetHeight + 14) / H : .1, y1 = (bar.offsetTop - (tall && innerHeight > 640 ? 46 : 0)) / H - .015, mid = st.H * (.5 - (y0 + y1) / 2);
      const box = tall ? { x: 0, y: mid, w: st.W * .86, h: st.H * Math.max(.12, y1 - y0) * .74, max: 1.5 } : { x: st.W * .235, y: mid, w: st.W * .43, h: st.H * (y1 - y0) * .72 };
      const leaving = t < out, s = SCENES[leaving ? prev : cur], a = reduce ? 1 : leaving ? 1 - t / out : clamp((t - out) / 1700);
      drawProduct(st, s.k, s.ids, a, box, [.1 + my * .25 + spin.pitch, -.24 + (reduce ? 0 : Math.sin(now / 2600) * .06) + mx * .5 + spin.yaw, .1, reduce ? 0 : Math.sin(now / 1900) * .1], null, open);
      // один круг показа, потом первый экран успокаивается
      if (auto && t > 6000) { if (++turns >= SCENES.length) auto = false; pick((cur + 1) % SCENES.length); }
      if (!reduce || moving) go();
    }
    function go() { if (!raf && on) raf = requestAnimationFrame(frame); }
    new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }).observe(show);
    addEventListener("resize", go); if (document.fonts) document.fonts.ready.then(go); onLang.push(go);
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); on = false; root.classList.remove("gl"); });
    go();
  });
  const PL = (window.PL = { $, $$, el, C, L, fmt, safe, onLang, drawProduct, spinner, reduce });
  safe("top", () => { const h = $(".top"), f = () => h.classList.toggle("is-solid", scrollY > 40); addEventListener("scroll", f, { passive: true }); f(); });

  /* ---------- Работы: стрелки, колесо вбок, перетаскивание мышью, палец ---------- */
  safe("works", () => {
    const S = [[776, 800], [800, 697], [800, 727], [800, 679], [800, 799], [800, 594], [769, 800], [800, 654], [800, 786], [800, 761], [751, 800], [800, 744], [800, 520], [800, 575], [800, 557], [687, 800]];
    const lane = $(".lane"), box = $("#box"), big = $("img", box), lp = $("#lp"), ln = $("#ln"), lc = $("#lc");
    const meds = $$(".medals button"), all = [...meds.map((b) => b.dataset.src), ...S.map((_, i) => `assets/works/r${String(i + 1).padStart(2, "0")}.webp`)];
    let at = 0; const names = (i) => (i < 3 ? $$("li", meds[i].closest("figure")).map((l) => l.textContent).join("; ") : `${L().photo} ${i - 2}`);
    let zoom = false, ox = 0, oy = 0; const place = () => { big.style.transform = zoom ? `translate(${ox}px,${oy}px) scale(2.2)` : ""; box.classList.toggle("is-zoom", zoom); };
    const open = (i) => { zoom = false; place(); at = (i + all.length) % all.length; big.src = all[at]; big.alt = names(at); if (!box.open) box.showModal(); };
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
    // нажали на снимок: приблизить это место, ещё раз: вернуть; свайп листает
    const lim = () => { const w = big.offsetWidth * .6, h = big.offsetHeight * .6; ox = Math.max(-w, Math.min(w, ox)); oy = Math.max(-h, Math.min(h, oy)); };
    let g = null; big.draggable = false;
    big.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button) return; g = { x: e.clientX, y: e.clientY, ox, oy, moved: false }; big.setPointerCapture(e.pointerId); });
    big.addEventListener("pointermove", (e) => { if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.hypot(dx, dy) > 8) g.moved = true; if (zoom && g.moved) { ox = g.ox + dx; oy = g.oy + dy; lim(); place(); } });
    big.addEventListener("pointercancel", () => (g = null));
    big.addEventListener("pointerup", (e) => { if (!g) return; const dx = e.clientX - g.x, m = g.moved; g = null; if (m) { if (!zoom && Math.abs(dx) > 50) open(at + (dx < 0 ? 1 : -1)); return; } if (!zoom) { const r = big.getBoundingClientRect(); ox = (r.left + r.width / 2 - e.clientX) * 1.2; oy = (r.top + r.height / 2 - e.clientY) * 1.2; lim(); } zoom = !zoom; place(); });
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
    box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") open(at - 1); if (e.key === "ArrowRight") open(at + 1); });
  });

  /* ---------- Фото клиента: общие для примерки и заказа ---------- */
  const bag = { MAX: 6, pics: [], subs: [], on(f) { this.subs.push(f); }, tell() { this.subs.forEach((f) => safe("bag", f)); } };
  {
    // уменьшаем снимок до 1600 px: быстрее уходит и пропадают GPS-данные из файла
    async function shrink(f) {
      const url = URL.createObjectURL(f);
      try {
        const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; }); const lim = 3600000 / 4 * 3 / (bag.MAX + 1);
        for (const [side, q] of [[1600, .85], [1600, .7], [1280, .65], [1000, .55]]) {
          const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          const b = await new Promise((r) => c.toBlob(r, "image/jpeg", q)); if (b && (b.size <= lim || side === 1000)) return b;
        }
      } finally { URL.revokeObjectURL(url); }
    }
    bag.add = async (list) => {
      let msg = ""; bag.loading = (bag.loading || 0) + 1; bag.wait && bag.wait();
      for (const f of list) { if (bag.pics.length >= bag.MAX) { msg = "toomany"; break; } try { const blob = await shrink(f); if (!blob) throw 0; if (bag.pics.length < bag.MAX) bag.pics.push({ blob, url: URL.createObjectURL(blob) }); } catch { msg = "badphoto"; } }
      bag.loading--; bag.msg = msg; bag.tell(); return msg;
    };
    bag.remove = (p) => { bag.pics = bag.pics.filter((x) => x !== p); bag.msg = ""; bag.tell(); URL.revokeObjectURL(p.url); };
    bag.clear = () => { const old = bag.pics; bag.pics = []; bag.msg = ""; bag.tell(); old.forEach((p) => URL.revokeObjectURL(p.url)); };
  }

  PL.bag = bag;

  /* ---------- Заказ с фото ---------- */
  safe("order", () => {
    const form = el("form"), val = (n) => $(`[name=${n}]:checked`).value, pics = () => bag.pics, tried = () => (PL.fit ? PL.fit.count() : 0);
    let bot = false, busy = false, note = "", id = "", shot = null;
    const loading = () => (bag.loading || 0) > 0, newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2));
    const count = () => Math.max(1, Math.min(99, Math.round(+el("num").value) || 1));
    const files = () => [...(shot ? [new File([shot], "primerka.jpg", { type: "image/jpeg" })] : []), ...pics().map((p, i) => new File([p.blob], `medal${i + 1}.jpg`, { type: "image/jpeg" }))];
    const canShare = () => pics().length > 0 && matchMedia("(pointer:coarse)").matches && !!navigator.canShare && navigator.canShare({ files: files() });
    const total = () => count() * C.prices[val("kind")] + (val("ship") === "uzpost" ? C.uzpost : 0);
    // телефон или ник: то, по чему действительно можно ответить
    const contactOk = (v) => { const d = v.replace(/\D/g, "").length; return (d >= 9 && d <= 15 && !/[a-zа-я]/i.test(v)) || /^(@|(https?:\/\/)?t\.me\/)?[a-z]\w{4,31}$/i.test(v); };
    function render(msg = "") {
      const ship = val("ship"), n = count(), l = L(); note = msg;
      el("sum").textContent = `${fmt(total())}\u00a0${l.sum}`;
      el("calc").textContent = `${n} × ${fmt(C.prices[val("kind")])}${ship === "uzpost" ? ` + ${fmt(C.uzpost)}` : ""}, ${ship === "uzpost" ? l.withship : ship === "bts" ? l.btsship : l.noship}`;
      el("uzp").textContent = el("uzp2").textContent = `${fmt(C.uzpost)}\u00a0${l.sum}`;
      el("cityf").hidden = ship === "self"; el("selfmap").hidden = ship !== "self"; el("whof").hidden = !bot;
      el("tried").textContent = tried() ? `${l.tried} ${tried()}` : "";
      el("msg").textContent = msg ? l[msg] : bot ? "" : l[canShare() ? "hintShare" : pics().length ? "hintPhotos" : "hintChat"];
      el("send").disabled = busy || loading();
      $$("button", el("thumbs")).forEach((b) => b.setAttribute("aria-label", l.del));
    }
    function thumbs() { el("thumbs").replaceChildren(...pics().map((p) => { const li = document.createElement("li"), im = new Image(), b = document.createElement("button"); im.src = p.url; im.alt = ""; b.type = "button"; b.onclick = () => { bag.remove(p); el("files").focus({ preventScroll: true }); }; li.append(im, b); return li; })); }
    bag.wait = () => render("adding"); bag.on(() => { thumbs(); render(bag.msg); }); PL.refresh = () => render(note);
    PL.take = (kind, n) => { $(`[name=kind][value=${kind}]`).checked = true; if (n) el("num").value = n; render(); };
    el("files").addEventListener("change", async (e) => { const l = [...e.target.files]; e.target.value = ""; await bag.add(l); });
    const drop = el("drop"); ["dragenter", "dragover"].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add("is-over"); })); ["dragleave", "drop"].forEach((n) => drop.addEventListener(n, () => drop.classList.remove("is-over")));
    drop.addEventListener("drop", (e) => { e.preventDefault(); bag.add([...e.dataTransfer.files]); });
    el("who").addEventListener("input", () => { if (el("who").classList.contains("is-bad") && contactOk(el("who").value.trim())) { el("who").classList.remove("is-bad"); el("who").removeAttribute("aria-invalid"); render(); } });
    // написанное не пропадает, если страницу случайно обновили
    ["city", "who", "note"].forEach((k) => { try { el(k).value = sessionStorage.getItem("planka." + k) || ""; } catch {} el(k).addEventListener("input", () => { try { sessionStorage.setItem("planka." + k, el(k).value); } catch {} }); });
    const text = () => { const l = L(), m = l.m, ship = val("ship"); return [m.hi, `${m.kind}: ${l.kinds[val("kind")]}`, `${m.n}: ${count()}`, `${m.s}: ${l.ships[ship]}`, ship !== "self" && el("city").value.trim() && `${m.c}: ${el("city").value.trim()}`, el("note").value.trim() && `${m.w}: ${el("note").value.trim()}`, `${m.t}: ${fmt(total())} ${l.sum}${ship === "bts" ? ", " + l.btsship : ""}`].filter(Boolean).join("\n"); };
    const b64 = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(b); });
    const chat = (t) => `https://t.me/${C.telegram}?text=${encodeURIComponent(t)}`;
    let doneNo = "", donePics = true;
    const done = () => { if (!doneNo) return; const l = L(); el("doneh").textContent = `${l.doneh} ${doneNo}`; el("donet").textContent = l[donePics ? "sent" : "sentnophoto"]; el("donetg").href = chat(`${l.donem} ${doneNo}`); };
    async function submit(e) {
      e.preventDefault(); if (busy || loading()) return; el("num").value = count(); el("who").classList.remove("is-bad"); el("who").removeAttribute("aria-invalid");
      if (bot) {
        if (!pics().length && !el("note").value.trim()) { render("nophoto"); return el("files").focus(); }
        if (!contactOk(el("who").value.trim())) { el("who").classList.add("is-bad"); el("who").setAttribute("aria-invalid", "true"); render("nowho"); return el("who").focus(); }
        busy = true; id = id || newId(); render("sending");
        try {
          const pre = tried() ? await PL.fit.blob() : null, photos = await Promise.all(pics().map((p) => b64(p.blob)));
          const r = await fetch("/api/order", { method: "POST", signal: AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, lang, kind: val("kind"), count: count(), ship: val("ship"), city: val("ship") === "self" ? "" : el("city").value, who: el("who").value, note: el("note").value, site: el("site").value, tried: pre ? tried() : 0, preview: pre ? await b64(pre) : "", photos }) });
          if (r.status === 429) { busy = false; return render("many"); }
          const j = await r.json(); if (!r.ok || !j.ok) throw 0; busy = false; id = ""; doneNo = j.no || ""; donePics = j.photos !== false;
          bag.clear(); PL.fit && PL.fit.clear(); el("note").value = ""; try { sessionStorage.removeItem("planka.note"); } catch {} render();
          form.hidden = true; el("done").hidden = false; done(); el("doneh").focus({ preventScroll: true }); $("#order").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        } catch { busy = false; render("fail"); }
        return;
      }
      if (canShare()) { try { await navigator.share({ files: files(), text: text() }); return; } catch (x) { if (x && x.name === "AbortError") return; } }
      window.open(chat(text()), "_blank", "noopener");
    }
    form.addEventListener("submit", submit);
    // картинку примерки готовим заранее: «Поделиться» должно сработать сразу по нажатию
    let tm = 0; const prep = () => { clearTimeout(tm); tm = setTimeout(async () => { shot = tried() ? await PL.fit.blob() : null; }, 1400); }; const r0 = PL.refresh; PL.refresh = () => { r0(); if (!bot) prep(); };
    el("again").onclick = () => { doneNo = ""; el("done").hidden = true; form.hidden = false; render(); };
    $$("[data-step]").forEach((b) => b.addEventListener("click", () => { el("num").value = Math.max(1, Math.min(99, count() + +b.dataset.step)); render(); }));
    el("num").addEventListener("input", () => render()); el("num").addEventListener("change", () => { el("num").value = count(); render(); });
    $$("[name=kind],[name=ship]").forEach((r) => r.addEventListener("change", () => render()));
    onLang.push(() => { render(note); done(); });
    if (location.protocol.startsWith("http")) fetch("/api/order", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { bot = !!(j && j.ready); render(note); }).catch(() => {});
  });

  /* ---------- Быстрые кнопки внизу на телефоне: между первым экраном и формой ---------- */
  safe("dock", () => { const d = $(".dock"), hide = new Set(), io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? hide.add(e.target) : hide.delete(e.target))); const off = hide.size > 0; d.classList.toggle("is-on", !off); d.inert = off; }); ["#show", "#order", "#contacts", "#fit"].forEach((s) => io.observe($(s))); });

  /* ---------- Лента между разделами: едет вместе с прокруткой ---------- */
  safe("band", () => { const b = $(".band div"), ids = ["flag", "navy3", "guard", "red3", "sky", "maroon", "green", "navy2", "grey", "amber"]; [...ids, ...ids].forEach((i) => { const s = document.createElement("i"); s.style.background = RIBBONS.css(RIBBONS.by[i]); b.append(s); }); });

  /* ---------- Данные для Google: кто мы, где и почём ---------- */
  safe("seo", () => {
    const [lat, lng] = C.point.split(","), t = I18N.ru, s = document.createElement("script"); s.type = "application/ld+json";
    s.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [
      { "@type": "LocalBusiness", name: "planka_uz", telephone: C.phone, image: new URL("assets/brand/og.jpg", location.href).href, address: { "@type": "PostalAddress", streetAddress: "ТТЗ-1, рядом со стадионом «Локомотив»", addressLocality: "Ташкент", addressCountry: "UZ" }, geo: { "@type": "GeoCoordinates", latitude: +lat, longitude: +lng }, hasMap: C.map, sameAs: ["https://t.me/" + C.group, ...(C.instagram ? ["https://www.instagram.com/" + C.instagram + "/"] : [])], makesOffer: Object.entries(C.prices).map(([k, p]) => ({ "@type": "Offer", price: p, priceCurrency: "UZS", itemOffered: { "@type": "Product", name: t.kinds[k] } })) },
      { "@type": "FAQPage", mainEntity: $$(".faq details").map((d) => ({ "@type": "Question", name: t[$("summary", d).dataset.i18n], acceptedAnswer: { "@type": "Answer", text: t[$("p", d).dataset.i18n] } })) },
    ] }); document.head.append(s);
  });

  /* ---------- Шаги, основатель, отзывы ---------- */
  safe("steps", () => { const s = $(".steps"), ids = ["flag", "navy3", "guard", "red3", "sky"], tall = matchMedia("(max-width:1000px)"); const paint = () => $$("i", s).forEach((e, i) => (e.style.background = RIBBONS.css(RIBBONS.by[ids[i]]).replace(/^linear-gradient\(90deg/, tall.matches ? "linear-gradient(180deg" : "linear-gradient(90deg"))); paint(); tall.addEventListener("change", paint); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { s.classList.add("is-in"); o.disconnect(); } }, { threshold: .15 }).observe(s); });
  safe("founder", () => { const f = C.founder; if (!f.name.ru || !f.quote.ru) return; $("#founder").hidden = false; const im = $("#f-photo"); if (f.photo) { im.src = f.photo; im.hidden = false; } onLang.push(() => { const t = (o) => (lang === "uzc" && o.uz ? I18N.toCyr(o.uz) : o[lang] || o.ru); $("#f-quote").textContent = `«${t(f.quote)}»`; $("#f-name").textContent = im.alt = t(f.name); $("#f-role").textContent = t(f.role); }); });
  safe("reviews", () => { if (!C.reviews.length) return; $("#reviews").hidden = false; onLang.push(() => $("#r-list").replaceChildren(...C.reviews.map((r) => { const d = document.createElement("div"), p = document.createElement("p"), b = document.createElement("b"); p.textContent = lang === "uzc" && r.uz ? I18N.toCyr(r.uz) : r[lang] || r.ru; b.textContent = r.name; d.append(p, b); return d; }))); });
  setLang(lang);
})();
