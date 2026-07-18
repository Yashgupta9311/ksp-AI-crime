import axios from "axios"

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  withCredentials: true,
  headers: { "Content-Type": "text/plain" }
})

api.interceptors.request.use(config => {
  if (config.data && typeof config.data === "object") {
    config.data = JSON.stringify(config.data)
  }
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login"
      }
    }
    return Promise.reject(err)
  }
)

export const authAPI = {
  login:          (email, password) => api.post("/auth/login", { email, password }),
  createUser:     (data) => api.post("/auth/create-user", data),
  changePassword: (newPassword) => api.post("/auth/change-password", { newPassword }),
}

export const chatAPI = {
  send: (question, sessionId) => api.post("/chat", { question, sessionId }),
  clearHistory: (sessionId) => api.post(`/chat/history/${sessionId}/clear`),
}

export const casesAPI = {
  getAll:  (params) => api.get("/cases", { params }),
  getStats: () => api.get("/cases/stats"),
}

export const analyticsAPI = {
  getTrends:       (params) => api.get("/analytics/trends", { params }),
  getAlerts:       () => api.get("/analytics/alerts"),
  getIntelligence: (districtId, crimeType) =>
    api.get("/analytics/intelligence", { params: { districtId, crimeType } }),
  getHotspots:     (params) => api.get("/analytics/hotspots", { params }),
}

export const networkAPI = {
  get: (params) => api.get("/network", { params }),
}

export const exportAPI = {
  pdf: (messages, officerName) =>
    api.post("/export/pdf", { messages, officerName }, { responseType: "blob" }),
}

export default api