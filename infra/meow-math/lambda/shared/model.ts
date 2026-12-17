import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';

/**
 * One small, fast model for the writing coach. Override the model with the COACH_MODEL_ID environment variable
 * (a Bedrock model id or inference-profile id). The account must have access to the model turned on in Bedrock.
 */
export const DEFAULT_MODEL = 'us.anthropic.claude-haiku-4-5-20251001-v1:0';
const client = new BedrockRuntimeClient({ region: process.env.REGION ?? 'us-west-2' });

export async function askModel(system: string, user: string): Promise<string> {
  const r = await client.send(new ConverseCommand({
    modelId: process.env.COACH_MODEL_ID || DEFAULT_MODEL,
    system: [{ text: system }],
    messages: [{ role: 'user', content: [{ text: user }] }],
    inferenceConfig: { maxTokens: 450, temperature: 0.2 },
  }), { abortSignal: AbortSignal.timeout(10000) });
  return (r.output?.message?.content ?? []).map(c => ('text' in c ? c.text ?? '' : '')).join('');
}
