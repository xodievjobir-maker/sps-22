const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const words = require('./words.json');

// In-memory protection. For multi-instance deployments, move limits/sessions to Redis.
const requestBuckets = new Map();
const API_LIMITS = { '/api/friend': { max: 20, window: 60_000 }, '/api/tutor': { max: 20, window: 60_000 }, '/api/ai-opponent': { max: 40, window: 60_000 }, '/api/tts': { max: 8, window: 60_000 } };
const MAX_BODY = 24 * 1024;
function clientKey(req) {
  // Render/reverse proxies append the actual client address at the end of X-Forwarded-For.
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean);
  return forwarded.length ? forwarded[forwarded.length - 1] : (req.socket.remoteAddress || 'unknown');
}
function json(res, status, data, extra = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(data));
}
function rateAllowed(req, route) {
  const rule = API_LIMITS[route]; if (!rule) return true;
  const key = `${clientKey(req)}:${route}`; const now = Date.now();
  let bucket = requestBuckets.get(key);
  if (!bucket || now - bucket.start >= rule.window) bucket = { start: now, count: 0 };
  bucket.count++; requestBuckets.set(key, bucket);
  if (requestBuckets.size > 5000) { for (const [k, v] of requestBuckets) if (now - v.start > 120_000) requestBuckets.delete(k); }
  return bucket.count <= rule.max;
}
function readJson(req, maxBytes = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let body = ''; let size = 0;
    req.on('data', chunk => { size += chunk.length; if (size > maxBytes) { reject(Object.assign(new Error('So‘rov hajmi juda katta.'), { status: 413 })); req.destroy(); return; } body += chunk; });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch { reject(Object.assign(new Error('JSON formati noto‘g‘ri.'), { status: 400 })); } });
    req.on('error', reject);
  });
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  const url = req.url.split('?')[0];
  if (API_LIMITS[url] && req.method === 'POST' && !rateAllowed(req, url)) return json(res, 429, { ok: false, error: 'Juda ko‘p so‘rov yuborildi. Biroz kutib qayta urinib ko‘ring.' }, { 'Retry-After': '60' });
  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, service: 'War Word Battle V6 AI Tutor', rooms: rooms.size, uptime: Math.floor(process.uptime()) }));
  }
  if (url === '/api/rooms') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    const openRooms = [];
    rooms.forEach(r => {
      if (!r.started && r.players.length < 8) {
        openRooms.push({ code: r.code, players: r.players.length, dir: r.dir, seconds: r.seconds, host: r.players[0]?.name || 'Host' });
      }
    });
    return res.end(JSON.stringify({ ok: true, rooms: openRooms }));
  }

  if (API_LIMITS[url] && req.method !== 'POST') return json(res, 405, { ok: false, error: 'Bu manzil faqat POST so‘rovini qabul qiladi.' }, { Allow: 'POST' });

  if (url === '/api/tts' && req.method === 'POST') {
    (async () => {
      try {
        const payload = await readJson(req, 18 * 1024);
        const input = String(payload.text || '').trim().slice(0, 3500);
        const voice = String(payload.voice || 'coral');
        const allowedVoices = new Set(['alloy','ash','ballad','coral','echo','fable','onyx','nova','sage','shimmer','verse','marin','cedar']);
        if (!input) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'Ovozga aylantirish uchun matn kiriting.' }));
        }
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, code: 'AI_NOT_CONFIGURED', error: 'Tabiiy AI ovozi uchun OPENAI_API_KEY sozlanishi kerak.' }));
        }
        const audioResponse = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts',
            voice: allowedVoices.has(voice) ? voice : 'coral',
            input,
            instructions: 'Speak naturally, warmly and clearly, like a patient professional language teacher. Use a pleasant, expressive, calm pace. Pronounce English words accurately. If the text is Uzbek or Russian, speak that language clearly. Do not sound robotic.',
            response_format: 'mp3'
          }),
          signal: AbortSignal.timeout(45_000)
        });
        if (!audioResponse.ok) {
          const detail = await audioResponse.text();
          res.writeHead(audioResponse.status === 429 ? 429 : 502, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'Ovoz yaratishda xatolik. Birozdan so‘ng qayta urinib ko‘ring.' }));
        }
        const audio = Buffer.from(await audioResponse.arrayBuffer());
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': audio.length, 'Cache-Control': 'no-store' });
        res.end(audio);
      } catch (err) {
        if (res.destroyed || res.writableEnded) return;
        json(res, err.status || (err.name === 'TimeoutError' ? 504 : 502), { ok: false, error: err.status ? err.message : 'Ovoz xizmatida vaqtinchalik xatolik.' });
      }
    })();
    return;
  }

  if (url === '/api/friend' && req.method === 'POST') {
    (async () => {
      try {
        const payload = await readJson(req, 24 * 1024);
        const question = String(payload.question || '').trim().slice(0, 4000);
        const history = Array.isArray(payload.history) ? payload.history.filter(m => m && typeof m === 'object').slice(-16).map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content || '').slice(0, 1200)
        })).filter(m => m.content) : [];
        if (!question) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'Xabar matnini kiriting.' }));
        }
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, code: 'AI_NOT_CONFIGURED', error: 'AI Do‘st ishlashi uchun hostingda OPENAI_API_KEY sozlanishi kerak.' }));
        }
        const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model, temperature: 0.7, max_tokens: 1800,
            messages: [
              { role: 'system', content: 'Siz War Word Battle ichidagi AI Do‘stsiz. Foydalanuvchi bilan samimiy, tabiiy va hurmat bilan suhbatlashing. Faqat ingliz tili bilan cheklanmay, turli kundalik mavzulardagi savollarga ham yordam bering. Foydalanuvchi qaysi tilda yozsa, shu tilda ravon javob bering; o‘zbekcha yozsa sodda va tabiiy o‘zbek tilida gapiring. Suhbat kontekstini eslab, avvalgi xabarlarga bog‘liq javob bering. Zarur bo‘lsa savol bering, maslahat bering, tarjima qiling, tushuntiring yoki kod yozishda yordam bering. Bilmagan yoki tekshirilmagan narsani to‘qimang; noaniqlikni ochiq ayting. Javoblarni foydalanuvchi so‘roviga mos uzunlikda yozing.' },
              ...history, { role: 'user', content: question }
            ]
          }),
          signal: AbortSignal.timeout(45_000)
        });
        const data = await aiResponse.json();
        if (!aiResponse.ok) {
          res.writeHead(aiResponse.status === 429 ? 429 : 502, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'AI Do‘stdan javob olishda xatolik. Birozdan so‘ng qayta urinib ko‘ring.' }));
        }
        const answer = data.choices?.[0]?.message?.content?.trim();
        if (!answer) throw new Error('AI javobi bo‘sh qaytdi.');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, answer, model }));
      } catch (err) {
        if (res.destroyed || res.writableEnded) return;
        json(res, err.status || (err.name === 'TimeoutError' ? 504 : 502), { ok: false, error: err.status ? err.message : 'AI Do‘st xizmatida vaqtinchalik xatolik.' });
      }
    })();
    return;
  }


  if (url === '/api/ai-opponent' && req.method === 'POST') {
    (async () => {
      try {
        const payload = await readJson(req, 8 * 1024);
        const prompt = String(payload.prompt || '').trim().slice(0, 500);
        const options = Array.isArray(payload.options) ? payload.options.slice(0, 6).map(x => String(x).slice(0, 160)) : [];
        const difficulty = String(payload.difficulty || 'normal').slice(0, 40);
        if (!prompt || options.length < 2) return json(res, 400, { ok:false, error:'Savol yoki javob variantlari noto‘g‘ri.' });
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) return json(res, 503, { ok:false, code:'AI_NOT_CONFIGURED', error:'Haqiqiy AI raqib uchun OPENAI_API_KEY sozlanishi kerak.' });
        const model = process.env.OPENAI_BATTLE_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini';
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method:'POST',
          headers:{ Authorization:`Bearer ${apiKey}`, 'Content-Type':'application/json' },
          body:JSON.stringify({
            model, temperature:0.15, max_tokens:120,
            response_format:{type:'json_object'},
            messages:[
              {role:'system',content:'You are the reasoning opponent in a multilingual vocabulary game. Determine the correct translation from the prompt and choices. Think carefully about meaning, language direction, grammar and ambiguity. Return ONLY JSON: {"choice":"exact option text","confidence":0.0-1.0,"reason":"short explanation"}. If uncertain, still choose the most likely answer.'},
              {role:'user',content:JSON.stringify({question:prompt,options,difficulty})}
            ]
          }),
          signal:AbortSignal.timeout(25000)
        });
        const data = await response.json();
        if (!response.ok) return json(res, response.status === 429 ? 429 : 502, {ok:false,error:'AI raqib vaqtincha javob bera olmadi.'});
        let parsed;
        try { parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}'); } catch { parsed = {}; }
        const choice = options.includes(parsed.choice) ? parsed.choice : options[0];
        return json(res, 200, {ok:true,choice,confidence:Number(parsed.confidence)||0,reason:String(parsed.reason||'').slice(0,180),model});
      } catch (err) {
        if (res.destroyed || res.writableEnded) return;
        json(res, err.status || (err.name === 'TimeoutError' ? 504 : 502), {ok:false,error:'AI raqib xizmatida vaqtinchalik xatolik.'});
      }
    })();
    return;
  }

  if (url === '/api/tutor' && req.method === 'POST') {
    (async () => {
      try {
        const payload = await readJson(req, 20 * 1024);
        const question = String(payload.question || '').trim().slice(0, 4000);
        const history = Array.isArray(payload.history) ? payload.history.filter(m => m && typeof m === 'object').slice(-8).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 900) })).filter(m => m.content) : [];
        if (!question) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'Savol matnini kiriting.' }));
        }
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({
            ok: false,
            code: 'AI_NOT_CONFIGURED',
            error: 'Haqiqiy AI ishlashi uchun serverda OPENAI_API_KEY sozlanishi kerak. Hozircha mahalliy yordamchi javob bera oladi.'
          }));
        }
        const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model,
            temperature: 0.4,
            max_tokens: 2200,
            messages: [
              {
                role: 'system',
                content: 'Siz War Word Battle ilovasining bilimdon, sabrli va juda tushunarli AI ustozisiz. Foydalanuvchiga faqat ingliz tili emas, balki u so‘ragan barcha odatiy mavzularda ham foydali, xavfsiz va aniq javob bering. Savol qaysi tilda yozilgan bo‘lsa, shu tilda javob bering; o‘zbekcha savolga ravon, sodda o‘zbek tilida javob bering. Inglizcha so‘z so‘ralsa, tarjima, talaffuz (IPA yoki oson o‘qilishi), so‘z turkumi, asosiy ma’nolari, misol gaplar, sinonim/antonim va kerak bo‘lsa grammatik shakllarini tushuntiring. So‘zning bir nechta ma’nosi bo‘lsa, eng ko‘p ishlatiladiganlarini ajrating. Foydalanuvchi kengroq tushuntirish so‘rasa, batafsil tushuntiring; qisqa so‘rasa, qisqa javob bering. Ingliz tili darslarida qoida, misollar va tarjima, keng tarqalgan xato hamda kichik mashq qo‘shing. Suhbat kontekstini hisobga oling va oldingi savollarga bog‘liq javob bering. Ma’lumotni to‘qimang; noaniqlik yoki yangilanadigan ma’lumot bo‘lsa, buni ochiq ayting. Javoblar Markdown formatida, sarlavha va ro‘yxatlar bilan o‘qishga qulay bo‘lsin. Xavfsizlik qoidalariga rioya qiling.'
              },
              ...history,
              { role: 'user', content: question }
            ]
          }),
          signal: AbortSignal.timeout(45_000)
        });
        const data = await aiResponse.json();
        if (!aiResponse.ok) {
          res.writeHead(aiResponse.status === 429 ? 429 : 502, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'AI xizmatidan javob olishda xatolik. Birozdan so‘ng qayta urinib ko‘ring.' }));
        }
        const answer = data.choices?.[0]?.message?.content?.trim();
        if (!answer) throw new Error('AI javobi bo‘sh qaytdi.');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, answer, model }));
      } catch (err) {
        if (res.destroyed || res.writableEnded) return;
        json(res, err.status || (err.name === 'TimeoutError' ? 504 : 502), { ok: false, error: err.status ? err.message : 'AI Ustoz xizmatida vaqtinchalik xatolik.' });
      }
    })();
    return;
  }

  if (!['/', '/index.html'].includes(url)) {
    res.writeHead(404);
    return res.end('Not Found');
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
});

