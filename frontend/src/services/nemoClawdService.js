/* Nemo Clawd — Solana-native AI model frontend service */
// Uses relative path /api so Vite proxy works in dev, same-origin in production
import { attachLocalEvidence } from "../lib/inferenceReceipt.mjs";
const BACKEND_URL = "/api";

export async function getNemoClawdStatus() {
  const response = await fetch(`${BACKEND_URL}/nemo-clawd/status`);
  if (!response.ok) {
    throw new Error("Failed to fetch Nemo Clawd status");
  }
  return await response.json();
}

export async function chatWithNemoClawd(message, history = [], model = null, systemPrompt = null, capture = null) {
  const body = { message, history };
  if (model) body.model = model;
  if (systemPrompt) body.system_prompt = systemPrompt;

  const serialized = JSON.stringify(body);
  const response = await fetch(`${BACKEND_URL}/nemo-clawd/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: serialized,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Nemo Clawd unavailable");
  }

  return attachLocalEvidence(await response.json(), "/api/nemo-clawd/chat", serialized, capture);
}

export async function switchNemoClawdModel(model) {
  const response = await fetch(`${BACKEND_URL}/nemo-clawd/switch-model`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to switch model");
  }

  return await response.json();
}

export async function getNemoClawdDatasets() {
  const response = await fetch(`${BACKEND_URL}/nemo-clawd/datasets`);
  if (!response.ok) {
    throw new Error("Failed to fetch Nemo Clawd datasets");
  }
  return await response.json();
}

export async function getNemoClawdTrainingInfo() {
  const response = await fetch(`${BACKEND_URL}/nemo-clawd/training-info`);
  if (!response.ok) {
    throw new Error("Failed to fetch training info");
  }
  return await response.json();
}