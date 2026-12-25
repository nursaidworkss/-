/* Ленты для 3D и конструктора. Цвета сняты с фото работ planka_uz.
   s: полосы слева направо [цвет, ширина]; k: v полосы вдоль, h поперёк, d по диагонали. */
(function () {
  const M = (a) => a.concat(a.slice(0, -1).reverse());      // зеркальная лента
  const R = [
    { id: "flag",  k: "v", s: [["#1E86C8", 30], ["#C8202F", 4], ["#F3F2EE", 30], ["#C8202F", 4], ["#1F8A45", 30]], ru: "голубая, белая, зелёная", uz: "havorang, oq, yashil" },
    { id: "diag",  k: "d", s: [["#1E86C8", 26], ["#C8202F", 4], ["#F3F2EE", 36], ["#C8202F", 4], ["#14663A", 26]], ru: "голубая, белая, зелёная, по диагонали", uz: "havorang, oq, yashil, qiya" },
    { id: "flagh", k: "h", s: [["#1E86C8", 30], ["#C8202F", 4], ["#F3F2EE", 26], ["#C8202F", 4], ["#14663A", 30]], ru: "голубая, белая, зелёная, поперёк", uz: "havorang, oq, yashil, ko'ndalang" },
    { id: "navy3", k: "v", s: M([["#1B2F86", 18], ["#EBCB1E", 8], ["#1B2F86", 10], ["#EBCB1E", 8]]), ru: "синяя, три жёлтые полосы", uz: "ko'k, uchta sariq chiziq" },
    { id: "navy2", k: "v", s: [["#1B2F86", 30], ["#EBCB1E", 9], ["#1B2F86", 18], ["#EBCB1E", 9], ["#1B2F86", 30]], ru: "синяя, две жёлтые полосы", uz: "ko'k, ikkita sariq chiziq" },
    { id: "navy1", k: "v", s: [["#1B2F86", 42], ["#EBCB1E", 12], ["#1B2F86", 42]], ru: "синяя, одна жёлтая полоса", uz: "ko'k, bitta sariq chiziq" },
    { id: "guard", k: "v", s: [["#18214F", 20], ["#E3B623", 5], ["#8C1F28", 24], ["#E3B623", 5], ["#18214F", 20], ["#E3B623", 5], ["#8FA6BE", 20]], ru: "синяя, бордовая, серая", uz: "ko'k, to'q qizil, kulrang" },
    { id: "red3",  k: "v", s: M([["#CF2A24", 20], ["#EFA21E", 6], ["#CF2A24", 7], ["#EFA21E", 6]]), ru: "красная, три золотые полосы", uz: "qizil, uchta tilla chiziq" },
    { id: "green", k: "v", s: M([["#D5301F", 18], ["#168049", 14], ["#F3F2EE", 4], ["#168049", 8]]), ru: "зелёная с красными краями", uz: "yashil, qizil chetli" },
    { id: "amber", k: "v", s: [["#EDBE1C", 26], ["#2A201C", 44], ["#EDBE1C", 26]], ru: "жёлтая, чёрная, жёлтая", uz: "sariq, qora, sariq" },
    { id: "sky",   k: "v", s: M([["#1C92CF", 24], ["#EBCB1E", 5], ["#1C92CF", 12], ["#128060", 16]]), ru: "голубая, зелёная, жёлтые полосы", uz: "havorang, yashil, sariq chiziqli" },
    { id: "maroon",k: "v", s: M([["#7C1C2A", 22], ["#F3F2EE", 5], ["#7C1C2A", 6], ["#F3F2EE", 5], ["#7C1C2A", 6]]), ru: "бордовая, белые полосы", uz: "to'q qizil, oq chiziqlar" },
    { id: "grey",  k: "v", s: M([["#1B4FA3", 20], ["#F3F2EE", 8], ["#8E99A8", 32]]), ru: "синяя, белая, серая", uz: "ko'k, oq, kulrang" },
    { id: "blue",  k: "v", s: [["#1673C6", 100]], ru: "голубая без полос", uz: "havorang, chiziqsiz" },
    { id: "ask",   k: "q", s: [["#6B7280", 100]], ru: "другая, пришлю фото", uz: "boshqa, rasmini yuboraman" },
  ];
  const by = {}; R.forEach((r) => (by[r.id] = r));

  // CSS-образец ленты для кнопок и полос
  function css(r) {
    const total = r.s.reduce((n, x) => n + x[1], 0); let p = 0;
    const stops = r.s.map(([c, w]) => { const a = p; p += (w / total) * 100; return `${c} ${a.toFixed(2)}% ${p.toFixed(2)}%`; });
    const ang = r.k === "h" ? 180 : r.k === "d" ? 118 : 90;
    return `linear-gradient(${ang}deg, ${stops.join(", ")})`;
  }

  // рисунок ленты на canvas: текстура для 3D
  function paint(r) {
    const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), total = r.s.reduce((n, x) => n + x[1], 0);
    const bands = (len, draw) => { let p = 0; r.s.forEach(([col, w], i) => { const a = p; p += (w / total) * len; g.fillStyle = col; draw(a - (i ? .5 : 0), p + .5); }); };
    if (r.k === "h") {
      // рисунок занимает лицевую половину валика
      g.fillStyle = r.s[0][0]; g.fillRect(0, 0, S, S / 2); g.fillStyle = r.s[r.s.length - 1][0]; g.fillRect(0, S / 2, S, S / 2);
      g.save(); g.translate(0, S * .3); bands(S * .4, (a, b) => g.fillRect(0, a, S, b - a)); g.restore();
    } else if (r.k === "d") {
      const sl = 1.5;                                      // наклон полос
      bands(S, (a, b) => { const y = S * .22, d = y * sl / 1; g.beginPath(); g.moveTo(a + d, S / 2 - y); g.lineTo(b + d, S / 2 - y); g.lineTo(b - d, S / 2 + y); g.lineTo(a - d, S / 2 + y); g.fill(); });
      g.globalCompositeOperation = "destination-over";
      g.fillStyle = r.s[0][0]; g.fillRect(0, 0, S / 2, S); g.fillStyle = r.s[r.s.length - 1][0]; g.fillRect(S / 2, 0, S / 2, S);
      g.globalCompositeOperation = "source-over";
    } else bands(S, (a, b) => g.fillRect(a, 0, b - a, S));
    if (r.k === "q") { g.fillStyle = "#E9ECF1"; g.font = "700 210px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", S / 2, S / 2); }
    // рубчик репсовой ленты
    for (let y = 0; y < S; y += 8) { g.fillStyle = "rgba(0,0,0,.17)"; g.fillRect(0, y, S, 3); g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(0, y + 4, S, 2); }
    return c;
  }
  window.RIBBONS = { list: R, by, css, paint };
})();
