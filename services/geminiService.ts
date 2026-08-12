import type { Task, ChatMessage, GroundingSource } from '../types';

type AiAction = 'suggestion' | 'chat' | 'analyze' | 'editImage';
type AiResponse = {
  text?: unknown;
  sources?: unknown;
  image?: unknown;
};

const requestAi = async (action: AiAction, payload: Record<string, unknown>): Promise<AiResponse> => {
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });

  const body: AiResponse | null = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error('AI_REQUEST_FAILED');
  }

  return body;
};

const readText = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

const readSources = (value: unknown): GroundingSource[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((source): GroundingSource[] => {
    if (!source || typeof source !== 'object') return [];
    const { uri, title } = source as { uri?: unknown; title?: unknown };
    if (typeof uri !== 'string' || typeof title !== 'string' || !title.trim()) return [];

    try {
      const parsed = new URL(uri);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:'
        ? [{ uri: parsed.toString(), title: title.trim().slice(0, 180) }]
        : [];
    } catch {
      return [];
    }
  });
};

export const getSmartSuggestion = async (taskTitle: string): Promise<string> => {
  if (!taskTitle.trim()) return '';
  try {
    const result = await requestAi('suggestion', { taskTitle });
    return readText(result.text) || 'تعذر إنشاء اقتراح صالح حالياً.';
  } catch {
    return 'حدث خطأ أثناء جلب الاقتراح.';
  }
};

export const getChatResponse = async (
  history: ChatMessage[],
  newMessage: string,
  useSearch: boolean,
): Promise<{ text: string; sources: GroundingSource[] }> => {
  try {
    const result = await requestAi('chat', { history, message: newMessage, useSearch });
    const text = readText(result.text);
    return text
      ? { text, sources: readSources(result.sources) }
      : { text: 'عفواً، تعذر إنشاء رد صالح.', sources: [] };
  } catch {
    return { text: 'عفواً، حدث خطأ أثناء معالجة طلبك.', sources: [] };
  }
};

export const analyzeProject = async (tasks: Task[]): Promise<string> => {
  try {
    const result = await requestAi('analyze', { tasks });
    return readText(result.text) || 'تعذر إنشاء تحليل صالح حالياً.';
  } catch {
    return 'حدث خطأ أثناء تحليل المشروع.';
  }
};

export const editImage = async (
  base64Image: string,
  mimeType: string,
  prompt: string,
): Promise<string | null> => {
  try {
    const result = await requestAi('editImage', { image: base64Image, mimeType, prompt });
    return readText(result.image);
  } catch {
    return null;
  }
};
