/* =========================================================
   planka_uz: всё, что меняется чаще всего, лежит здесь.
   Поменяли, сохранили, обновили страницу.
   ========================================================= */
window.PLANKA = {
  site: "",                      // адрес сайта после публикации
  telegram: "planka_uz",         // ник для заказов, без @
  group: "plankimedal",          // группа с работами
  instagram: "",                 // впишите ник без @, и кнопка появится
  phone: "+998970392003",
  phoneText: "+998 97 039 20 03",
  // точка самовывоза: карточка «Planka_uz. Ko'krak nishonlari plankalari» в Google Картах
  map: "https://www.google.com/maps/search/?api=1&query=Planka_uz.%20Ko%27krak%20nishonlari%20plankalari%20997V%2B2M5%20Tashkent",
  point: "41.3625147,69.3942311",

  // цена в сумах за одну штуку (одна штука = одна медаль)
  prices: { planka: 30000, kolodka: 70000, kvadrokolodka: 70000 },
  uzpost: 16000,                 // доставка UzPost, сум

  // Основатель. Блок появится на сайте сам, когда заполнена цитата. Имя можно вписать позже.
  // Фото положите в assets/ и впишите путь, например "assets/founder.webp"
  founder: {
    photo: "assets/founder.webp",
    name:  { ru: "Ражабов Толиб Эштухта угли", uz: "Rajabov Tolib Eshtuxta o‘g‘li" },
    role:  { ru: "Основатель planka_uz", uz: "planka_uz asoschisi" },
    quote: { ru: "За каждой лентой стоит чья-то служба. Поэтому мелочей в нашей работе нет.", uz: "Har bir lenta ortida kimningdir xizmati turadi. Shuning uchun ishimizda mayda narsaning o‘zi yo‘q." },
  },

  // Настоящие отзывы. Пока список пустой, блока на сайте нет.
  // Пример: { name: "Имя", ru: "Текст", uz: "Matn" }
  reviews: [],
};
