/**
 * 비주얼랩24 리뷰세이프 — AI 프록시 (Cloudflare Worker, 무료 티어)
 * ---------------------------------------------------------------
 * 용도: GitHub Pages(정적)에서 API 키를 숨기고 Gemini / OpenAI를 호출한다.
 *       정적 페이지에는 프록시 URL만 넣고, 실제 키는 이 Worker의 환경변수에만 둔다.
 *
 * ⚠️ 이 파일에는 실제 API 키를 절대 넣지 않는다. (공개 저장소)
 *    키는 Cloudflare 대시보드 → Worker → Settings → Variables 에서 Secret으로 넣는다.
 *
 * 배포 방법은 같은 폴더의 PROXY-SETUP.md 참고.
 *
 * 요청 (브라우저 → Worker)
 *   POST /
 *   Content-Type: application/json
 *   { "provider": "gemini" | "openai", "model": "gemini-2.5-flash", "prompt": "..." }
 *
 * 응답 (Worker → 브라우저)
 *   성공: { "ok": true, "text": "<AI가 만든 JSON 문자열>", "provider": "...", "model": "..." }
 *   실패: { "ok": false, "error": "...", "status": <원본 상태코드> }
 */

const ALLOWED_ORIGINS = [
  'https://younggyun2609.github.io'
];

// 모델 이름은 화이트리스트로만 허용 (임의 엔드포인트 호출 방지)
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'];
const OPENAI_MODELS = ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'];

// IP당 간단 요청 제한 (메모리 기반, Worker 인스턴스마다 초기화됨 — 남용 억제용 최소 장치)
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 12;
const hits = new Map();

function corsHeaders(origin) {
  const ok = ALLOWED_ORIGINS.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8'
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), { status: status || 200, headers: corsHeaders(origin) });
}

function rateLimited(ip) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    hits.set(ip, { start: now, count: 1 });
    return false;
  }
  rec.count += 1;
  return rec.count > MAX_PER_WINDOW;
}

function geminiCall(env, model, prompt) {
  const key = env.GEMINI_API_KEY;
  if (!key) return Promise.resolve({ ok: false, status: 500, error: 'GEMINI_API_KEY가 Worker에 설정되지 않았습니다.' });

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) + ':generateContent';

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.85, responseMimeType: 'application/json', maxOutputTokens: 2400 }
    })
  }).then(res => res.text().then(raw => ({ status: res.status, raw })))
    .then(({ status, raw }) => {
      if (status !== 200) return { ok: false, status, error: pickError(raw, status) };
      let data;
      try { data = JSON.parse(raw); } catch (e) { return { ok: false, status: 502, error: 'Gemini 응답을 해석하지 못했습니다.' }; }
      const cand = (data.candidates || [])[0];
      const parts = cand && cand.content && cand.content.parts;
      const text = Array.isArray(parts) ? parts.map(p => p.text || '').join('') : '';
      if (!text.trim()) return { ok: false, status: 502, error: 'Gemini가 빈 응답을 돌려줬습니다.' };
      return { ok: true, text, provider: 'gemini', model };
    })
    .catch(err => ({ ok: false, status: 502, error: 'Gemini 연결 실패: ' + (err && err.message ? err.message : 'network') }));
}

function openaiCall(env, model, prompt) {
  const key = env.OPENAI_API_KEY;
  if (!key) return Promise.resolve({ ok: false, status: 500, error: 'OPENAI_API_KEY가 Worker에 설정되지 않았습니다.' });

  return fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
    body: JSON.stringify({
      model,
      temperature: 0.85,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: '한국어 리뷰 답글 도우미. 반드시 요청한 JSON 스키마로만 답한다.' },
        { role: 'user', content: prompt }
      ]
    })
  }).then(res => res.text().then(raw => ({ status: res.status, raw })))
    .then(({ status, raw }) => {
      if (status !== 200) return { ok: false, status, error: pickError(raw, status) };
      let data;
      try { data = JSON.parse(raw); } catch (e) { return { ok: false, status: 502, error: 'OpenAI 응답을 해석하지 못했습니다.' }; }
      const ch = (data.choices || [])[0];
      const text = ch && ch.message && ch.message.content ? ch.message.content : '';
      if (!text.trim()) return { ok: false, status: 502, error: 'OpenAI가 빈 응답을 돌려줬습니다.' };
      return { ok: true, text, provider: 'openai', model };
    })
    .catch(err => ({ ok: false, status: 502, error: 'OpenAI 연결 실패: ' + (err && err.message ? err.message : 'network') }));
}

function pickError(raw, status) {
  try {
    const d = JSON.parse(raw);
    if (d && d.error) {
      if (typeof d.error === 'string') return d.error.slice(0, 200);
      if (d.error.message) return String(d.error.message).slice(0, 200);
    }
  } catch (e) { /* ignore */ }
  return 'AI 제공자 오류 (HTTP ' + status + ')';
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = ALLOWED_ORIGINS.includes(origin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'POST만 지원합니다.' }, 405, origin);
    }
    if (!allowed) {
      return json({ ok: false, error: '허용되지 않은 도메인에서의 요청입니다.' }, 403, origin);
    }

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (rateLimited(ip)) {
      return json({ ok: false, error: '요청이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.' }, 429, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: 'JSON 본문이 필요합니다.' }, 400, origin);
    }

    const provider = body && body.provider === 'openai' ? 'openai' : 'gemini';
    const prompt = body && typeof body.prompt === 'string' ? body.prompt : '';
    if (!prompt.trim()) {
      return json({ ok: false, error: 'prompt가 비어 있습니다.' }, 400, origin);
    }
    if (prompt.length > 6000) {
      return json({ ok: false, error: 'prompt가 너무 깁니다.' }, 413, origin);
    }

    const model = String(body.model || '').trim();
    let result;
    if (provider === 'openai') {
      const m = OPENAI_MODELS.includes(model) ? model : OPENAI_MODELS[0];
      result = await openaiCall(env, m, prompt);
    } else {
      const m = GEMINI_MODELS.includes(model) ? model : GEMINI_MODELS[0];
      result = await geminiCall(env, m, prompt);
    }

    if (!result.ok) {
      return json({ ok: false, error: result.error, status: result.status }, result.status || 502, origin);
    }
    return json({ ok: true, text: result.text, provider: result.provider, model: result.model }, 200, origin);
  }
};
