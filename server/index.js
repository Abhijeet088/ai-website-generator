import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const loadServerEnv = () => {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
};

loadServerEnv();

const PORT = Number(process.env.PORT || 3001);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_BASE = 'https://api.openai.com/v1';

const sendJson = (res, status, data) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
};

const readJsonBody = (req, maxBytes = 15 * 1024 * 1024) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });

const dataUrlToBlob = (dataUrl) => {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl || '');
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  return new Blob([buffer], { type: match[1] });
};

const callOpenAIChat = async ({ systemPrompt, userPrompt, maxTokens = 1600 }) => {
  const response = await fetch(`${OPENAI_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: maxTokens,
      temperature: 0.7,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenAI chat error (${response.status})`);
  }
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Empty OpenAI response');
  return content;
};

const handleGenerateArticle = async (body) => {
  const topic = String(body.topic || '').trim();
  const length = Number(body.length || 800);
  const lengthLabel = String(body.lengthLabel || `${length} words`);
  if (!topic) throw new Error('Missing topic');

  const content = await callOpenAIChat({
    systemPrompt: 'You are an expert editorial writer. Write clear, engaging, well-structured Markdown articles.',
    userPrompt: `Write a comprehensive, engaging Markdown article on "${topic}". Target length: ${lengthLabel} (approximately ${length} words). Include an engaging title, clear subheadings, practical takeaways, and a concise conclusion.`,
    maxTokens: Math.min(3000, Math.max(900, Math.round(length * 1.6))),
  });

  return { content, provider: 'openai' };
};

const handleGenerateBlogTitles = async (body) => {
  const keyword = String(body.keyword || '').trim();
  const category = String(body.category || 'General').trim();
  if (!keyword) throw new Error('Missing keyword');

  const content = await callOpenAIChat({
    systemPrompt: 'You are an SEO and content strategist. Output clean Markdown lists.',
    userPrompt: `Generate 10 catchy, SEO-friendly blog title ideas for the keyword "${keyword}" in the "${category}" category. Group them cleanly by angle (How-To, Listicles, Deep Dives) in Markdown.`,
    maxTokens: 700,
  });

  return { content, provider: 'openai' };
};

const handleReviewResume = async (body) => {
  const fileName = String(body.fileName || 'resume.pdf');
  const extractedText = String(body.extractedText || '').trim();
  const pageCount = Number(body.pageCount || 1);
  if (!extractedText) throw new Error('No extracted resume text');

  const content = await callOpenAIChat({
    systemPrompt: 'You are a senior technical recruiter and ATS specialist. Return constructive, specific feedback in Markdown.',
    userPrompt: `Review this resume (${fileName}, ${pageCount} page(s)) and provide:\n1. An estimated ATS Readiness Score out of 100\n2. Key Strengths\n3. Specific Actionable Improvements (impact metrics, clarity, structure, keywords)\n\nResume Text:\n${extractedText.slice(0, 12000)}`,
    maxTokens: 1200,
  });

  return { content, provider: 'openai' };
};

const handleGenerateImage = async (body) => {
  const prompt = String(body.prompt || '').trim();
  const style = String(body.style || 'Realistic').trim();
  if (!prompt) throw new Error('Missing prompt');

  const styledPrompt = `${prompt}. Visual style: ${style}. High quality, well-composed, clean artwork.`;

  const response = await fetch(`${OPENAI_BASE}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt: styledPrompt,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json',
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenAI image error (${response.status})`);
  }

  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new Error('No image data returned');
  return { dataUrl: `data:image/png;base64,${b64}`, provider: 'openai' };
};

const handleRemoveBackground = async (body) => {
  const imageBlob = dataUrlToBlob(body.imageBase64);
  if (!imageBlob) throw new Error('Invalid image payload');

  const form = new FormData();
  form.append('model', 'gpt-image-1');
  form.append('image', imageBlob, 'input.png');
  form.append('background', 'transparent');
  form.append(
    'prompt',
    'Isolate the main foreground subject cleanly and remove the entire background, making the background fully transparent.'
  );

  const response = await fetch(`${OPENAI_BASE}/images/edits`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
    body: form,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenAI edit error (${response.status})`);
  }

  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new Error('No edited image returned');
  return { dataUrl: `data:image/png;base64,${b64}`, provider: 'openai' };
};

const handleRemoveObject = async (body) => {
  const imageBlob = dataUrlToBlob(body.imageBase64);
  const maskBlob = dataUrlToBlob(body.maskBase64);
  const objectDescription = String(body.objectDescription || 'unwanted object').trim();
  if (!imageBlob || !maskBlob) throw new Error('Invalid image or mask payload');

  const form = new FormData();
  form.append('model', 'dall-e-2');
  form.append('image', imageBlob, 'image.png');
  form.append('mask', maskBlob, 'mask.png');
  form.append(
    'prompt',
    `Remove the ${objectDescription} in the masked area and naturally fill it to match the surrounding background seamlessly.`
  );
  form.append('n', '1');
  form.append('size', '512x512');
  form.append('response_format', 'b64_json');

  const response = await fetch(`${OPENAI_BASE}/images/edits`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
    body: form,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenAI object removal error (${response.status})`);
  }

  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new Error('No edited image returned');
  return { dataUrl: `data:image/png;base64,${b64}`, provider: 'openai' };
};

const ROUTE_HANDLERS = {
  '/api/ai/generate-article': handleGenerateArticle,
  '/api/ai/generate-blog-titles': handleGenerateBlogTitles,
  '/api/ai/review-resume': handleReviewResume,
  '/api/ai/generate-image': handleGenerateImage,
  '/api/ai/remove-background': handleRemoveBackground,
  '/api/ai/remove-object': handleRemoveObject,
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/health') {
    sendJson(res, 200, { ok: true, provider: OPENAI_API_KEY ? 'openai' : 'local' });
    return;
  }

  const handler = req.method === 'POST' ? ROUTE_HANDLERS[urlPath] : null;
  if (!handler) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  if (!OPENAI_API_KEY) {
    sendJson(res, 503, { error: 'OPENAI_API_KEY is not configured on the server' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = await handler(body);
    sendJson(res, 200, result);
  } catch (err) {
    const status = err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 502;
    sendJson(res, status, { error: err.message || 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Quick.AI API server listening on http://localhost:${PORT} (OpenAI: ${OPENAI_API_KEY ? 'enabled' : 'disabled'})`);
});
