/* OpenRouter — free models + auto-router frontend service */
const BACKEND_URL = "/api";

export async function getOpenRouterStatus() {
  const response = await fetch(`${BACKEND_URL}/openrouter/status`);
  if (!response.ok) throw new Error("Failed to fetch OpenRouter status");
  return await response.json();
}

export async function chatWithOpenRouter(
  message,
  history = [],
  model = null,
  systemPrompt = null,
  sessionId = null,
  costQualityTradeoff = 7,
  allowedModels = null
) {
  const body = { message, history, temperature: 0.7, max_tokens: 1024 };
  if (model) body.model = model;
  if (systemPrompt) body.system_prompt = systemPrompt;
  if (sessionId) body.session_id = sessionId;
  if (model === "openrouter/auto") {
    body.cost_quality_tradeoff = costQualityTradeoff;
    if (allowedModels) body.allowed_models = allowedModels;
  }

  const response = await fetch(`${BACKEND_URL}/openrouter/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || "OpenRouter unavailable");
  }
  return await response.json();
}

export async function getOpenRouterModels() {
  const response = await fetch(`${BACKEND_URL}/openrouter/models`);
  if (!response.ok) throw new Error("Failed to fetch OpenRouter models");
  return await response.json();
}