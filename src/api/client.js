const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8001/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Request failed");
  }

  return res.json();
}

export const api = {
  health: () => request("/health"),
  getProfiles: () => request("/profiles"),
  createProfile: (payload) => request("/profiles", { method: "POST", body: JSON.stringify(payload) }),
  activateProfile: (profileId) => request(`/profiles/${profileId}/activate`, { method: "POST" }),
  getRules: () => request("/rules"),
  createRule: (payload) => request("/rules", { method: "POST", body: JSON.stringify(payload) }),
  toggleRule: (ruleId) => request(`/rules/${ruleId}/toggle`, { method: "PATCH" }),
  getDevices: () => request("/devices"),
  toggleDevice: (deviceId) => request(`/devices/${deviceId}/connectivity`, { method: "PATCH" }),
  evaluate: (context) => request("/evaluate", { method: "POST", body: JSON.stringify({ context }) }),
  getLogs: () => request("/logs"),
  getStats: () => request("/stats"),
};
