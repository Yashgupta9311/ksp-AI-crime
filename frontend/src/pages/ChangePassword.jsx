import { useState } from "react"
import { useAuth } from "../context/AuthContext"
import { useNavigate } from "react-router-dom"
import { authAPI } from "../services/api"
import { Shield, Lock, Eye, EyeOff } from "lucide-react"

export default function ChangePassword() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    if (password.length < 6) return setError("Password must be at least 6 characters")
    if (password !== confirm) return setError("Passwords do not match")

    setLoading(true)
    try {
      const res = await authAPI.changePassword(password)
      // console.log("Change password response:", res.data)  // debug

      // Success — update context
      updateUser({ mustChangePassword: false })
      localStorage.setItem("mustChangePassword", "false")

      // Small delay taki context update ho
      setTimeout(() => {
        navigate("/", { replace: true })
      }, 100)

    } catch (err) {
      // console.log("Change password error:", err)  // debug
      // console.log("Error response:", err.response?.data)

      setError(err.response?.data?.error || "Failed to change password. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: "100vh", background: "var(--navy-950)",
      display: "flex", alignItems: "center",
      justifyContent: "center", padding: "24px"
    }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>

        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{
            width: "64px", height: "64px", borderRadius: "16px",
            background: "linear-gradient(135deg, var(--amber-400), #d97706)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px"
          }}>
            <Lock size={28} color="#0a1628" />
          </div>
          <h1 style={{ fontSize: "22px", fontWeight: 700 }}>
            Set New Password
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginTop: "8px" }}>
            Your default password is your badge number. Set a secure password to continue.
          </p>
        </div>

        <div className="glass" style={{ borderRadius: "16px", padding: "28px" }}>

          {/* Badge reminder */}
          <div style={{
            padding: "12px 14px", borderRadius: "10px", marginBottom: "20px",
            background: "rgba(245,158,11,0.1)",
            border: "1px solid rgba(245,158,11,0.3)",
            fontSize: "13px", color: "var(--amber-400)"
          }}>
            Welcome, {user?.name}. Please set your secure password.
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "18px" }}>
              <label style={{
                display: "block", fontSize: "12px",
                color: "var(--text-secondary)", marginBottom: "8px",
                textTransform: "uppercase", letterSpacing: "1px"
              }}>
                New Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  style={{
                    width: "100%", padding: "12px 44px 12px 14px",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid var(--border)", borderRadius: "10px",
                    color: "var(--text-primary)", fontSize: "14px", outline: "none"
                  }}
                  onFocus={e => e.target.style.borderColor = "var(--amber-400)"}
                  onBlur={e => e.target.style.borderColor = "var(--border)"}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute", right: "12px", top: "50%",
                    transform: "translateY(-50%)", background: "none",
                    border: "none", cursor: "pointer",
                    color: "var(--text-secondary)"
                  }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ marginBottom: "24px" }}>
              <label style={{
                display: "block", fontSize: "12px",
                color: "var(--text-secondary)", marginBottom: "8px",
                textTransform: "uppercase", letterSpacing: "1px"
              }}>
                Confirm Password
              </label>
              <input
                type="password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                required
                style={{
                  width: "100%", padding: "12px 14px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid var(--border)", borderRadius: "10px",
                  color: "var(--text-primary)", fontSize: "14px", outline: "none"
                }}
                onFocus={e => e.target.style.borderColor = "var(--amber-400)"}
                onBlur={e => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            {/* Password strength */}
            {password.length > 0 && (
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", gap: "4px", marginBottom: "4px" }}>
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{
                      flex: 1, height: "3px", borderRadius: "2px",
                      background: password.length >= i * 3
                        ? i <= 1 ? "#ef4444"
                          : i <= 2 ? "var(--amber-400)"
                            : "#22c55e"
                        : "rgba(255,255,255,0.1)"
                    }} />
                  ))}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {password.length < 6 ? "Too short" :
                    password.length < 10 ? "Moderate" : "Strong"}
                </div>
              </div>
            )}

            {error && (
              <div style={{
                padding: "12px 14px", borderRadius: "10px", marginBottom: "16px",
                background: "rgba(239,68,68,0.1)",
                border: "1px solid rgba(239,68,68,0.3)",
                color: "#fca5a5", fontSize: "13px"
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%", padding: "13px",
                background: loading
                  ? "rgba(245,158,11,0.5)"
                  : "linear-gradient(135deg, var(--amber-400), #d97706)",
                border: "none", borderRadius: "10px",
                color: "#0a1628", fontWeight: 700,
                fontSize: "15px", cursor: loading ? "not-allowed" : "pointer"
              }}
            >
              {loading ? "Saving..." : "Set Password & Continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}