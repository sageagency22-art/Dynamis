// LLM Provider Configuration and Metadata

export interface LLMModel {
  id: string;
  name: string;
  provider: string;
  contextWindow: number;
  costPer1MTokensInput: number; // in euros
  costPer1MTokensOutput: number; // in euros
  costPerMinute?: number; // estimated for voice calls
  features: string[];
  description: string;
}

export const LLM_MODELS: Record<string, LLMModel> = {
  "gpt-4o": {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "OpenAI",
    contextWindow: 128000,
    costPer1MTokensInput: 2.50,
    costPer1MTokensOutput: 10.00,
    costPerMinute: 0.15,
    features: ["128K context", "strong reasoning", "function calling"],
    description: "OpenAI's most advanced model with vision and audio capabilities"
  },
  "gpt-4o-mini": {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    provider: "OpenAI",
    contextWindow: 128000,
    costPer1MTokensInput: 0.15,
    costPer1MTokensOutput: 0.60,
    costPerMinute: 0.05,
    features: ["128K context", "cost-effective", "fast"],
    description: "Affordable and intelligent small model for fast, lightweight tasks"
  },
  "gpt-4-turbo": {
    id: "gpt-4-turbo",
    name: "GPT-4 Turbo",
    provider: "OpenAI",
    contextWindow: 128000,
    costPer1MTokensInput: 10.00,
    costPer1MTokensOutput: 30.00,
    costPerMinute: 0.20,
    features: ["128K context", "vision", "JSON mode"],
    description: "Previous generation flagship model with vision capabilities"
  },
  "claude-3-5-sonnet": {
    id: "claude-3-5-sonnet",
    name: "Claude 3.5 Sonnet",
    provider: "Anthropic",
    contextWindow: 200000,
    costPer1MTokensInput: 3.00,
    costPer1MTokensOutput: 15.00,
    costPerMinute: 0.18,
    features: ["200K context", "best coding", "fast"],
    description: "Most intelligent Anthropic model, ideal for complex tasks"
  },
  "claude-3-haiku": {
    id: "claude-3-haiku",
    name: "Claude 3 Haiku",
    provider: "Anthropic",
    contextWindow: 200000,
    costPer1MTokensInput: 0.25,
    costPer1MTokensOutput: 1.25,
    costPerMinute: 0.08,
    features: ["200K context", "fastest", "cost-effective"],
    description: "Fastest and most compact model for near-instant responsiveness"
  },
  "gemini-pro-1.5": {
    id: "gemini-pro-1.5",
    name: "Gemini 1.5 Pro",
    provider: "Google",
    contextWindow: 2000000,
    costPer1MTokensInput: 1.25,
    costPer1MTokensOutput: 5.00,
    costPerMinute: 0.12,
    features: ["2M context", "multimodal", "long context"],
    description: "Google's most capable model with massive context window"
  },
  "gemini-flash-1.5": {
    id: "gemini-flash-1.5",
    name: "Gemini 1.5 Flash",
    provider: "Google",
    contextWindow: 1000000,
    costPer1MTokensInput: 0.075,
    costPer1MTokensOutput: 0.30,
    costPerMinute: 0.06,
    features: ["1M context", "fast", "multimodal"],
    description: "Fast and versatile performance across a diverse variety of tasks"
  },
  "mistral-large": {
    id: "mistral-large",
    name: "Mistral Large",
    provider: "Mistral",
    contextWindow: 128000,
    costPer1MTokensInput: 2.00,
    costPer1MTokensOutput: 6.00,
    costPerMinute: 0.14,
    features: ["128K context", "function calling", "multilingual"],
    description: "Top-tier reasoning for high-complexity tasks"
  },
  "mistral-small": {
    id: "mistral-small",
    name: "Mistral Small",
    provider: "Mistral",
    contextWindow: 128000,
    costPer1MTokensInput: 0.20,
    costPer1MTokensOutput: 0.60,
    costPerMinute: 0.05,
    features: ["128K context", "cost-effective", "fast"],
    description: "Cost-efficient option for simple tasks"
  }
};

export function getLLMModels(): LLMModel[] {
  return Object.values(LLM_MODELS);
}

export function getLLMModel(id: string): LLMModel | undefined {
  return LLM_MODELS[id];
}
