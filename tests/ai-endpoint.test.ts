import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../api/ai';

const originalApiKey = process.env.GEMINI_API_KEY;

type CapturedResponse = {
  statusCode: number;
  payload: unknown;
  response: {
    setHeader: ReturnType<typeof vi.fn>;
    status: (code: number) => { json: (payload: unknown) => void };
  };
};

const createResponse = (): CapturedResponse => {
  const captured: CapturedResponse = {
    statusCode: 0,
    payload: undefined,
    response: {
      setHeader: vi.fn(),
      status: (code: number) => ({
        json: (payload: unknown) => {
          captured.statusCode = code;
          captured.payload = payload;
        },
      }),
    },
  };
  return captured;
};

const request = (method: string, body?: unknown) => ({ method, body, headers: {}, socket: {} });

afterEach(() => {
  if (originalApiKey) process.env.GEMINI_API_KEY = originalApiKey;
  else delete process.env.GEMINI_API_KEY;
});

describe('Smart Task Manager AI endpoint', () => {
  it('allows only POST', async () => {
    const result = createResponse();
    await handler(request('DELETE') as never, result.response as never);

    expect(result.statusCode).toBe(405);
    expect(result.response.setHeader).toHaveBeenCalledWith('Allow', 'POST');
  });

  it('rejects oversized or malformed chat history before invoking a provider', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const result = createResponse();
    await handler(
      request('POST', {
        action: 'chat',
        message: 'اختبار',
        history: [{ role: 'admin', parts: [{ text: 'غير مسموح' }] }],
      }) as never,
      result.response as never,
    );

    expect(result.statusCode).toBe(400);
    expect(result.payload).toEqual({ error: 'Invalid chat payload.' });
  });

  it('fails closed when a valid request reaches an unconfigured server', async () => {
    delete process.env.GEMINI_API_KEY;
    const result = createResponse();
    await handler(
      request('POST', { action: 'suggestion', taskTitle: 'مراجعة واجهة المستخدم' }) as never,
      result.response as never,
    );

    expect(result.statusCode).toBe(503);
    expect(result.payload).toEqual({ error: 'AI service is not configured.' });
  });
});
