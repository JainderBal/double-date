import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { AiUnavailableError } from '../common/domain-errors';

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
/** Any model on openrouter.ai/models that supports structured outputs. Override with OPENROUTER_MODEL. */
const DEFAULT_MODEL = 'openai/gpt-4o-mini';
const TIMEOUT_MS = 30_000;

/**
 * The only file that talks to the language model, through OpenRouter (OpenAI-compatible chat completions).
 * Every reply must match a Zod schema: it's sent as a strict JSON schema, and the answer is validated again
 * here. Any failure (no key, network, bad JSON) throws AiUnavailableError, and callers fall back to keywords.
 */
@Injectable()
export class LlmClient {
  private readonly log = new Logger(LlmClient.name);
  private readonly key = process.env.OPENROUTER_API_KEY?.trim() || null;
  private readonly model = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL;

  constructor() {
    if (!this.key) this.log.warn('OPENROUTER_API_KEY is not set: AI features run on keyword fallbacks.');
  }

  /** One model call whose reply must match `schema`. */
  async parse<S extends z.ZodType>(schema: S, system: string, messages: ChatMessage[]): Promise<z.infer<S>> {
    if (!this.key) throw new AiUnavailableError('no OPENROUTER_API_KEY');
    const { $schema: _drop, ...jsonSchema } = z.toJSONSchema(schema, { target: 'draft-7' }) as Record<string, unknown>;

    let res: Response;
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json', 'X-Title': 'Double Date' },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'system', content: system }, ...messages],
          response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema: jsonSchema } },
          // Only route to providers that honour the JSON schema.
          provider: { require_parameters: true },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new AiUnavailableError(`network: ${(err as Error).message}`);
    }

    const body = (await res.json().catch(() => null)) as OpenRouterReply | null;
    if (!res.ok || !body) throw new AiUnavailableError(body?.error?.message ?? `HTTP ${res.status}`);
    const choice = body.choices?.[0];
    const text = choice?.message?.content;
    if (!text || choice?.finish_reason === 'content_filter') throw new AiUnavailableError(choice?.finish_reason ?? 'empty reply');

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new AiUnavailableError('reply was not JSON');
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new AiUnavailableError('reply did not match the schema');
    return parsed.data as z.infer<S>;
  }
}

interface OpenRouterReply {
  choices?: { message?: { content?: string | null }; finish_reason?: string | null }[];
  error?: { message?: string };
}
