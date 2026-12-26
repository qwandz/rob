import { MLCEngine } from "@mlc-ai/web-llm";
import { constraint } from "./director";
import { filmPrompt, filmSchema } from "./script";

export async function webWriter(
  text: string,
  names: string[],
  report: (s: string) => void,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const engine = new MLCEngine({ initProgressCallback: (r) => report(r.text) });
  const stop = () => {
    engine.interruptGenerate();
    void engine.unload().catch(() => {});
  };
  signal.addEventListener("abort", stop, { once: true });
  try {
    await engine.reload("Qwen2.5-1.5B-Instruct-q4f32_1-MLC", {
      context_window_size: 4096,
    });
    signal.throwIfAborted();
    report("Directing the cast…");
    const result = await engine.chat.completions.create({
      messages: [
        {
          role: "user",
          content: filmPrompt(
            "Left: " + names[0] + ". Right: " + names[1] + ". " + text,
          ),
        },
      ],
      response_format: {
        type: "json_object",
        schema: JSON.stringify(constraint),
      },
      max_tokens: 2000,
      temperature: 0.75,
    });
    signal.throwIfAborted();
    return filmSchema.parse(
      JSON.parse(result.choices[0].message.content || ""),
    );
  } finally {
    signal.removeEventListener("abort", stop);
    await engine.unload();
  }
}
