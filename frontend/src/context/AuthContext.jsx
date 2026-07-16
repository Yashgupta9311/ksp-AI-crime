import { createContext, useContext, useState, useEffect } from "react"
import { authAPI } from "../services/api"

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    const role  = localStorage.getItem("role")
    const name  = localStorage.getItem("name")
    if (token) setUser({ token, role, name })
    setLoading(false)
  }, [])

const login = async (email, password) => {
  const res = await authAPI.login(email, password)
  const { token, role, name, mustChangePassword } = res.data
  localStorage.setItem("token", token)
  localStorage.setItem("role", role)
  localStorage.setItem("name", name)
  localStorage.setItem("mustChangePassword", String(mustChangePassword))
  setUser({ token, role, name, mustChangePassword })
  return res.data
}

  const logout = () => {
    localStorage.clear()
    setUser(null)
  }
  const updateUser = (updates) => {
  const updated = { ...user, ...updates }
  localStorage.setItem("mustChangePassword", updated.mustChangePassword)
  setUser(updated)
}

  return (
    <AuthContext.Provider value={{ user, login, logout, loading , updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)