const API_BASE_URL = (process.env.REACT_APP_API_URL || "http://localhost:5000").replace(/\/$/, "");

async function request(path, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Impossible de joindre PitchCraft. Vérifie que le serveur backend est démarré.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "La requête a échoué.");
  return data;
}

export async function generatePitch(project) {
  return request("/api/generate", project);
}

export async function generatePresentation(project, speech, theme) {
  return request("/api/presentations", { project, speech, theme });
}

export function getDownloadUrl(path) {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