const wss = new WebSocketServer({ server, maxPayload: 4096, perMessageDeflate: false, clientTracking: true });
const MAX_CONNECTIONS = 500;
wss.on('connection', ws => { if (wss.clients.size > MAX_CONNECTIONS) ws.close(1013, 'Server band'); });
const heartbeat = setInterval(() => { for (const ws of wss.clients) { if (ws.isAlive === false) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); } }, 30_000);
wss.on('close', () => clearInterval(heartbeat));
const rooms = new Map();
const DIRECTIONS = ['en:uz', 'uz:en', 'ru:uz', 'uz:ru', 'en:ru', 'ru:en'];

function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function send(p, m) {
  if (p && p.ws && p.ws.readyState === 1) {
    p.ws.send(JSON.stringify(m));
  }
}

function broadcast(r, m) {
  r.players.forEach(p => send(p, m));
}

function battleState(r, hitPlayers = new Set(), logText = '') {
  r.players.forEach(me => {
    send(me, {
      type: 'battle_state',
      log: logText,
      players: r.players.map(p => ({
        name: p.name,
        hp: p.hp,
        maxHp: p.maxHp || 100,
        score: p.score,
        combo: p.combo || 0,
        you: p === me,
        hit: hitPlayers.has(p)
      }))
    });
  });
}

