import { useState } from "react"
import { useAuth } from "../context/AuthContext"
import { useNavigate } from "react-router-dom"
import { Shield, Eye, EyeOff, AlertCircle } from "lucide-react"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  // State mein error type bhi rakho
  const [error, setError] = useState({ message: "", type: "error" })

  const handleSubmit = async (e) => {
    e.preventDefault()
  
    setLoading(true)
try {
  const data = await login(email, password)
  // console.log("Login success:", data)
  navigate("/")
} catch (err) {

  const msg = err.response?.data?.error || "Login failed"
 
  setError({ message: msg, type: "error" })
} finally {
  setLoading(false)
}
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--navy-950)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px"
    }}>
      {/* Background grid */}
      <div style={{
        position: "fixed", inset: 0, opacity: 0.03,
        backgroundImage: "linear-gradient(var(--amber-400) 1px, transparent 1px), linear-gradient(90deg, var(--amber-400) 1px, transparent 1px)",
        backgroundSize: "40px 40px", pointerEvents: "none"
      }} />

      <div style={{ width: "100%", maxWidth: "420px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div style={{
            width: "64px", height: "64px", borderRadius: "16px",
            background: "linear-gradient(135deg, var(--amber-400), #d97706)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 20px"
          }}>
            <Shield size={32} color="#0a1628" />
          </div>
          <div style={{
            fontSize: "11px", letterSpacing: "3px", fontWeight: 700,
            color: "var(--amber-400)", textTransform: "uppercase",
            marginBottom: "8px"
          }}>
            Karnataka State Police
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--text-primary)" }}>
            SCRB Intelligence Platform
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginTop: "8px" }}>
            Authorized personnel only
          </p>
        </div>

        {/* Form */}
        <div className="glass" style={{ borderRadius: "16px", padding: "32px" }}>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "20px" }}>
              <label style={{
                display: "block", fontSize: "12px", fontWeight: 600,
                color: "var(--text-secondary)", marginBottom: "8px",
                letterSpacing: "1px", textTransform: "uppercase"
              }}>
                Official Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => {
                  setEmail(e.target.value)
                  setError({ message: "", type: "error" })
                }}
                placeholder="officer@ksp.gov.in"
                required
                style={{
                  width: "100%", padding: "12px 16px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px", color: "var(--text-primary)",
                  fontSize: "14px", outline: "none",
                  transition: "border-color 0.2s"
                }}
                onFocus={e => e.target.style.borderColor = "var(--amber-400)"}
                onBlur={e => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            <div style={{ marginBottom: "24px" }}>
              <label style={{
                display: "block", fontSize: "12px", fontWeight: 600,
                color: "var(--text-secondary)", marginBottom: "8px",
                letterSpacing: "1px", textTransform: "uppercase"
              }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value)
                    setError({ message: "", type: "error" })  
                  }}
                  placeholder="••••••••"
                  required
                  style={{
                    width: "100%", padding: "12px 44px 12px 16px",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid var(--border)",
                    borderRadius: "10px", color: "var(--text-primary)",
                    fontSize: "14px", outline: "none"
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

            {error.message && (
              <div style={{
                display: "flex", alignItems: "flex-start", gap: "10px",
                padding: "14px 16px", borderRadius: "10px",
                background: error.type === "locked"
                  ? "rgba(245,158,11,0.1)"
                  : "rgba(239,68,68,0.1)",
                border: `1px solid ${error.type === "locked"
                  ? "rgba(245,158,11,0.3)"
                  : "rgba(239,68,68,0.3)"}`,
                marginBottom: "20px"
              }}>
                <AlertCircle
                  size={18}
                  color={error.type === "locked" ? "var(--amber-400)" : "#ef4444"}
                  style={{ flexShrink: 0, marginTop: "1px" }}
                />
                <div>
                  <div style={{
                    fontSize: "13px", fontWeight: 600,
                    color: error.type === "locked" ? "var(--amber-400)" : "#fca5a5",
                    marginBottom: "2px"
                  }}>
                    {error.type === "locked" ? "Account Locked" : "Authentication Failed"}
                  </div>
                  <div style={{
                    fontSize: "13px",
                    color: error.type === "locked" ? "#fcd34d" : "#fca5a5"
                  }}>
                    {error.message}
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%", padding: "14px",
                background: loading
                  ? "rgba(245,158,11,0.5)"
                  : "linear-gradient(135deg, var(--amber-400), #d97706)",
                border: "none", borderRadius: "10px",
                color: "#0a1628", fontWeight: 700,
                fontSize: "15px", cursor: loading ? "not-allowed" : "pointer",
                transition: "opacity 0.2s"
              }}
            >
              {loading ? "Authenticating..." : "Sign In"}
            </button>
          </form>
        </div>

        <p style={{
          textAlign: "center", marginTop: "24px",
          fontSize: "12px", color: "var(--text-secondary)"
        }}>
          Secure access — All sessions are monitored and logged
        </p>
      </div>
    </div>
  )
}