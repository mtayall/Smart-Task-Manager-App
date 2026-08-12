import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  socket: { remoteAddress?: string };
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): { json(payload: unknown): void };
}

type Action = 'suggestion' | 'chat' | 'analyze' | 'editImage';
type SafeChatMessage = { role: 'user' | 'model'; parts: { text: string }[] };
type SafeTask = { title: string; description: string; completed: boolean };

const MAX_TEXT_LENGTH = 1_200;
const MAX_HISTORY_MESSAGES = 20;
const MAX_TASKS = 80;
const MAX_IMAGE_BASE64_LENGTH = 4_000_000;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10;
const requestWindows = new Map<string, { startedAt: number; count: number }>();

const sendError = (response: ApiResponse, status: number, message: string) =>
  response.status(status).json({ error: message });

const isBoundedText = (value: unknown, maximum = MAX_TEXT_LENGTH): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maximum;

const getClientAddress = (request: ApiRequest): string => {
  const forwarded = request.headers['x-forwarded-for'];
  const address = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return address?.split(',')[0]?.trim() || request.socket.remoteAddress || 'unknown';
};

const isRateLimited = (key: string): boolean => {
  const now = Date.now();
  const current = requestWindows.get(key);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(key, { startedAt: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS_PER_WINDOW;
};

const normalizeHistory = (value: unknown): SafeChatMessage[] | null => {
  if (!Array.isArray(value) || value.length > MAX_HISTORY_MESSAGES) return null;

  const normalized: SafeChatMessage[] = [];
  for (const message of value) {
    if (!message || typeof message !== 'object') return null;
    const { role, parts } = message as { role?: unknown; parts?: unknown };
    if ((role !== 'user' && role !== 'model') || !Array.isArray(parts) || parts.length !== 1) return null;
    const text = (parts[0] as { text?: unknown } | undefined)?.text;
    if (!isBoundedText(text)) return null;
    normalized.push({ role, parts: [{ text: text.trim() }] });
  }
  return normalized;
};

const normalizeTasks = (value: unknown): SafeTask[] | null => {
  if (!Array.isArray(value) || value.length > MAX_TASKS) return null;
  const tasks: SafeTask[] = [];
  for (const task of value) {
    if (!task || typeof task !== 'object') return null;
    const { title, description, completed } = task as {
      title?: unknown;
      description?: unknown;
      completed?: unknown;
    };
    if (!isBoundedText(title, 180) || !isBoundedText(description, 1_000) || typeof completed !== 'boolean') {
      return null;
    }
    tasks.push({ title: title.trim(), description: description.trim(), completed });
  }
  return tasks;
};

const normalizeSources = (chunks: unknown): { uri: string; title: string }[] => {
  if (!Array.isArray(chunks)) return [];
  return chunks.flatMap((chunk) => {
    const web = (chunk as { web?: { uri?: unknown; title?: unknown } })?.web;
    if (!web || typeof web.uri !== 'string' || typeof web.title !== 'string' || !web.title.trim()) return [];
    try {
      const parsed = new URL(web.uri);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
        ? [{ uri: parsed.toString(), title: web.title.trim().slice(0, 180) }]
        : [];
    } catch {
      return [];
    }
  });
};

const buildAnalysisPrompt = (tasks: SafeTask[]): string => {
  const taskList = tasks
    .map((task) => `- ${task.title} (${task.completed ? 'مكتملة' : 'غير مكتملة'}): ${task.description}`)
    .join('\n');
  return `أنت محلل مشاريع خبير. حلل القائمة التالية وقدّم تقريراً موجزاً باللغة العربية بصيغة Markdown يتضمن ملخص الحالة والمخاطر والخطوات التالية.\n\n${taskList}`;
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return sendError(response, 405, 'Method not allowed');
  }
  if (isRateLimited(getClientAddress(request))) {
    return sendError(response, 429, 'Too many requests. Please try again shortly.');
  }

  const body = request.body as Record<string, unknown> | undefined;
  const action = body?.action;
  if (action !== 'suggestion' && action !== 'chat' && action !== 'analyze' && action !== 'editImage') {
    return sendError(response, 400, 'Unsupported AI action.');
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return sendError(response, 503, 'AI service is not configured.');

  try {
    const ai = new GoogleGenAI({ apiKey });

    if (action === 'suggestion') {
      if (!isBoundedText(body?.taskTitle, 240)) return sendError(response, 400, 'Invalid task title.');
      const generated = await ai.models.generateContent({
        model: 'gemini-2.5-flash-lite',
        contents: `بناءً على عنوان المهمة التالي: "${body.taskTitle.trim()}"، اقترح وصفاً قصيراً من جملة واحدة أو خطوتين لتنفيذها. اجعل الاقتراح عملياً وموجزاً.`,
        config: { temperature: 0.7, maxOutputTokens: 100 },
      });
      if (!isBoundedText(generated.text, 1_000)) return sendError(response, 502, 'AI response was invalid.');
      return response.status(200).json({ text: generated.text.trim() });
    }

    if (action === 'chat') {
      const history = normalizeHistory(body?.history);
      if (!history || !isBoundedText(body?.message)) return sendError(response, 400, 'Invalid chat payload.');
      const useSearch = body?.useSearch === true;
      const chat = ai.chats.create({ model: 'gemini-2.5-flash', history });
      const generated = await chat.sendMessage({
        message: body.message.trim(),
        config: { tools: useSearch ? [{ googleSearch: {} }] : [] },
      });
      if (!isBoundedText(generated.text, 8_000)) return sendError(response, 502, 'AI response was invalid.');
      const chunks = generated.candidates?.[0]?.groundingMetadata?.groundingChunks;
      return response.status(200).json({ text: generated.text.trim(), sources: normalizeSources(chunks) });
    }

    if (action === 'analyze') {
      const tasks = normalizeTasks(body?.tasks);
      if (!tasks) return sendError(response, 400, 'Invalid task list.');
      const generated = await ai.models.generateContent({ model: 'gemini-2.5-pro', contents: buildAnalysisPrompt(tasks) });
      if (!isBoundedText(generated.text, 8_000)) return sendError(response, 502, 'AI response was invalid.');
      return response.status(200).json({ text: generated.text.trim() });
    }

    const allowedMimeTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
    if (
      !isBoundedText(body?.prompt, 1_000) ||
      typeof body?.image !== 'string' ||
      body.image.length === 0 ||
      body.image.length > MAX_IMAGE_BASE64_LENGTH ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(body.image) ||
      typeof body?.mimeType !== 'string' ||
      !allowedMimeTypes.has(body.mimeType)
    ) {
      return sendError(response, 400, 'Invalid image editing payload.');
    }

    const generated = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: body.image, mimeType: body.mimeType } },
          { text: body.prompt.trim() },
        ],
      },
    });
    const image = generated.candidates?.[0]?.content?.parts?.find((part) => part.inlineData)?.inlineData?.data;
    if (!isBoundedText(image, MAX_IMAGE_BASE64_LENGTH)) return sendError(response, 502, 'AI response did not include an image.');
    return response.status(200).json({ image });
  } catch (error) {
    console.error('Smart Task Manager AI request failed', error instanceof Error ? error.message : 'unknown');
    return sendError(response, 502, 'AI service is temporarily unavailable.');
  }
}
