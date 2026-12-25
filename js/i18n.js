/* Тексты. Русские лежат прямо в index.html, здесь служебные строки и узбекский.
   Узбекская кириллица получается из латиницы автоматически, второй раз переводить не нужно. */
window.I18N = {
  ru: {
    title: document.title, sum: "сум", kinds: { planka: "Планка", kolodka: "Колодка", kvadrokolodka: "Квадроколодка" },
    photo: "Фото работы", noship: "без доставки", withship: "вместе с доставкой UzPost", btsship: "плюс доставка BTS по тарифу", pcs: "шт.", split: "Разобрать", join: "Собрать", rib: "Лента", tried: "К заказу приложим вашу примерку. Лент:", many: "Слишком много заявок подряд. Подождите 10 минут или напишите нам в Telegram.", doneh: "Заказ принят:", donem: "Здравствуйте! Пишу по заказу",
    fithint: "Проведите поперёк ленты. Или нажмите на один её край, потом на другой.", fitdot: "Теперь нажмите на другой край ленты.", fitmore: "Лента снята. Проведите по следующей. Края линии можно подвинуть.", fitmax: "Для примерки хватит 24 лент. Остальные увидим на фото.", fitdemo1: "Это наш снимок с тремя лентами. Попробуйте провести ещё одну линию.", fitfile: "Пример откроется на сайте в интернете, а не из файла на компьютере.",
    del: "Убрать фото", nophoto: "Добавьте фото медалей или напишите комментарий.", nowho: "Проверьте контакт: нужен телефон, например +998 90 123 45 67, или ник в Telegram.", badphoto: "Этот файл не открылся. Попробуйте другое фото или снимок экрана.", toomany: "Можно добавить до 6 снимков.",
    adding: "Готовим фото…", sending: "Отправляем…", sent: "Заказ отправлен. Мы напишем вам по указанному контакту.", sentnophoto: "Заказ отправлен, но фото не загрузились. Пришлите их нам в Telegram.", fail: "Не получилось отправить. Напишите нам прямо в Telegram, ссылка ниже.",
    hintChat: "Откроется наш чат в Telegram с готовым текстом.", hintPhotos: "Откроется наш чат в Telegram с готовым текстом. Фото прикрепите там скрепкой.", hintShare: "Выберите Telegram и чат @planka_uz: фото и текст уйдут вместе.",
    ships: { self: "Заберу сам", uzpost: "UzPost", bts: "BTS" }, m: { hi: "Здравствуйте! Хочу заказать.", kind: "Изделие", n: "Медалей", s: "Получение", c: "Город", w: "Комментарий", t: "Сумма", p: "Фото" },
  },
  uz: {
    title: "planka_uz: medallar uchun planka va kolodkalar, Toshkent", sum: "so‘m", kinds: { planka: "Planka", kolodka: "Kolodka", kvadrokolodka: "Kvadrokolodka" },
    photo: "Ishimiz rasmi", noship: "yetkazib berishsiz", withship: "UzPost yetkazib berishi bilan", btsship: "va BTS yetkazib berish narxi", pcs: "dona", split: "Qismlarga ajratish", join: "Yig‘ish", rib: "Lenta", tried: "Buyurtmaga siz yig‘gan namunani qo‘shamiz. Lentalar soni:", many: "Ketma-ket juda ko‘p so‘rov yuborildi. 10 daqiqa kuting yoki Telegram orqali yozing.", doneh: "Buyurtma qabul qilindi:", donem: "Assalomu alaykum! Buyurtmam bo‘yicha yozyapman:",
    fithint: "Lentaning ko‘ndalangiga chizing. Yoki avval bir chetini, keyin ikkinchi chetini bosing.", fitdot: "Endi lentaning ikkinchi chetini bosing.", fitmore: "Lenta olindi. Keyingisiga o‘ting. Chiziq uchlarini surish mumkin.", fitmax: "Namuna uchun 24 ta lenta yetarli. Qolganini rasmda ko‘ramiz.", fitdemo1: "Bu bizning uchta lentali rasmimiz. Yana bitta chiziq chizib ko‘ring.", fitfile: "Namuna kompyuterdagi fayldan emas, internetdagi saytda ochiladi.",
    turn: "Mahsulotni aylantiring", call: "Qo‘ng‘iroq", dt: "Shu buyurtma bo‘yicha yozish", da: "Yana buyurtma berish",
    fh: "O‘z lentalaringizni sinab ko‘ring", ft: "Rasmda lentaning bir chetidan ikkinchi chetigacha chizing. Sayt chiziqlarni o‘qib, mahsulotingizni 3D ko‘rinishda yig‘adi.", ff: "Medallar rasmini qo‘shish", fd: "Misolda ko‘rsatish", fp: "Buyurtmani o‘zingiz yubormaguningizcha rasmlar qurilmangizda qoladi.", fe: "Mahsulotingiz shu yerda paydo bo‘ladi", fn: "Brauzeringiz 3D ko‘rsatmaydi. Rasmni pastdagi forma orqali yuboring, namunasiz ham tayyorlaymiz.", fl: "Chapga", fr: "O‘ngga", fu: "Chiziqlarni burish", fx: "Olib tashlash", fa: "Ko‘rinish taxminiy. Lentalar va tartibni ish boshlashdan oldin siz bilan aniqlaymiz.", fg: "Shundayini buyurtma qilish",
    del: "Rasmni olib tashlash", nophoto: "Medallar rasmini qo‘shing yoki izoh yozing.", nowho: "Kontaktni tekshiring: telefon, masalan +998 90 123 45 67, yoki Telegramdagi nikingiz kerak.", badphoto: "Bu fayl ochilmadi. Boshqa rasm yoki skrinshotni tanlang.", toomany: "6 tagacha rasm qo‘shish mumkin.",
    adding: "Rasmlar tayyorlanmoqda…", sending: "Yuborilmoqda…", sent: "Buyurtma yuborildi. Siz qoldirgan kontakt orqali yozamiz.", sentnophoto: "Buyurtma yuborildi, lekin rasmlar yuklanmadi. Ularni bizga Telegram orqali yuboring.", fail: "Yuborib bo‘lmadi. Bizga to‘g‘ridan-to‘g‘ri Telegram orqali yozing, havola pastda.",
    hintChat: "Telegramdagi chatimiz tayyor matn bilan ochiladi.", hintPhotos: "Telegramdagi chatimiz tayyor matn bilan ochiladi. Rasmlarni o‘sha yerda biriktiring.", hintShare: "Telegram va @planka_uz chatini tanlang: rasmlar va matn birga ketadi.",
    ships: { self: "O‘zim olib ketaman", uzpost: "UzPost", bts: "BTS" }, m: { hi: "Assalomu alaykum! Buyurtma bermoqchiman.", kind: "Mahsulot", n: "Medallar soni", s: "Olish usuli", c: "Shahar", w: "Izoh", t: "Summa", p: "Rasmlar" },
    skip: "Ishlarga o‘tish", nav: "Bo‘limlar", nav1: "Ishlarimiz", nav2: "Sifat", nav3: "Yetkazish va to‘lov", nav4: "Aloqa", write: "Buyurtma",
    h1: "Medallaringiz uchun planka va kolodkalar", lead: "Barcha kuch ishlatar tuzilmalar uchun buyurtma asosida tayyorlaymiz. Barcha davlatlar mukofotlari.", cta: "Medallar rasmini yuborish", cta2: "Ishlarni ko‘rish",
    p1: "Planka", p2: "Kolodka", p4: "Kvadrokolodka", per: "bitta medal uchun", bars: "Mahsulotlar",
    wh: "Ishlarimiz", wt: "Rasmdagi planka va kolodkalarni biz tayyorlaganmiz. Kattalashtirish uchun rasmni bosing.", wl: "Telegram guruhimizda yana rasmlar bor",
    mt: "Mukofotlar chapdan o‘ngga", m11: "O‘zbekiston Qurolli Kuchlariga 20 yil, 1992–2012", m12: "Janubi-g‘arbiy maxsus harbiy okrugga 25 yil, 1998–2023", m13: "O‘zbekiston Qurolli Kuchlariga 25 yil, 1992–2017",
    m21: "O‘zbekiston DXX Chegara qo‘shinlari harbiy qismiga 25 yil", m22: "Chegara qo‘shinlari qo‘mondonlari kengashiga 25 yil", m23: "«Vatan himoyachisi»", m24: "«Chegaradagi xizmati uchun», Qizil Yulduz ordenli Termiz chegara otryadi",
    m31: "O‘zbekiston Konstitutsiyasining 30 yilligi", m32: "O‘zbekiston Prokuraturasiga 30 yil", m33: "Davlat bojxona xizmatiga 30 yil",
    kh: "Yaqindan ko‘ring", kt: "Lentalarning bir yarim mingdan ortiq turi bor. Shuning uchun ularni aynan sizning medallaringiz rasmiga qarab tanlaymiz.", k1: "Lentalar bir-biriga zich", k1t: "Lentalar zich joylashgan, chiziqlari tekis, usti yaltiroq.", k2: "Mustahkam qisqichlar", k2t: "Plankani formada orqa tomondan ushlab turadi.", k3: "Har bir medalga alohida halqa", k3t: "Kvadrokolodkada medallar o‘z lentasi ostida osilib turadi.",
    oh: "Medallar rasmini yuboring", ot: "Nomlarini bilish shart emas. Medallarni lentalari bilan birga rasmga oling, qolganini o‘zimiz qilamiz.", f1: "Rasm qo‘shish", f1t: "6 tagacha rasm. Kompyuterda shu yerga sudrab olib kelish mumkin.",
    l1: "Mahsulot", l3: "Nechta medal", l4: "Izoh, kerak bo‘lsa", l5: "Qanday olasiz", l6: "Shahar yoki tuman", l7: "Telefoningiz yoki Telegramdagi nikingiz", less: "Kamroq", more: "Ko‘proq",
    d1: "O‘zim olib ketaman", d1t: "TTZ-1, «Lokomotiv» stadioni yonida", d3t: "Narxi olish joyiga bog‘liq", dh: "Buyurtmani olishning uchta usuli", send: "Buyurtmani yuborish", direct: "Yoki bizga hoziroq Telegram orqali yozing",
    rh: "Fikrlar", hh: "Buyurtma qanday o‘tadi", s1: "Bizga yozasiz", s1t: "Medallar rasmini forma yoki Telegram orqali yuboring.", s2: "Kelishamiz", s2t: "Lentalar tartibi, mahsulot va yakuniy narxni aniqlaymiz.", s3: "Oldindan to‘lov", s3t: "Kartaga o‘tkazma. Rekvizitlarni faqat @planka_uz shaxsiy chatida yuboramiz.", s4: "Tayyorlaymiz", s4t: "To‘lovdan so‘ng darhol ishni boshlaymiz.", s5: "Topshiramiz", s5t: "Butun O‘zbekiston bo‘ylab yuboramiz. Yoki o‘zingiz olib ketasiz.",
    q1: "Boshqa davlatlar mukofotlari uchun ham tayyorlaysizmi?", a1: "Ha, barcha davlatlar medallari uchun tayyorlaymiz.", q2: "Medal nomini eslolmayman. Nima qilay?", a2: "Uni lentasi bilan rasmga olib, Telegram orqali yuboring. Rasm bo‘yicha tanlaymiz.",
    ch: "Bizga yozing", tel: "Telefon", c1: "Manzil", c1t: "Toshkent, TTZ-1, «Lokomotiv» stadioni yonida", map: "Xaritada ochish", mapt: "Xarita: planka_uz olib ketish joyi", point: "Olib ketish joyini xaritada ko‘rsatish", ph: "Buyurtmani shu yerdan olib ketasiz", pt: "Toshkent, TTZ-1, «Lokomotiv» stadioni yonida. Xaritada joy nomi Planka_uz.", route: "Yo‘l ko‘rsatish", c2: "Ish vaqti", c2t: "Ish kunlari kecha-yu kunduz, dam olish kunlari 22:00 gacha",
    foot: "3D modellar mahsulot ko‘rinishini bildiradi, rasmlarda haqiqiy ishlarimiz.", close: "Yopish", prev: "Oldingi rasm", next: "Keyingi rasm",
  },
};
(function () {
  // Латиница → кириллица. Имена, ники и названия служб не трогаем.
  const KEEP = /(@?[Pp]lanka_uz|Telegram|UzPost|BTS|3D)/, SPECIAL = { konstitutsiya: "конституция", kompyuter: "компьютер" };
  const TWO = { "o‘": "ў", "g‘": "ғ", sh: "ш", ch: "ч", yo: "ё", yu: "ю", ya: "я", ye: "е" };
  const ONE = { a: "а", b: "б", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з", c: "ц", "’": "ъ" };
  const up = (src, out) => (src[0] !== src[0].toLowerCase() ? (src.length > 1 && src === src.toUpperCase() && src[1] !== "‘" ? out.toUpperCase() : out[0].toUpperCase() + out.slice(1)) : out);
  const word = (w) => {
    let o = "", i = 0; const l = w.toLowerCase();
    while (i < w.length) {
      const sp = Object.keys(SPECIAL).find((k) => l.startsWith(k, i)); if (sp) { o += up(w.slice(i, i + sp.length), SPECIAL[sp]); i += sp.length; continue; }
      const two = l.slice(i, i + 2);
      if (TWO[two] && !(two === "yo" && l[i + 2] === "‘")) { o += up(w.slice(i, i + 2), TWO[two]); i += 2; continue; }
      const c = l[i]; o += c === "e" && (i === 0 || "aeiou‘".includes(l[i - 1])) ? up(w[i], "э") : ONE[c] ? up(w[i], ONE[c]) : w[i]; i++;
    } return o;
  };
  const text = (s) => s.split(KEEP).map((p, i) => (i % 2 ? p : p.replace(/[A-Za-z‘’]+/g, word))).join("");
  const deep = (v) => (typeof v === "string" ? text(v) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])));
  window.I18N.uzc = deep(window.I18N.uz);
  window.I18N.toCyr = text;
})();
