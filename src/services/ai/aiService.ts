/**
 * AI/Summarization service for World Monitor Mobile.
 *
 * The web app's summarization chain:
 *   Ollama → Groq → OpenRouter → Browser T5 (ONNX)
 *
 * Mobile migration:
 *   - Ollama: direct HTTP call if user configured OLLAMA_API_URL
 *   - Groq: direct HTTP call if user configured GROQ_API_KEY
 *   - OpenRouter: direct HTTP call if user configured OPENROUTER_API_KEY
 *   - Browser T5 (ONNX Runtime Web): REPLACED — not feasible on RN without native module
 *     → Mobile fallback: keyword-extractive summary (no ML needed)
 *
 * This preserves the provider chain abstraction and graceful fallback behavior.
 * The local inference path is deferred to a future on-device ONNX-RN integration.
 */

import axios from 'axios';
import type { AiSummary, AppVariant } from '@/types';
import { getVariantConfig } from '@/config/variants';

export type SummarizationProvider = 'ollama' | 'groq' | 'openrouter' | 'nvidia' | 'extractive';

export interface SummarizeOptions {
  headlines: string[];
  geoContext?: string;
  lang?: string;
  variant?: AppVariant;
}

// ── Groq provider ──────────────────────────────────────────────────────────

async function tryGroq(options: SummarizeOptions, apiKey: string): Promise<AiSummary | null> {
  if (!apiKey) {return null;}
  try {
    const prompt = buildPrompt(options);
    const resp = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
        temperature: 0.3,
      },
      {
        headers: { Authorization: `Bearer ${apiKey}` },
        timeout: 12_000,
      },
    );
    const summary: string = resp.data?.choices?.[0]?.message?.content?.trim() ?? '';
    if (!summary) {return null;}
    return {
      summary,
      provider: 'groq',
      model: 'llama-3.1-8b-instant',
      cached: false,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[aiService] tryGroq failed:', error);
    return null;
  }
}

// ── OpenRouter provider ────────────────────────────────────────────────────

async function tryOpenRouter(options: SummarizeOptions, apiKey: string): Promise<AiSummary | null> {
  if (!apiKey) {return null;}
  try {
    const prompt = buildPrompt(options);
    const resp = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'meta-llama/llama-3.1-8b-instruct:free',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://worldmonitor.app',
          'X-Title': 'World Monitor',
        },
        timeout: 15_000,
      },
    );
    const summary: string = resp.data?.choices?.[0]?.message?.content?.trim() ?? '';
    if (!summary) {return null;}
    return {
      summary,
      provider: 'openrouter',
      model: 'meta-llama/llama-3.1-8b-instruct:free',
      cached: false,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[aiService] tryOpenRouter failed:', error);
    return null;
  }
}

// ── NVIDIA provider (sequential key failover) ─────────────────────────────

async function tryNvidia(options: SummarizeOptions, apiKeys: string[]): Promise<AiSummary | null> {
  const normalizedKeys = apiKeys.map((k) => k.trim()).filter(Boolean);
  if (!normalizedKeys.length) {
    return null;
  }

  const prompt = buildPrompt(options);
  for (const apiKey of normalizedKeys) {
    try {
      const resp = await axios.post(
        'https://integrate.api.nvidia.com/v1/chat/completions',
        {
          model: 'google/gemma-3n-e4b-it',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 300,
          temperature: 0.2,
          top_p: 0.7,
          frequency_penalty: 0,
          presence_penalty: 0,
          stream: false,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: 'application/json',
          },
          timeout: 15_000,
        },
      );

      const summary: string = resp.data?.choices?.[0]?.message?.content?.trim() ?? '';
      if (!summary) {
        continue;
      }
      return {
        summary,
        provider: 'nvidia',
        model: 'google/gemma-3n-e4b-it',
        cached: false,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('[aiService] tryNvidia failed for a configured key:', error);
    }
  }

  return null;
}

// ── Ollama provider ────────────────────────────────────────────────────────

