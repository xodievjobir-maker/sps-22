WAR WORD BATTLE V8.8.3 — AI DO‘ST

YANGILIK:
- Bosh menyuga alohida "AI DO‘ST" bo‘limi qo‘shildi.
- AI Do‘st OpenAI API orqali umumiy mavzularda suhbatlashadi.
- Har bir Telegram foydalanuvchisining suhbat tarixi Telegram user ID asosida alohida saqlanadi.
- Telegramdan tashqarida ochilganda brauzer profiliga alohida tarix biriktiriladi.
- Suhbat tarixi shu qurilma/brauzerning localStorage xotirasida saqlanadi.
- Mavjud AI Ustoz, jang tizimi va qolgan funksiyalar saqlab qolindi.

O‘RNATISH:
1. ZIPni oching.
2. ZIP ichidagi wwb_work papkasidagi barcha fayllarni hosting loyihangizdagi eski fayllar ustiga yuklang.
3. Render ishlatilsa: Dashboard -> war-word-battle service -> Environment bo‘limiga kiring.
4. OPENAI_API_KEY nomli environment variable yarating va OpenAI Platform'dan olgan secret key qiymatini kiriting.
5. Ixtiyoriy: OPENAI_MODEL = gpt-4o-mini (default ham shu).
6. Save Changes bosing va qayta deploy qiling.
7. Telegram Mini App yoki saytda sahifani yangilang (Ctrl+F5), bosh menyudan AI DO‘ST tugmasini bosing.

MUHIM:
- OpenAI API kalitini index.html ichiga yozmang va hech kimga yubormang. Kalit faqat hosting Environment ichida turishi kerak.
- ChatGPT obunasi API xarajatlarini qoplamaydi; API alohida billing bilan ishlaydi.
- Suhbat tarixi hozircha shu qurilma/brauzerda saqlanadi. Boshqa qurilmada ham bir xil tarixni ko‘rsatish uchun keyinchalik doimiy database ulash kerak.

YANGI VERSIYA:
V8.8.4 xavfsizlik va barqarorlik tuzatishlari uchun README_V8_8_4_FIX.txt fayliga qarang.
