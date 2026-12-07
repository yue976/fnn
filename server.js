import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const aiConfigured = Boolean(process.env.AI_API_KEY && process.env.AI_BASE_URL && process.env.AI_MODEL);

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 32768) throw new Error('请求内容过长');
  }
  return JSON.parse(body || '{}');
}

async function handleChat(req, res) {
  if (!aiConfigured) return json(res, 503, { error: '未配置外部模型，请使用页面内置的证据检索模式。' });
  try {
    const { query, evidence, poem } = await readBody(req);
    if (!query || !Array.isArray(evidence) || !evidence.length) return json(res, 400, { error: '缺少问题或文本证据。' });
    const safeEvidence = evidence.slice(0, 3).map(item => ({ id: String(item.id).slice(0, 12), title: String(item.title).slice(0, 80), lines: String(item.lines).slice(0, 80), text: String(item.text).slice(0, 900) }));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    const response = await fetch(`${process.env.AI_BASE_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        temperature: 0.2,
        max_tokens: 650,
        messages: [
          { role: 'system', content: '你是古诗词循证伴读。只依据用户提供的证据回答，不做无来源的史实断言。回答使用自然中文，控制在220字内；关键解释后在句末标注证据编号，如[E01]。证据不足时明确说不知道，不补写答案。不得把某种主旨阐释说成唯一结论。最后提醒用户核对原文。' },
          { role: 'user', content: `诗文：${String(poem || '蒹葭').slice(0, 30)}\n问题：${String(query).slice(0, 500)}\n证据：${JSON.stringify(safeEvidence)}` }
        ]
      })
    });
    clearTimeout(timeout);
    if (!response.ok) return json(res, 502, { error: `模型服务返回 ${response.status}，请稍后使用本地检索模式。` });
    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content;
    if (!answer) return json(res, 502, { error: '模型未返回有效文字，请使用本地检索模式。' });
    return json(res, 200, { answer });
  } catch (error) {
    return json(res, 400, { error: error.name === 'AbortError' ? '模型响应超时，请使用本地检索模式。' : '请求无法处理，请检查输入后重试。' });
  }
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return json(res, 400, { error: '路径格式不正确。' }); }
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.resolve(root, requested);
  if (!filePath.startsWith(`${root}${path.sep}`) && filePath !== path.join(root, 'index.html')) return json(res, 403, { error: '禁止访问该路径。' });
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return json(res, 404, { error: '文件不存在。' });
    const content = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
    res.end(content);
  } catch {
    json(res, 404, { error: '页面不存在。' });
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url?.startsWith('/api/health')) return json(res, 200, { ok: true, aiConfigured, mode: aiConfigured ? 'llm-rag' : 'local-retrieval' });
  if (req.method === 'POST' && req.url?.startsWith('/api/chat')) return handleChat(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: '仅支持 GET、HEAD 与问答 POST。' });
  return serveStatic(req, res);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`文枢已启动：http://localhost:${port}（${aiConfigured ? '大模型增强模式' : '本地证据检索模式'}）`);
});
