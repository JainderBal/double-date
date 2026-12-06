import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AiUnavailableError } from '../common/domain-errors';
import { LlmClient } from './llm.client';

const Reply = z.object({ answer: z.string(), known: z.boolean() });
const reply = (content: string, status = 200) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }] }), { status }));

describe('LlmClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('falls back at once with no key', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', '');
    await expect(new LlmClient().parse(Reply, 'sys', [])).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it('sends a strict JSON schema to OpenRouter and returns the validated reply', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-key');
    vi.stubEnv('OPENROUTER_MODEL', 'some/model');
    const fetch = reply('{"answer":"Saturday mornings","known":true}');
    vi.stubGlobal('fetch', fetch);
    await expect(new LlmClient().parse(Reply, 'sys', [{ role: 'user', content: 'hi' }])).resolves.toEqual({ answer: 'Saturday mornings', known: true });
    const [url, init] = fetch.mock.calls[0];
    const body = JSON.parse(init.body);
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(init.headers.Authorization).toBe('Bearer test-key');
    expect(body.model).toBe('some/model');
    expect(body.messages[0]).toEqual({ role: 'system', content: 'sys' });
    expect(body.response_format.json_schema).toMatchObject({ strict: true, schema: { required: ['answer', 'known'], additionalProperties: false } });
  });

  it('rejects replies that are not JSON or do not match', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-key');
    vi.stubGlobal('fetch', reply('not json'));
    await expect(new LlmClient().parse(Reply, 'sys', [])).rejects.toBeInstanceOf(AiUnavailableError);
    vi.stubGlobal('fetch', reply('{"answer":1}'));
    await expect(new LlmClient().parse(Reply, 'sys', [])).rejects.toBeInstanceOf(AiUnavailableError);
    vi.stubGlobal('fetch', reply('{}', 401));
    await expect(new LlmClient().parse(Reply, 'sys', [])).rejects.toBeInstanceOf(AiUnavailableError);
  });
});
