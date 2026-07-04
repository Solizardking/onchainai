
// Uses relative path /api so Vite proxy works in dev, same-origin in production
const BACKEND_URL = "/api";

export async function sendChatMessage(message, history = []) {
  const response = await fetch(`${BACKEND_URL}/ai/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message, history }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to reach AI router");
  }

  return await response.json();
}

export async function getRouterStatus() {
  const response = await fetch(`${BACKEND_URL}/ai/router/status`);
  if (!response.ok) {
    throw new Error("Failed to fetch router status");
  }
  return await response.json();
}