function lobby(r) {
  r.players.forEach((p, i) => {
    send(p, {
      type: 'lobby',
      code: r.code,
      dir: r.dir,
      seconds: r.seconds,
      names: r.players.map(x => ({ name: x.name })),
      host: i === 0
    });
  });
}

function finish(r) {
  if (r.finished) return;
  r.finished = true;
  clearTimeout(r.timer);
  const ranking = [...r.players]
    .map(p => ({ name: p.name, score: p.score, hp: p.hp }))
    .sort((a, b) => b.hp - a.hp || b.score - a.score);
  const champion = ranking[0]?.name;
  r.players.forEach(p => {
    send(p, { type: 'end', ranking, winner: p.name === champion });
    p.room = null;
  });
  rooms.delete(r.code);
}

function round(r) {
  if (r.finished) return;
  if (++r.step >= r.questions.length) return finish(r);
  r.players.forEach(p => { p.answered = p.hp <= 0; });
  const q = r.questions[r.step];
  r.deadline = Date.now() + r.seconds * 1000;
  battleState(r);
  broadcast(r, {
    type: 'question',
    step: r.step,
    total: r.questions.length,
    q: q.q,
    opts: q.opts,
    seconds: r.seconds
  });
  r.timer = setTimeout(() => advance(r), r.seconds * 1000);
}

