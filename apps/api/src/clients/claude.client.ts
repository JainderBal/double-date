import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { AiUnavailableError } from '../common/domain-errors';

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

/** The only file that imports the Anthropic SDK. */
@Injectable()
export class ClaudeClient {
  private readonly anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY

  /** One Claude call whose reply must match `schema` (structured outputs). */
  async parse<S extends z.ZodType>(
    schema: S,
    system: string,
    messages: ChatMessage[],
    effort: 'low' | 'medium',
  ): Promise<z.infer<S>> {
    const res = await this.anthropic.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      system,
      messages,
      output_config: { effort, format: zodOutputFormat(schema) },
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) {
      throw new AiUnavailableError(res.stop_reason);
    }
    return res.parsed_output as z.infer<S>;
  }
}
