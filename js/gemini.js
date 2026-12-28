// Gọi Gemini API (miễn phí với key từ Google AI Studio) trực tiếp từ trình duyệt.
import { S } from './store.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';

async function apiError(r) {
  let msg = '';
  try { msg = (await r.json()).error?.message || ''; } catch { /* không có body */ }
  if (r.status === 429) return new Error('Đã dùng hết lượt miễn phí trong lúc này (lỗi 429). Đợi khoảng 1 phút rồi thử lại, hoặc vào Cài đặt chọn model có chữ "flash-lite".');
  if (r.status === 400 && /api key/i.test(msg)) return new Error('API key không hợp lệ. Kiểm tra lại key trong Cài đặt.');
  if (r.status === 403) return new Error('Key không có quyền dùng Gemini API. Tạo key mới tại aistudio.google.com/apikey.');
  if (r.status === 404) return new Error('Không tìm thấy model này. Vào Cài đặt → bấm "Tải danh sách model" và chọn lại.');
  return new Error(`Lỗi ${r.status}: ${msg || r.statusText}`);
}

export async function listModels(key) {
  const r = await fetch(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
  if (!r.ok) throw await apiError(r);
  const j = await r.json();
  return (j.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name))
    .map((m) => m.name.replace(/^models\//, ''));
}

// messages: [{ role: 'user' | 'model', text }]
export async function generate({ system, messages, json = true, temperature = 0.7 }) {
  const { geminiKey: key, geminiModel: model } = S().settings;
  if (!key) throw new Error('Chưa có API key. Vào Cài đặt để nhập key Gemini.');
  const body = {
    contents: messages.map((m) => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: m.text }] })),
    generationConfig: { temperature },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  if (json) body.generationConfig.responseMimeType = 'application/json';
  let r;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 45000);
  try {
    r = await fetch(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
  } catch {
    throw new Error(ctl.signal.aborted ? 'Gemini trả lời quá lâu (quá 45 giây). Thử lại nhé.' : 'Không kết nối được tới Gemini. Kiểm tra internet.');
  } finally { clearTimeout(to); }
  if (!r.ok) throw await apiError(r);
  let j;
  try { j = await r.json(); } catch { throw new Error('Gemini trả về dữ liệu lạ. Thử lại sau ít phút.'); }
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) throw new Error('Gemini không trả lời (có thể bị bộ lọc nội dung chặn). Thử diễn đạt lại.');
  if (!json) return { text, raw: text };
  try { const o = JSON.parse(text); if (o && typeof o === 'object' && !Array.isArray(o)) return { ...o, raw: text }; } catch { /* thử lấy phần JSON */ }
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return { ...JSON.parse(m[0]), raw: m[0] }; } catch { /* bỏ qua */ } }
  return { reply: text, raw: text };
}
