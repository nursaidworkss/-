/* Приём заказа с сайта и отправка в Telegram через бота.
   Секреты лежат только в настройках Vercel: TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.
   Пока их нет, сайт сам переключается на обычный чат @planka_uz. */
const { createHash } = require("node:crypto");
const KINDS = { planka: "Планка", kolodka: "Колодка", kvadrokolodka: "Квадроколодка" };
const SHIPS = { self: "Заберёт сам", uzpost: "UzPost", bts: "BTS" };
const done = new Map(); // уже принятые заявки: повторное нажатие не создаёт второй заказ
const hits = new Map(); // простая защита от потока заявок, живёт в памяти одного экземпляра

module.exports = async (req, res) => {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ ready: Boolean(token && chat) });
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  if (!token || !chat) return res.status(503).json({ ok: false });
  const origin = req.headers.origin; let host = "";
  try { host = new URL(origin).host; } catch {}
  if (host !== req.headers.host) return res.status(403).json({ ok: false });

  const ip = String(req.headers["x-real-ip"] || "?"), now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 600000);
  if (list.length >= 5) return res.status(429).json({ ok: false });
  const b = req.body && typeof req.body === "object" ? req.body : {};
  if (b.site) return res.status(200).json({ ok: true }); // поле-ловушка, человек его не видит
  const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const who = str(b.who, 80), note = str(b.note, 700), city = str(b.city, 80), n = Number(b.count);
  const photos = Array.isArray(b.photos) ? b.photos : [];
  if (!Object.hasOwn(KINDS, b.kind) || !Object.hasOwn(SHIPS, b.ship) || !Number.isInteger(n) || n < 1 || n > 99 || who.length < 3 || photos.length > 6 || (!photos.length && !note)) return res.status(400).json({ ok: false });
  // номер выводится из ключа заявки: повтор той же заявки получит тот же номер
  const key = /^[\w-]{8,60}$/.test(b.id || "") ? b.id : `${now}${Math.random()}`, day = new Date(now + 5 * 3600000).toISOString().slice(2, 10).split("-").reverse().slice(0, 2).join("");
  if (done.has(key)) return res.status(200).json(done.get(key));
  const no = `${day}-${createHash("sha256").update(key).digest("hex").slice(0, 4).toUpperCase()}`;
  const tried = Number.isInteger(b.tried) && b.tried > 0 && b.tried <= 24 && typeof b.preview === "string" && b.preview ? b.tried : 0;
  const files = [...(tried ? [b.preview] : []), ...photos].map((p) => (typeof p === "string" ? Buffer.from(p, "base64") : Buffer.alloc(0)));
  if (files.some((f) => f.length < 100 || f[0] !== 0xff || f[1] !== 0xd8)) return res.status(400).json({ ok: false }); // только JPEG
  list.push(now); hits.set(ip, list); if (hits.size > 5000) hits.clear();

  const text = [`Новый заказ ${no}`, `Изделие: ${KINDS[b.kind]}`, `Медалей: ${n}`, `Получение: ${SHIPS[b.ship]}`, city && `Город: ${city}`, `Связь: ${who}`, note && `Комментарий: ${note}`, `Язык: ${{ ru: "русский", uz: "узбекский", uzc: "узбекский, кириллица" }[b.lang] || "русский"}`, `Фото: ${photos.length}`, tried && `Примерка на первом снимке, лент: ${tried}`].filter(Boolean).join("\n");
  const call = async (method, body, json) => {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", body, headers: json ? { "Content-Type": "application/json" } : undefined, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`${method} ${r.status}`); // адрес с токеном в журнал не пишем
  };
  // кнопка «Написать клиенту» прямо под заказом
  const digits = who.replace(/\D/g, ""), nick = /^(?:@|(?:https?:\/\/)?t\.me\/)?([a-z]\w{4,31})$/i.exec(who);
  const link = nick ? `https://t.me/${nick[1]}` : digits.length === 9 ? `https://t.me/+998${digits}` : digits.length >= 11 && digits.length <= 15 ? `https://t.me/+${digits}` : "";
  const msg = { chat_id: chat, text }, rich = link ? { ...msg, reply_markup: { inline_keyboard: [[{ text: "Написать клиенту", url: link }]] } } : msg;
  try { await call("sendMessage", JSON.stringify(rich), true).catch((e) => { if (e.name !== "Error") throw e; return call("sendMessage", JSON.stringify(msg), true); }); }
  catch (e) { console.error("order:", e.name, /^send/.test(e.message) ? e.message : ""); return res.status(502).json({ ok: false }); }
  let sent = true;
  if (files.length) {
    const f = new FormData(); f.append("chat_id", chat);
    files.forEach((x, i) => f.append(files.length > 1 ? `p${i}` : "photo", new Blob([x], { type: "image/jpeg" }), `medal${i + 1}.jpg`));
    if (files.length > 1) f.append("media", JSON.stringify(files.map((_, i) => ({ type: "photo", media: `attach://p${i}` }))));
    try { await call(files.length > 1 ? "sendMediaGroup" : "sendPhoto", f); } catch (e) { sent = false; console.error("photos:", e.name); }
  }
  const out = { ok: true, no, photos: sent }; done.set(key, out); if (done.size > 500) done.delete(done.keys().next().value);
  return res.status(200).json(out);
};
