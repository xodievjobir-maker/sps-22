WAR WORD BATTLE V7 — AI BOT QAYTA YOQILDI, ETAPGA MOS BOT, PREMIUM DIZAYN

V7 yangilanishlari (V6.2.2 kodi ustiga, noldan yozilmagan):
1. AI BOT BATTLE QAYTA ISHLAYDI.
   Sabab: skript boshida save() chaqirilib, undan keyin e'lon qilingan STAGE_RANKS ga murojaat qilinardi
   ("Cannot access 'STAGE_RANKS' before initialization"). Natijada skript to'xtab, bot jangi, mavzular va
   server holati ishlamagan. Ishga tushirish kodi bootApp() ga o'tkazildi va skript oxirida chaqiriladi.
   Shuningdek: noto'g'ri javobdan keyin raund ikki marta hisoblanishi tuzatildi, bot taymerlari raundlararo
   aralashmaydi, bot o'lganda jang to'g'ri tugaydi.
2. BOT KUCHI FOYDALANUVCHI ETAPIGA MOS:
   Etap 1 Shogird Bot   — aniqlik ~46%, javob 3.4–4.9 s, 100 HP, zarba 10, qobiliyat yo'q
   Etap 2 Jangchi Bot   — aniqlik ~59%, javob 2.8–4.1 s, 115 HP, zarba 12, kombo
   Etap 3 Sarkarda Bot  — aniqlik ~71%, javob 2.1–3.4 s, 130 HP, zarba 14, kombo + jon tiklash
   Etap 4 Afsonaviy Bot — aniqlik ~84%, javob 1.5–2.6 s, 145 HP, zarba 16, kombo + jon tiklash + sila zarbasi
   Etap ichidagi progress (I/II/III), XP va ketma-ket g'alaba/mag'lubiyat seriyasi botni biroz kuchaytiradi
   yoki yumshatadi. Yuqori etapda savollar joriy etap so'zlaridan ko'proq tanlanadi. G'alaba mukofoti ham etapga qarab oshadi.
3. AI USTOZ va AI ADMIN — o'zgarishsiz saqlangan. Online Multiplayer (server.js) — umuman o'zgarmagan.
4. PREMIUM DIZAYN: yangi palitra (obsidian, ember-oltin, mint, iris), katta "so'z plitasi", to'g'ri/noto'g'ri
   javob ranglari, bot tanlash ekrani (ko'rsatkichlar va etap zinapoyasi), natija kartasi, mobil moslashuv.
   Faqat ko'rinish o'zgargan.
5. Telegram Mini App: Telegram.WebApp ready/expand/rang sozlamalari xavfsiz qo'shildi (SDK yuklanmasa ham o'yin ishlaydi);
   bot jangida ism Telegram ismidan avtomatik olinadi.

Eslatma: pastdagi V6 ma'lumotlari (ishga tushirish, Render, OPENAI_API_KEY) o'z kuchida.

------------------------------------------------------------------------------------------

WAR WORD BATTLE V6.2 — AI USTOZ, NATURAL VOICE & EXPANDED ANSWERS

V6.2 yangilanishlari:
- AI Ustoz faqat ingliz tili emas, foydalanuvchi so‘ragan boshqa odatiy mavzularga ham javob berishga yo‘naltirildi.
- Inglizcha so‘zlar uchun tarjima, talaffuz, so‘z turkumi, ma’nolar, misollar, sinonim/antonim va grammatik shakllarni so‘rash mumkin.
- Bir suhbatdagi oxirgi savol-javoblar konteksti saqlanadi.
- Ovoz uchun tabiiy AI audio endpoint qo‘shildi: gpt-4o-mini-tts. Ovoz tanlash: Coral, Marin, Cedar, Nova, Shimmer, Sage va boshqalar.
- AI audio ishlamasa, brauzerning SpeechSynthesis ovoziga qaytadi.
- Mikrofon orqali savol kiritish avvalgidek Chrome/Edge SpeechRecognition bilan ishlaydi.
- Mavjud Battle, Shop, Inventory, Rank/Etap va sahifa dizayniga tegilmagan.

ISHGA TUSHIRISH:
1. Node.js 18 yoki undan yangi versiya kerak.
2. npm install
3. Hosting (masalan Render) Environment Variables ichida:
   OPENAI_API_KEY = sizning maxfiy API kalitingiz
   OPENAI_MODEL = gpt-4o-mini (ixtiyoriy; standart shu)
   OPENAI_TTS_MODEL = gpt-4o-mini-tts (ixtiyoriy; standart shu)
4. npm start

MUHIM CHEKLOVLAR VA IZOH:
- Hech bir lug‘at fayli dunyodagi barcha so‘zlarni, yangi atamalarni, ism-shariflarni va barcha tillardagi barcha iboralarni to‘liq qamrab ololmaydi. Shuning uchun bu versiya cheksiz statik so‘zlar ro‘yxatini da’vo qilmaydi: foydalanuvchi so‘zni yoki savolni yozadi, sozlangan AI modelidan dinamik javob oladi. Model ham mutlaq xatosiz yoki hamma narsani biladigan emas; noaniq va yangilanadigan ma’lumotni tekshirish zarur.
- Haqiqiy AI matn va tabiiy AI ovozi uchun OPENAI_API_KEY, internet va hostingdan tashqi API ga chiqish imkoniyati zarur. API ishlatilishi hisob-kitobga ega bo‘lishi mumkin. Kalitni index.html ichiga yozmang.
- Mikrofon uchun HTTPS va foydalanuvchining mikrofon ruxsati kerak. SpeechRecognition brauzerga bog‘liq.
- Tabiiy AI ovozi internet orqali yaratiladi; ovoz tanlovi qurilma ovozlaridan mustaqil. Ovozlar ro‘yxatidagi talaffuz va ohang tanlangan ovozga qarab farq qiladi.
- Admin bo‘limida avvaldan mavjud interfeys bor; haqiqiy admin huquqlarini productionda server-side autentifikatsiya bilan himoyalash alohida vazifa.


RENDER DEPLOY FIX (V6.2.1):
- Ushbu loyiha Node.js ilovasi; Python, Poetry yoki gunicorn ishlatilmaydi.
- render.yaml Render Blueprint uchun Node runtime, npm install, npm start va /health tekshiruvini belgilaydi.
- Agar mavjud Render servisi hanuz Python deb ko‘rsatsa, eski Python servis sozlamasi/servisidan deploy qilmayotganingizni tekshiring. Yangi Node Web Service yarating yoki servis runtime/build/start sozlamalarini Node.js / npm install / npm start qilib o‘zgartiring.
- GitHub repozitoriyasining ROOT qismiga ZIP ichidagi fayllarni (papkaning ichidagi yana bir papkaga emas) yuklang va commit qiling.
- Render Environment Variables: OPENAI_API_KEY (maxfiy), OPENAI_MODEL=gpt-4o-mini (ixtiyoriy), OPENAI_TTS_MODEL=gpt-4o-mini-tts (ixtiyoriy).
