const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody.error || `Error HTTP ${response.status}`;
    throw new Error(message);
  }

  return response.json();
}

export function createUser(name) {
  return apiRequest("/users", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function getLessons() {
  return apiRequest("/lessons");
}

export function getLessonChallenges(lessonId) {
  return apiRequest(`/lessons/${lessonId}/challenges`);
}

export function sendAttempt(payload) {
  return apiRequest("/attempts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getUserProgress(userId) {
  return apiRequest(`/users/${userId}/progress`);
}

// Laberinto (maze)
export function getMazeProgress(userId) {
  return apiRequest(`/game/maze/progress/${userId}`);
}

export function saveMazeProgress(payload) {
  return apiRequest("/game/maze/progress", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
