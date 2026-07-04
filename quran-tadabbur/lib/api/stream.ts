/** Yields text deltas from an Anthropic messages stream. */
export async function* iterateAnthropicText(
  stream: AsyncIterable<{ type: string; delta?: unknown }>
): AsyncIterable<string> {
  for await (const event of stream) {
    if (event.type !== "content_block_delta" || !event.delta) continue;

    const delta = event.delta as { type?: string; text?: string };
    if (delta.type === "text_delta" && delta.text) {
      yield delta.text;
    }
  }
}

/** Stream plain text, optionally running a callback when complete. */
export function createTextStream(
  source: AsyncIterable<string> | string,
  onComplete?: (fullText: string) => Promise<void>
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      let accumulated = "";

      try {
        if (typeof source === "string") {
          accumulated = source;
          controller.enqueue(encoder.encode(source));
        } else {
          for await (const chunk of source) {
            accumulated += chunk;
            controller.enqueue(encoder.encode(chunk));
          }
        }

        if (onComplete) {
          await onComplete(accumulated);
        }

        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });
}

export function streamResponse(
  stream: ReadableStream<Uint8Array>,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      ...extraHeaders,
    },
  });
}
