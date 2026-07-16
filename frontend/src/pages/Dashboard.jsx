import { useState, useEffect } from "react"
import { useAuth } from "../context/AuthContext"
import { analyticsAPI, casesAPI } from "../services/api"
import { AlertTriangle, TrendingUp, FileText, MapPin, Activity } from "lucide-react"

function StatCard({ label, value, sub, color = "var(--amber-400)", icon: Icon }) {
  return (
    <div className="glass" style={{ borderRadius: "14px", padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)", letterSpacing: "1px", textTransform: "uppercase" }}>
            {label}
          </div>
          <div style={{ fontSize: "32px", fontWeight: 700, color, marginTop: "8px", lineHeight: 1 }}>
            {value}
          </div>
          {sub && <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "6px" }}>{sub}</div>}
        </div>
        {Icon && (
          <div style={{
            width: "40px", height: "40px", borderRadius: "10px",
            background: `${color}18`,
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <Icon size={20} color={color} />
          </div>
        )}
      </div>
    </div>
  )
}

function AlertCard({ alert }) {
  const colors = {
    critical: { bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.3)", text: "#fca5a5" },
    warning:  { bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.3)", text: "var(--amber-400)" },
    info:     { bg: "rgba(99,102,241,0.1)", border: "rgba(99,102,241,0.3)", text: "#a5b4fc" },
  }
  const c = colors[alert.severity] || colors.info

  return (
    <div style={{
      padding: "14px 16px", borderRadius: "10px",
      background: c.bg, border: `1px solid ${c.border}`,
      marginBottom: "8px"
    }}>
      <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
        <AlertTriangle size={16} color={c.text} style={{ marginTop: "2px", flexShrink: 0 }} />
        <div>
          <div style={{ fontSize: "13px", color: c.text, fontWeight: 600 }}>
            {alert.severity.toUpperCase()} — {alert.crimeType}
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
            {alert.message}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>
            {alert.district}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user }          = useAuth()
  const [alerts, setAlerts]   = useState([])
  const [totalCases, setTotal] = useState(0)
  const [loading, setLoading]  = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const casesRes = await casesAPI.getAll({ limit: 1 })
        setTotal(casesRes.data.total || 0)

        if (user?.role !== "inspector") {
          const alertsRes = await analyticsAPI.getAlerts()
          setAlerts(alertsRes.data.alerts || [])
        }
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  const critical = alerts.filter(a => a.severity === "critical").length
  const warnings = alerts.filter(a => a.severity === "warning").length

  return (
    <div className="slide-up">
      {/* Header */}
      <div style={{ marginBottom: "28px" }}>
        <div style={{ fontSize: "11px", color: "var(--amber-400)", letterSpacing: "2px", textTransform: "uppercase" }}>
          Overview
        </div>
        <h1 style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px" }}>
          Welcome back, {user?.name?.split(" ")[0]}
        </h1>
        <p style={{ color: "var(--text-secondary)", marginTop: "4px" }}>
          {user?.role === "scrb_admin" ? "Karnataka State Crime Intelligence Dashboard" :
           user?.role === "sp" ? "District Crime Intelligence Dashboard" :
           "Station Crime Dashboard"}
        </p>
      </div>

      {/* Stats */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "16px", marginBottom: "28px"
      }}>
        <StatCard label="Total Cases" value={totalCases} sub="In your scope" icon={FileText} />
        <StatCard label="Critical Alerts" value={critical} sub="Require immediate action" color="var(--red-alert)" icon={AlertTriangle} />
        <StatCard label="Warnings" value={warnings} sub="Monitor closely" color="var(--amber-400)" icon={TrendingUp} />
        <StatCard label="Active Hotspots" value="—" sub="Run hotspot analysis" color="var(--green-safe)" icon={MapPin} />
      </div>

      {/* Alerts */}
      {user?.role !== "inspector" && (
        <div className="glass" style={{ borderRadius: "14px", padding: "20px" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: "8px",
            marginBottom: "16px"
          }}>
            <Activity size={18} color="var(--amber-400)" />
            <h2 style={{ fontSize: "16px", fontWeight: 600 }}>
              Live Intelligence Alerts
            </h2>
            <div style={{
              marginLeft: "auto", fontSize: "12px",
              color: "var(--text-secondary)"
            }}>
              {alerts.length} total
            </div>
          </div>

          {loading ? (
            <div style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
              Loading alerts...
            </div>
          ) : alerts.length === 0 ? (
            <div style={{
              padding: "40px", textAlign: "center",
              color: "var(--text-secondary)", fontSize: "14px"
            }}>
              No active alerts — all metrics within normal range
            </div>
          ) : (
            <div style={{ maxHeight: "400px", overflowY: "auto" }}>
              {alerts.map((alert, i) => (
                <AlertCard key={i} alert={alert} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}