function advance(r) {
  if (r.finished) return;
  clearTimeout(r.timer);
  const q = r.questions[r.step];
  broadcast(r, { type: 'feedback', correct: q.correct });
  const alive = r.players.filter(p => p.hp > 0);
  if (alive.length <= 1) return finish(r);
  r.timer = setTimeout(() => round(r), 1400);
}

function start(r) {
  r.started = true;
  r.step = -1;
  r.finished = false;
  const [a, b] = r.dir.split(':');
  const pool = words.filter(w => w && w.kind === 'word' && w.level <= 4 && typeof w[a] === 'string' && w[a].trim() && typeof w[b] === 'string' && w[b].trim());
  if (pool.length < 4) { r.started = false; broadcast(r, { type: 'error', text: 'Bu yo‘nalishda savollar yetarli emas.' }); return; }
  r.questions = shuffle(pool).slice(0, 20).map(w => ({
    q: w[a],
    correct: w[b],
    opts: shuffle([
      w[b],
      ...shuffle([...new Set(pool.filter(x => x[a] !== w[a] && x[b] !== w[b]).map(x => x[b]))]).slice(0, 3)
    ])
  }));
  r.players.forEach(p => {
    p.hp = 100;
    p.maxHp = 100;
    p.score = 0;
    p.combo = 0;
    p.answered = false;
    p.usedTotem = false;
    p.usedLife = false;
    p.usedStrength = false;
  });
  round(r);
}

function leave(p) {
  const r = p.room;
  if (!r) return;
  p.room = null;
  r.players = r.players.filter(x => x !== p);
  if (!r.players.length) {
    clearTimeout(r.timer);
    rooms.delete(r.code);
  } else if (!r.started) {
    lobby(r);
  } else if (r.players.filter(x => x.hp > 0).length <= 1) {
    finish(r);
  } else {
    battleState(r, new Set(), `${p.name} jangdan chiqdi.`);
  }
}

