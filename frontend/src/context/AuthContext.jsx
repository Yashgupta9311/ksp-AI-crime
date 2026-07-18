import { createContext, useContext, useState, useEffect } from "react"
import { authAPI } from "../services/api"

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const role = localStorage.getItem("role")
    const name = localStorage.getItem("name")
    const mustChangePassword = localStorage.getItem("mustChangePassword") === "true"
    if (role) setUser({ role, name, mustChangePassword })
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    const res = await authAPI.login(email, password)
    const { role, name, mustChangePassword } = res.data
    localStorage.setItem("role", role)
    localStorage.setItem("name", name)
    localStorage.setItem("mustChangePassword", String(mustChangePassword))
    setUser({ role, name, mustChangePassword })
    return res.data
  }

  const logout = () => {
    localStorage.clear()
    setUser(null)
  }

  const updateUser = (updates) => {
    const updated = { ...user, ...updates }
    localStorage.setItem("mustChangePassword", String(updated.mustChangePassword))
    setUser(updated)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)