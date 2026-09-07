import "server-only";
import type { z } from "zod";
import type { PromptSpec } from "./prompts";

/**
 * Vendor-neutral AI layer.
 *
 * - Runs server-side only ("server-only" import guards against client bundling).
 * - Keys come from environment variables and are never returned to the client.
 * - Every call is schema-validated; invalid output is treated as a failure so
 *   the caller can fall back to the deterministic engine.
 */

export type ProviderName = "grok" | "openai" | "anthropic" | "gemini" | "local" | "none";

export interface ChatRequest {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AIProvider {
  readonly name: ProviderName;
  readonly model: string;
  chatJSON(req: ChatRequest, signal?: AbortSignal): Promise<string>;
}

class OpenAICompatibleProvider implements AIProvider {
  constructor(
    readonly name: ProviderName,
    readonly model: string,
    private baseUrl: string,
    private apiKey: string,
  ) {}

  async chatJSON(req: ChatRequest, signal?: AbortSignal): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: req.system },
          { role: "user", content: req.user },
        ],
        temperature: req.temperature ?? 0.6,
        max_tokens: req.maxTokens ?? 1800,
        response_format: { type: "json_object" },
      }),
      signal,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      // Never surface provider text (may include key hints) to callers verbatim.
      throw new AIError(`provider_http_${res.status}`, detail.slice(0, 200));
    }

    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new AIError("provider_empty_response");
    return content;
  }
}

class AnthropicProvider implements AIProvider {
  readonly name: ProviderName = "anthropic";
  constructor(readonly model: string, private apiKey: string) {}

  async chatJSON(req: ChatRequest, signal?: AbortSignal): Promise<string> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: req.maxTokens ?? 1800,
        temperature: req.temperature ?? 0.6,
        system: `${req.system}\n\nRespond with raw JSON only.`,
        messages: [{ role: "user", content: req.user }],
      }),
      signal,
    });
    if (!res.ok) throw new AIError(`provider_http_${res.status}`);
    const json = (await res.json()) as { content?: { text?: string }[] };
    const content = json.content?.map((c) => c.text ?? "").join("");
    if (!content) throw new AIError("provider_empty_response");
    return content;
  }
}

class GeminiProvider implements AIProvider {
  readonly name: ProviderName = "gemini";
  constructor(readonly model: string, private apiKey: string) {}

  async chatJSON(req: ChatRequest, signal?: AbortSignal): Promise<string> {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${encodeURIComponent(this.apiKey)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.system }] },
          contents: [{ role: "user", parts: [{ text: req.user }] }],
          generationConfig: {
            temperature: req.temperature ?? 0.6,
            maxOutputTokens: req.maxTokens ?? 1800,
            responseMimeType: "application/json",
          },
        }),
        signal,
      },
    );
    if (!res.ok) throw new AIError(`provider_http_${res.status}`);
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const content = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
    if (!content) throw new AIError("provider_empty_response");
    return content;
  }
}

export class AIError extends Error {
  constructor(public code: string, public detail?: string) {
    super(code);
    this.name = "AIError";
  }
}

/** Resolves a provider from environment. Returns null when no key is configured. */
export function getProvider(): AIProvider | null {
  const explicit = (process.env.AI_PROVIDER ?? "").toLowerCase() as ProviderName | "";

  const candidates: { name: ProviderName; make: () => AIProvider | null }[] = [
    {
      name: "grok",
      make: () => {
        const key = process.env.GROK_API_KEY;
        if (!key) return null;
        // Groq-style keys (gsk_) target the Groq OpenAI-compatible endpoint;
        // xAI keys target api.x.ai. Both are OpenAI-compatible.
        const isGroq = key.startsWith("gsk_");
        const baseUrl = process.env.GROK_BASE_URL
          ?? (isGroq ? "https://api.groq.com/openai/v1" : "https://api.x.ai/v1");
        const model = process.env.GROK_MODEL
          ?? (isGroq ? "llama-3.3-70b-versatile" : "grok-2-latest");
        return new OpenAICompatibleProvider("grok", model, baseUrl, key);
      },
    },
    {
      name: "openai",
      make: () => {
        const key = process.env.OPENAI_API_KEY;
        if (!key) return null;
        return new OpenAICompatibleProvider(
          "openai",
          process.env.OPENAI_MODEL ?? "gpt-4o-mini",
          process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
          key,
        );
      },
    },
    {
      name: "anthropic",
      make: () => {
        const key = process.env.ANTHROPIC_API_KEY;
        if (!key) return null;
        return new AnthropicProvider(process.env.ANTHROPIC_MODEL ?? "claude-3-5-haiku-latest", key);
      },
    },
    {
      name: "gemini",
      make: () => {
        const key = process.env.GEMINI_API_KEY;
        if (!key) return null;
        return new GeminiProvider(process.env.GEMINI_MODEL ?? "gemini-2.0-flash", key);
      },
    },
    {
      name: "local",
      make: () => {
        const baseUrl = process.env.LOCAL_AI_BASE_URL;
        if (!baseUrl) return null;
        return new OpenAICompatibleProvider(
          "local",
          process.env.LOCAL_AI_MODEL ?? "local-model",
          baseUrl,
          process.env.LOCAL_AI_API_KEY ?? "not-needed",
        );
      },
    },
  ];

  if (explicit) {
    const match = candidates.find((c) => c.name === explicit);
    return match?.make() ?? null;
  }
  for (const c of candidates) {
    const p = c.make();
    if (p) return p;
  }
  return null;
}

export function aiEnabled(): boolean {
  return getProvider() !== null;
}

function extractJSON(raw: string): unknown {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new AIError("invalid_json");
  }
}

const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS ?? 20000);

/**
 * Runs a versioned prompt and validates the result.
 * Retries once on transient failure, then throws so the caller falls back.
 */
export async function runPrompt<S extends z.ZodTypeAny>(
  spec: PromptSpec,
  input: unknown,
  schema: S,
  opts: { maxTokens?: number; temperature?: number } = {},
): Promise<z.infer<S>> {
  const provider = getProvider();
  if (!provider) throw new AIError("no_provider");

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const raw = await provider.chatJSON(
        {
          system: spec.system,
          user: spec.build(input),
          maxTokens: opts.maxTokens,
          temperature: attempt === 0 ? opts.temperature ?? 0.6 : 0.2,
        },
        controller.signal,
      );
      const parsed = schema.safeParse(extractJSON(raw));
      if (parsed.success) return parsed.data;
      lastError = new AIError("schema_mismatch", parsed.error.issues[0]?.message);
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new AIError("unknown_ai_error");
}
