export type DetectableProvider =
  | "openai"
  | "anthropic"
  | "gemini"
  | "openrouter"
  | "groq"
  | "xai"
  | "deepseek"
  | "dashscope";

export interface ProviderDetection {
  provider: DetectableProvider | null;
  ambiguous: boolean;
  candidates: DetectableProvider[];
}

const uniquePrefixes: Array<{ prefix: string; provider: DetectableProvider }> = [
  { prefix: "sk-ant-", provider: "anthropic" },
  { prefix: "sk-or-", provider: "openrouter" },
  { prefix: "sk-proj-", provider: "openai" },
  { prefix: "gsk_", provider: "groq" },
  { prefix: "xai-", provider: "xai" },
  { prefix: "AIza", provider: "gemini" }
];

/** Match a provider from an API key prefix when the mapping is unambiguous. */
export function detectProviderFromApiKey(apiKey: string): ProviderDetection {
  const key = apiKey.trim();
  if (!key) return { provider: null, ambiguous: false, candidates: [] };
  for (const rule of uniquePrefixes) {
    if (key.startsWith(rule.prefix)) {
      return { provider: rule.provider, ambiguous: false, candidates: [rule.provider] };
    }
  }
  if (key.startsWith("sk-")) {
    return { provider: null, ambiguous: true, candidates: ["openai", "deepseek", "dashscope"] };
  }
  return { provider: null, ambiguous: false, candidates: [] };
}

export function providerSupportsAsr(provider: string): boolean {
  return provider === "openai" || provider === "groq" || provider === "dashscope";
}
