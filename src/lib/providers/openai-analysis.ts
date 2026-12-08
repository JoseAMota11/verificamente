import "server-only";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { createOpenAIClient, ProviderError, runProviderRequest } from "./openai-client";

type StructuredAnalysisInput<Schema extends z.ZodObject> = {
  instructions: string;
  content: string;
  schema: Schema;
  signal?: AbortSignal;
};

const outputItem = z.looseObject({ type: z.string() });
const responseEnvelope = z.object({ status: z.string(), output: z.array(outputItem) });
const responseMessage = z.object({
  status: z.string(),
  role: z.literal("assistant"),
  content: z.array(outputItem),
});
const outputText = z.object({ type: z.literal("output_text"), text: z.string() });

/** The caller supplies trusted instructions and a wire schema. Parsed output still needs domain validation. */
export async function requestStructuredAnalysis<Schema extends z.ZodObject>(
  input: StructuredAnalysisInput<Schema>,
): Promise<{ untrustedOutput: z.output<Schema> }> {
  const { client, model } = createOpenAIClient("analysis");
  const response = await runProviderRequest(
    (signal) => client.responses.create({
      model,
      instructions: input.instructions,
      input: [{ role: "user", content: JSON.stringify({ content: input.content }) }],
      text: { format: zodTextFormat(input.schema, "verification_response") },
      max_output_tokens: 4096,
      store: false,
    }, { signal }),
    input.signal,
  );

  const invalidOutput = new ProviderError("PROVIDER_ERROR", "invalid_output");
  const envelope = responseEnvelope.safeParse(response);
  if (!envelope.success) throw invalidOutput;

  const messages = envelope.data.output.filter((item) => item.type === "message");
  if (messages.length !== 1 || envelope.data.output.some(({ type }) => type !== "message" && type !== "reasoning")) {
    throw invalidOutput;
  }

  const message = responseMessage.safeParse(messages[0]);
  if (!message.success) throw invalidOutput;
  if (message.data.content.some((part) => part.type === "refusal")) {
    throw new ProviderError("PROVIDER_ERROR", "refused");
  }
  const part = outputText.safeParse(message.data.content[0]);
  if (envelope.data.status !== "completed" || message.data.status !== "completed"
      || message.data.content.length !== 1 || !part.success) throw invalidOutput;

  let data: unknown;
  try {
    data = JSON.parse(part.data.text);
  } catch {
    throw invalidOutput;
  }
  const result = input.schema.safeParse(data);
  if (!result.success) throw invalidOutput;
  return { untrustedOutput: result.data };
}
