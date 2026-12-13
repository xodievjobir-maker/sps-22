WAR WORD BATTLE V8.8.4 — XAVFSIZLIK VA BARQARORLIK YANGILANISHI

V8.8.3 dagi mavjud o‘yin, AI Do‘st, AI Ustoz va ovozli AI funksiyalari saqlangan.

TUZATISHLAR:
- AI Do‘st, AI Ustoz va TTS endpointlariga IP bo‘yicha so‘rov limiti qo‘shildi.
- Juda katta JSON so‘rovlar uchun hajm chegarasi qo‘shildi.
- Noto‘g‘ri JSON va noto‘g‘ri HTTP metodlari boshqariladi.
- OpenAI so‘rovlari 45 soniyalik timeout bilan cheklangan.
- Provider ichki xatolari foydalanuvchiga oshkor qilinmaydi.
- Xavfsizlik HTTP headerlari barcha javoblarga qo‘shildi.
- WebSocket payload, ulanishlar soni va ping/pong nazorati yaxshilandi.
- O‘yinchi nomidan boshqaruv belgilar va HTML belgilar olib tashlanadi.
- Savollar bazasi tekshiriladi; savol yetarli bo‘lmasa jang boshlanmaydi.
- Bo‘sh va eskirgan lobby xonalari tozalanadi.
- SIGTERM/SIGINT paytida server tartibli yopiladi.
- README va package versiyasi V8.8.4 ga yangilandi.

API LIMITLARI (har bir IP uchun, 60 soniyada):
- AI Do‘st: 20 ta so‘rov
- AI Ustoz: 20 ta so‘rov
- TTS: 8 ta so‘rov

O‘RNATISH:
1. ZIPni oching.
2. Ichidagi wwb_work papkasidagi fayllarni hosting loyihasiga yuklang.
3. Render Environment ichida OPENAI_API_KEY ni sozlang.
4. Ixtiyoriy: OPENAI_MODEL=gpt-4o-mini va OPENAI_TTS_MODEL=gpt-4o-mini-tts.
5. Deploy qiling va /health manzilini tekshiring.

MUHIM CHEKLOVLAR:
- Rate limit hozircha server xotirasida saqlanadi. Bir nechta server instance ishlatilsa, umumiy limit uchun Redis kabi umumiy saqlash kerak.
- Telegram initData imzosi serverda tekshirilmaydi; shu sababli Telegram ID server autentifikatsiyasi sifatida ishlatilmaydi. Chat tarixi brauzer localStorage xotirasida saqlanadi.
- Bu yangilanish API xarajatini kamaytiruvchi cheklovlar qo‘shadi, lekin foydalanuvchi akkaunti, to‘lov tizimi yoki to‘liq DDoS himoyasining o‘rnini bosmaydi.
- OPENAI_API_KEY ni hech qachon index.html ichiga yozmang.
- Ishlab chiqarish muhitida hosting/WAF darajasida ham rate limit va monitoring yoqing.

TEKSHIRUV:
- server.js: Node.js sintaksis tekshiruvi.
- index.html: barcha inline JavaScript bloklari sintaksis tekshiruvi.
- words.json: 132 ta yozuv, en/uz/ru maydonlari tekshirildi.