async function tryOllama(options: SummarizeOptions, baseUrl: string, model: string): Promise<AiSummary | null> {
  if (!baseUrl) {return null;}
  try {
    const prompt = buildPrompt(options);
    const resp = await axios.post(
      `${baseUrl}/api/generate`,
      {
        model: model || 'llama3',
        prompt,
        stream: false,
        options: { temperature: 0.3, num_predict: 300 },
      },
      { timeout: 30_000 },
    );
    const summary: string = resp.data?.response?.trim() ?? '';
    if (!summary) {return null;}
    return {
      summary,
      provider: 'ollama',
      model: model || 'llama3',
      cached: false,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[aiService] tryOllama failed:', error);
    return null;
  }
}

// ── Extractive fallback (no ML, pure JS) ──────────────────────────────────

/**
 * Mobile replacement for browser T5/ONNX fallback.
 * Produces a keyword-extractive summary from the top headlines.
 * Lower quality than LLM but always available without any API key.
 */
function extractiveFallback(options: SummarizeOptions): AiSummary {
  const { headlines, geoContext } = options;
  if (!headlines.length) {
    return {
      summary: 'No recent intelligence available.',
      provider: 'extractive',
      model: 'extractive-v1',
      cached: false,
      generatedAt: new Date().toISOString(),
    };
  }

  const topHeadlines = headlines.slice(0, 5);
  const prefix = geoContext ? `[${geoContext}] ` : '';
  const summary = `${prefix}${topHeadlines.length} items tracked. Leading: ${topHeadlines[0] ?? ''}`;

  return {
    summary,
    provider: 'extractive',
    model: 'extractive-v1',
    cached: false,
    generatedAt: new Date().toISOString(),
  };
}

// ── Prompt builder ─────────────────────────────────────────────────────────

function buildPrompt(options: SummarizeOptions): string {
  const { headlines, geoContext, lang = 'en', variant = 'full' } = options;
  const variantConfig = getVariantConfig(variant);
  const top = headlines.slice(0, 10).map((h, i) => `${i + 1}. ${h}`).join('\n');
  const geo = geoContext ? ` Focus on: ${geoContext}.` : '';
  return `${variantConfig.aiSystemPrompt}

${variantConfig.aiPromptFocus}

Provide a concise 2-3 sentence intelligence brief summarizing the key themes from these headlines.${geo} Output language: ${lang}. Use only the provided headlines as evidence. If evidence is insufficient, say so explicitly. Be factual and analytical.

Headlines:
${top}

Brief:`;
}

// ── Main summarization orchestrator ───────────────────────────────────────

export interface SummarizationConfig {
  groqApiKey: string;
  openrouterApiKey: string;
  nvidiaApiKeyPrimary: string;
  nvidiaApiKeySecondary: string;
  ollamaApiUrl: string;
  ollamaModel: string;
}

/**
 * Attempts summarization through the provider chain:
 * Ollama → Groq → OpenRouter → NVIDIA(primary→secondary) → extractive fallback
 *
 * This replaces the web app's summarization.ts provider chain,
 * removing the browser T5/ONNX path in favor of the extractive fallback.
 */
export async function generateSummary(
  options: SummarizeOptions,
  config: SummarizationConfig,
): Promise<AiSummary> {
  // Try Ollama first (local, private)
  if (config.ollamaApiUrl) {
    const result = await tryOllama(options, config.ollamaApiUrl, config.ollamaModel);
    if (result) {return result;}
  }

  // Try Groq
  if (config.groqApiKey) {
    const result = await tryGroq(options, config.groqApiKey);
    if (result) {return result;}
  }

  // Try OpenRouter
  if (config.openrouterApiKey) {
    const result = await tryOpenRouter(options, config.openrouterApiKey);
    if (result) {return result;}
  }

  // Try NVIDIA with sequential key failover
  if (config.nvidiaApiKeyPrimary || config.nvidiaApiKeySecondary) {
    const result = await tryNvidia(options, [config.nvidiaApiKeyPrimary, config.nvidiaApiKeySecondary]);
    if (result) {return result;}
  }

  // Extractive fallback (always works, no API key needed)
  return extractiveFallback(options);
}
