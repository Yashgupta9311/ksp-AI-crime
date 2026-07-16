import { useState, useEffect } from "react"
import { useAuth } from "../context/AuthContext"
import { authAPI, casesAPI } from "../services/api"
import { UserPlus, Check } from "lucide-react"
import api from "../services/api"

const RANK_TO_ROLE = {
  "DGP/IGP":    "scrb_admin",
  "SP/DCP":     "sp",
  "Addl. SP":   "sp",
  "DySP/ASP":   "sp",
  "PI/CPI":     "inspector",
  "PSI":        "inspector",
  "ASI":        "inspector",
}

export default function CreateUser() {
  const { user }              = useAuth()
  const [form, setForm]       = useState({
    name: "", email: "", badgeNumber: "",
    rank: "PI/CPI", stationId: "", districtId: ""
  })
  const [stations, setStations]   = useState([])
  const [districts, setDistricts] = useState([])
  const [success, setSuccess]     = useState("")
  const [error, setError]         = useState("")
  const [loading, setLoading]     = useState(false)

useEffect(() => {
  api.get("/cases/districts").then(r => setDistricts(r.data)).catch(() => {})
  api.get("/cases/stations").then(r => setStations(r.data)).catch(() => {})
}, [])

  const role = RANK_TO_ROLE[form.rank] || "inspector"

  // SP sirf inspector bana sakta hai
  const allowedRanks = user?.role === "sp"
    ? ["PI/CPI", "PSI", "ASI"]
    : Object.keys(RANK_TO_ROLE)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)

    try {
      await authAPI.createUser({
        name:        form.name,
        email:       form.email,
        badgeNumber: form.badgeNumber,
        role,
        stationId:   role === "inspector" ? parseInt(form.stationId) : null,
        districtId:  role === "sp"        ? parseInt(form.districtId) : null,
      })
      setSuccess(`Account created — Default password is badge number: ${form.badgeNumber}`)
      setForm({ name: "", email: "", badgeNumber: "", rank: "PI/CPI", stationId: "", districtId: "" })
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create user")
    }
    setLoading(false)
  }

  return (
    <div className="slide-up" style={{ maxWidth: "560px" }}>
      <div style={{ marginBottom: "28px" }}>
        <div style={{ fontSize: "11px", color: "var(--amber-400)", letterSpacing: "2px", textTransform: "uppercase" }}>
          User Management
        </div>
        <h1 style={{ fontSize: "26px", fontWeight: 700, marginTop: "4px" }}>Create Officer Account</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginTop: "4px" }}>
          Default password = Badge Number (officer must change on first login)
        </p>
      </div>

      <div className="glass" style={{ borderRadius: "16px", padding: "28px" }}>
        <form onSubmit={handleSubmit}>

          {/* Name */}
          <div style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Full Name
            </label>
            <input
              value={form.name}
              onChange={e => setForm({...form, name: e.target.value})}
              placeholder="Inspector Ravi Kumar"
              required
              style={{
                width: "100%", padding: "11px 14px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid var(--border)", borderRadius: "10px",
                color: "var(--text-primary)", fontSize: "14px", outline: "none"
              }}
            />
          </div>

          {/* Email */}
          <div style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Official Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm({...form, email: e.target.value})}
              placeholder="officer@ksp.gov.in"
              required
              style={{
                width: "100%", padding: "11px 14px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid var(--border)", borderRadius: "10px",
                color: "var(--text-primary)", fontSize: "14px", outline: "none"
              }}
            />
          </div>

          {/* Badge Number */}
          <div style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Badge Number
            </label>
            <input
              value={form.badgeNumber}
              onChange={e => setForm({...form, badgeNumber: e.target.value})}
              placeholder="KSP-BLR-001"
              required
              style={{
                width: "100%", padding: "11px 14px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid var(--border)", borderRadius: "10px",
                color: "var(--text-primary)", fontSize: "14px", outline: "none"
              }}
            />
          </div>

          {/* Rank */}
          <div style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Rank
            </label>
            <select
              value={form.rank}
              onChange={e => setForm({...form, rank: e.target.value})}
              style={{
                width: "100%", padding: "11px 14px",
                background: "var(--navy-800)",
                border: "1px solid var(--border)", borderRadius: "10px",
                color: "var(--text-primary)", fontSize: "14px", outline: "none"
              }}
            >
              {allowedRanks.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <div style={{ fontSize: "12px", color: "var(--amber-400)", marginTop: "6px" }}>
              System Role: {role.replace("_", " ").toUpperCase()}
            </div>
          </div>

          {/* Station — inspector ke liye */}
          {role === "inspector" && (
            <div style={{ marginBottom: "18px" }}>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
                Assigned Station
              </label>
              <select
                value={form.stationId}
                onChange={e => setForm({...form, stationId: e.target.value})}
                required
                style={{
                  width: "100%", padding: "11px 14px",
                  background: "var(--navy-800)",
                  border: "1px solid var(--border)", borderRadius: "10px",
                  color: "var(--text-primary)", fontSize: "14px", outline: "none"
                }}
              >
                <option value="">Select Station</option>
                {stations.map(s => (
                  <option key={s.id} value={s.id}>{s.name} — {s.stationCode}</option>
                ))}
              </select>
            </div>
          )}

          {/* District — SP ke liye */}
          {role === "sp" && (
            <div style={{ marginBottom: "18px" }}>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
                Assigned District
              </label>
              <select
                value={form.districtId}
                onChange={e => setForm({...form, districtId: e.target.value})}
                required
                style={{
                  width: "100%", padding: "11px 14px",
                  background: "var(--navy-800)",
                  border: "1px solid var(--border)", borderRadius: "10px",
                  color: "var(--text-primary)", fontSize: "14px", outline: "none"
                }}
              >
                <option value="">Select District</option>
                {districts.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          )}

          {error && (
            <div style={{
              padding: "12px 14px", borderRadius: "10px", marginBottom: "16px",
              background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
              color: "#fca5a5", fontSize: "13px"
            }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{
              padding: "12px 14px", borderRadius: "10px", marginBottom: "16px",
              background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
              color: "#011207db", fontSize: "13px",
              display: "flex", alignItems: "center", gap: "8px"
            }}>
              <Check size={16} /> {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%", padding: "13px",
              background: "linear-gradient(135deg, var(--amber-400), #d97706)",
              border: "none", borderRadius: "10px",
              color: "#0a1628", fontWeight: 700,
              fontSize: "15px", cursor: loading ? "not-allowed" : "pointer"
            }}
          >
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  )
}