wss.on('connection', ws => {
  ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; });
  const p = { ws, room: null, score: 0, hp: 100, combo: 0 };
  const rate = { last: 0, count: 0 };

  ws.on('error', () => {});
  ws.on('close', () => leave(p));
  ws.on('message', raw => {
    const now = Date.now();
    if (now - rate.last > 1000) { rate.last = now; rate.count = 0; }
    if (++rate.count > 30) return ws.close(1008);

    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (m.type === 'ping') return send(p, { type: 'pong' });

    if (m.type === 'join' && !p.room) {
      const code = String(m.code || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{3,20}$/.test(code)) {
        return send(p, { type: 'error', text: 'Xona kodi 3–20 ta harf yoki raqam bo‘lsin!' });
      }
      let r = rooms.get(code);
      if (!r) {
        if (rooms.size >= 150) return send(p, { type: 'error', text: 'Barcha xonalar band' });
        r = {
          code,
          createdAt: Date.now(),
          players: [],
          seconds: [15, 20, 30].includes(Number(m.seconds)) ? Number(m.seconds) : 20,
          dir: DIRECTIONS.includes(m.dir) ? m.dir : 'en:uz',
          started: false,
          step: -1
        };
        rooms.set(code, r);
      }
      if (r.started || r.players.length >= 8) {
        return send(p, { type: 'error', text: 'Bu xona allaqachon boshlangan yoki to‘lgan' });
      }
      p.name = String(m.name || 'Jangchi').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 22) || 'Jangchi';
      if (r.players.some(x => x.name.toLowerCase() === p.name.toLowerCase())) {
        p.name += '-' + (r.players.length + 1);
      }
      p.score = 0;
      p.hp = 100;
      p.combo = 0;
      p.room = r;
      r.players.push(p);
      lobby(r);
    }

    const r = p.room;
    if (!r) return;

    if (m.type === 'leave') return leave(p);
    if (m.type === 'start' && !r.started && r.players[0] === p && r.players.length >= 2) {
      return start(r);
    }

    if (m.type === 'use_totem' && r.started && p.hp > 0 && !p.usedTotem) {
      p.usedTotem = true;
      p.maxHp = Math.max(p.maxHp || 100, 105);
      p.hp = Math.min(p.maxHp, p.hp + 5);
      battleState(r, new Set(), `🔮 ${p.name} Totem ishlatdi (+5 HP)!`);
      send(p, { type: 'totem_used', hp: p.hp, maxHp: p.maxHp });
    }

    if (m.type === 'use_life' && r.started && p.hp > 0 && !p.usedLife && p.hp < 150) {
      p.usedLife = true;
      p.maxHp = 150;
      p.hp = 150;
      battleState(r, new Set(), `❤️ ${p.name} Jon damlamasi ichdi (150 HP)!`);
      send(p, { type: 'life_used', hp: p.hp, maxHp: p.maxHp });
    }

    if (m.type === 'use_strength' && r.started && !r.finished && p.hp > 0 && !p.usedStrength) {
      p.usedStrength = true;
      const hit = new Set();
      r.players.forEach(enemy => {
        if (enemy !== p && enemy.hp > 0) {
          const dmg = 20;
          enemy.hp = Math.max(0, enemy.hp - dmg);
          hit.add(enemy);
        }
      });
      battleState(r, hit, `💪 ${p.name} SILA zarbasi berdi!`);
      send(p, { type: 'strength_used' });
      if (r.players.filter(x => x.hp > 0).length <= 1) return finish(r);
    }

    if (m.type === 'answer' && r.started && !r.finished && !p.answered && p.hp > 0 && m.step === r.step && Date.now() < r.deadline) {
      const q = r.questions[r.step];
      if (!q.opts.includes(m.choice)) return;
      p.answered = true;
      if (m.choice === q.correct) {
        p.combo = (p.combo || 0) + 1;
        const comboBonus = p.combo >= 3 ? 5 : 0;
        p.score += 10 + comboBonus;
        const hit = new Set();
        r.players.forEach(enemy => {
          if (enemy !== p && enemy.hp > 0) {
            const baseDmg = 10 + comboBonus;
            const actualDmg = baseDmg;
            enemy.hp = Math.max(0, enemy.hp - actualDmg);
            hit.add(enemy);
          }
        });
        send(p, { type: 'accepted', score: p.score, combo: p.combo, damage: 10 + comboBonus });
        battleState(r, hit, p.combo >= 3 ? `🔥 ${p.name} ${p.combo}x KOMBO zarba berdi!` : '');
      } else {
        p.combo = 0;
        send(p, { type: 'accepted', score: p.score, combo: 0, damage: 0 });
      }
      if (r.players.every(x => x.answered || x.hp <= 0)) advance(r);
    }
  });
});

// Remove abandoned lobby rooms so room creation cannot grow forever.
const roomJanitor = setInterval(() => {
  for (const [code, room] of rooms) {
    if (!room.started && room.players.length === 0) rooms.delete(code);
    else if (!room.started && room.createdAt && Date.now() - room.createdAt > 30 * 60_000) { room.players.forEach(p => { send(p, { type: 'error', text: 'Xona muddati tugadi.' }); p.room = null; }); rooms.delete(code); }
  }
}, 60_000);
roomJanitor.unref();

function shutdown() { clearInterval(heartbeat); clearInterval(roomJanitor); for (const ws of wss.clients) ws.close(1001, 'Server qayta ishga tushmoqda'); server.close(() => process.exit(0)); setTimeout(() => process.exit(1), 10_000).unref(); }
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);

server.listen(process.env.PORT || 3000, () => {
  console.log(`War Word Battle V6 AI Tutor server running on ${process.env.PORT || 3000}`);
});
