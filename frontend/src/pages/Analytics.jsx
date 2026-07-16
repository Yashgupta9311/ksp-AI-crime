import { useState, useEffect } from "react"
import { analyticsAPI } from "../services/api"
import { TrendingUp, MapPin, Brain, AlertTriangle } from "lucide-react"
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, BarChart, Bar, CartesianGrid
} from "recharts"
import { MapContainer, TileLayer, Circle, Popup,useMap } from "react-leaflet"


function Tab({ label, active, onClick, icon: Icon }) {
  return (
    <button onClick={onClick} style={{
      display: "flex", alignItems: "center", gap: "8px",
      padding: "10px 18px", borderRadius: "10px", border: "none",
      cursor: "pointer", fontSize: "14px",
      background: active ? "rgba(245,158,11,0.15)" : "transparent",
      color: active ? "var(--amber-400)" : "var(--text-secondary)",
      borderBottom: active ? "2px solid var(--amber-400)" : "2px solid transparent",
      transition: "all 0.2s"
    }}>
      <Icon size={16} />
      {label}
    </button>
  )
}
function ResizeMap() {
  const map = useMap()

  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize()
    }, 100)
  }, [map])

  return null
}

export default function Analytics() {
  const [tab, setTab]               = useState("alerts")
  const [alerts, setAlerts]         = useState([])
  const [trends, setTrends]         = useState([])
  const [trendFilters, setTrendFilters] = useState({ districtId: "", crimeType: "", year: "" })
  const [hotspots, setHotspots]     = useState([])
  const [loading, setLoading]       = useState(false)
  const [aiExplanation, setAiExplanation] = useState("")
  // const [showValidation, setShowValidation] = useState(false)

  useEffect(() => {
    if (tab === "alerts") loadAlerts()
    if (tab === "trends") loadTrends()
    if (tab === "hotspots") loadHotspots()
  }, [tab])

  const loadAlerts = async () => {
    setLoading(true)
    try {
      const res = await analyticsAPI.getAlerts()
      setAlerts(res.data.alerts || [])
    } catch (e) {}
    setLoading(false)
  }



console.log(trendFilters)
const loadTrends = async () => {
  if (!trendFilters.crimeType.trim()) {
    alert("Crime Type is required!")
    return
  }

  setLoading(true)

  try {
    const params = {}

    if (trendFilters.districtId)
      params.districtId = trendFilters.districtId

    params.crimeType = trendFilters.crimeType // ab ye hamesha hoga

    if (trendFilters.year)
      params.year = trendFilters.year

    const res = await analyticsAPI.getTrends(params)
    setTrends(res.data.trends || [])
    console.log(res.data.trends)
  } catch (e) {
    console.error(e)
  }

  setLoading(false)
}

  const loadHotspots = async () => {
    setLoading(true)
    try {
      const res = await analyticsAPI.getHotspots({})
      setHotspots(res.data.hotspots || [])
      setAiExplanation(res.data.explanation || "")
    } catch (e) {}
    setLoading(false)
  }


  const severityColor = {
    critical: "#ef4444", warning: "var(--amber-400)", info: "#6366f1"
  }
//   {showValidation && !trendFilters.crimeType.trim() && (
//   <p
//     style={{
//       color: "#ef4444",
//       fontSize: "12px",
//       marginTop: "4px"
//     }}
//   >
//     Crime Type is required
//   </p>
// )}

  return (

    <div className="slide-up">
      <div style={{ marginBottom: "24px" }}>
        <div style={{ fontSize: "11px", color: "var(--amber-400)", letterSpacing: "2px", textTransform: "uppercase" }}>
          Intelligence
        </div>
        <h1 style={{ fontSize: "26px", fontWeight: 700, marginTop: "4px" }}>Crime Analytics</h1>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "4px", marginBottom: "24px", borderBottom: "1px solid var(--border)" }}>
        <Tab label="Alerts"   active={tab==="alerts"}   onClick={() => setTab("alerts")}   icon={AlertTriangle} />
        <Tab label="Trends"   active={tab==="trends"}   onClick={() => setTab("trends")}   icon={TrendingUp} />
        <Tab label="Hotspots" active={tab==="hotspots"} onClick={() => setTab("hotspots")} icon={MapPin} />
      </div>

      {loading && (
        <div style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Loading...</div>
      )}

      {/* Alerts Tab */}
      {tab === "alerts" && !loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {alerts.length === 0 ? (
            <div className="glass" style={{ borderRadius: "14px", padding: "40px", textAlign: "center" }}>
              <p style={{ color: "var(--text-secondary)" }}>No active alerts</p>
            </div>
          ) : alerts.map((alert, i) => (
            <div key={i} className="glass" style={{
              borderRadius: "12px", padding: "16px 20px",
              borderLeft: `3px solid ${severityColor[alert.severity]}`
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" }}>
                    <span style={{
                      fontSize: "11px", padding: "2px 8px", borderRadius: "4px",
                      background: `${severityColor[alert.severity]}20`,
                      color: severityColor[alert.severity], fontWeight: 700
                    }}>
                      {alert.severity.toUpperCase()}
                    </span>
                    <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                      {alert.type.toUpperCase()}
                    </span>
                  </div>
                  <p style={{ fontSize: "14px", color: "var(--text-primary)", fontWeight: 500 }}>
                    {alert.message}
                  </p>
                  <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    {alert.district} · {alert.crimeType}
                  </p>
                </div>
                {alert.details?.zScore && (
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "24px", fontWeight: 700, color: severityColor[alert.severity] }}>
                      {alert.details.zScore}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>Z-Score</div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Trends Tab */}
     {tab === "trends" && !loading && (
  <div>
    {/* Filters */}
    <div className="glass" style={{
      borderRadius: "14px", padding: "16px 20px",
      marginBottom: "16px",
      display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end"
    }}>
      <div>
        <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginBottom: "6px", textTransform: "uppercase" }}>
          District ID
        </div>
        <input
          value={trendFilters.districtId}
          onChange={e => setTrendFilters({...trendFilters, districtId: e.target.value})}
          placeholder="e.g. 1"
          style={{
            padding: "9px 12px", borderRadius: "8px", width: "120px",
            background: "rgba(255,255,255,0.05)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)", fontSize: "13px", outline: "none"
          }}
        />
      </div>

<div>
  <div
    style={{
      fontSize: "11px",
      color: "var(--text-secondary)",
      marginBottom: "6px",
      textTransform: "uppercase",
      display: "flex",
      alignItems: "center",
      gap: "2px"
    }}
  >
    <span>Crime Type</span>
    <span
      style={{
        color: "#ef4444",
        fontSize: "14px",
        fontWeight: "700"
      }}
    >
      *
    </span>
  </div>

  <input
    value={trendFilters.crimeType}
    onChange={e =>
      setTrendFilters({
        ...trendFilters,
        crimeType: e.target.value
      })
    }
    placeholder="Required (e.g. THEFT)"
    style={{
      padding: "9px 12px",
      borderRadius: "8px",
      width: "180px",
      background: "rgba(255,255,255,0.05)",
      border: "1px solid var(--border)",
      color: "var(--text-primary)",
      fontSize: "13px",
      outline: "none"
    }}
  />
</div>

      <div>
        <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginBottom: "6px", textTransform: "uppercase" }}>
          Year
        </div>
        <input
          value={trendFilters.year}
          onChange={e => setTrendFilters({...trendFilters, year: e.target.value})}
          placeholder="e.g. 2019"
          style={{
            padding: "9px 12px", borderRadius: "8px", width: "120px",
            background: "rgba(255,255,255,0.05)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)", fontSize: "13px", outline: "none"
          }}
        />
      </div>

      <button
        onClick={loadTrends}
        style={{
          padding: "9px 20px", borderRadius: "8px", border: "none",
          background: "linear-gradient(135deg, var(--amber-400), #d97706)",
          color: "#0a1628", fontWeight: 700, cursor: "pointer", fontSize: "13px"
        }}
      >
        Apply Filter
      </button>

      <button
        onClick={() => {
          setTrendFilters({ districtId: "", crimeType: "", year: "" })
          loadTrends()
        }}
        style={{
          padding: "9px 16px", borderRadius: "8px",
          border: "1px solid var(--border)",
          background: "transparent",
          color: "var(--text-secondary)", cursor: "pointer", fontSize: "13px"
        }}
      >
        Reset
      </button>
    </div>

    {/* Graph */}
    <div className="glass" style={{ borderRadius: "14px", padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 600 }}>
          Monthly Crime Trends
        </h3>
        <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {trends.length} data points
        </div>
      </div>

      {trends.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--text-secondary)" }}>
          No data — try different filters
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
data={trends.slice(0, 24).map((t, i) => ({
  ...t,
  monthLabel: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][t.month - 1],
  uniqueKey: `${t.month}-${t.year}-${i}`
}))}
            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.05)"
              vertical={false}
            />
<XAxis
  dataKey="uniqueKey"
  stroke="#475569"
  tick={{ fontSize: 11, fill: "#64748b" }}
  tickLine={false}
  tickFormatter={(value) => {
    return trends[value]?.month
      ? ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][trends[value].month - 1]
      : ""
  }}
/>
            <YAxis
              stroke="#475569"
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => Number(v).toLocaleString()}
            />
<Tooltip
  content={({ active, payload }) => {
    if (!active || !payload?.length) return null

    const data = payload[0].payload
    console.log(payload)
console.log(payload[0].payload)

    const months = [
      "Jan","Feb","Mar","Apr","May","Jun",
      "Jul","Aug","Sep","Oct","Nov","Dec"
    ]

    return (
      <div
        style={{
          background: "#ffffff",
          color: "#0f172a",
          padding: "12px 14px",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
          minWidth: "180px"
        }}
      >
        <div style={{ fontWeight: 700, marginBottom: "8px" }}>
          {months[data.month - 1]} {data.year}
        </div>

        <div><strong>District:</strong> {data.district?.name || data.districtId}</div>
        <div><strong>Crime:</strong> {data.crimeType}</div>
        <div><strong>Cases:</strong> {data.caseCount}</div>
      </div>
    )
  }}
/>
            <Bar
              dataKey="caseCount"
              fill="var(--amber-400)"
              radius={[4, 4, 0, 0]}
              name="Cases"
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  </div>
)}
      {/* Hotspots Tab */}
{tab === "hotspots" && !loading && (
  <div>
    {hotspots.length === 0 ? (
      <div className="glass" style={{ borderRadius: "14px", padding: "40px", textAlign: "center" }}>
        <MapPin size={32} color="var(--text-secondary)" style={{ margin: "0 auto 12px" }} />
        <p style={{ color: "var(--text-secondary)" }}>No hotspots detected</p>
      </div>
    ) : (
      <>
        {/* Map */}
        <div className="glass" style={{ borderRadius: "14px", overflow: "hidden", marginBottom: "16px" }}>
        <MapContainer
  center={[15.3173, 75.7139]}
  zoom={7}
  style={{ height: "450px", width: "100%", background: "#0a1628" }}
  scrollWheelZoom={true}
  zoomAnimation={false} 
  fadeAnimation={false}
><ResizeMap />
  <TileLayer
    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    attribution='&copy; OpenStreetMap'
  />
  {hotspots
    .filter(h => h.center?.lat && h.center?.lng && 
                 h.center.lat !== 0 && h.center.lng !== 0)
    .map((h, i) => (
      <Circle
        key={i}
        center={[parseFloat(h.center.lat), parseFloat(h.center.lng)]}
        radius={2000 + h.riskScore * 200}
        pathOptions={{
          color:       h.severity === "critical" ? "#ef4444"
                     : h.severity === "high"     ? "#f59e0b"
                     : h.severity === "medium"   ? "#6366f1"
                     : "#22c55e",
          fillColor:   h.severity === "critical" ? "#ef4444"
                     : h.severity === "high"     ? "#f59e0b"
                     : h.severity === "medium"   ? "#6366f1"
                     : "#22c55e",
          fillOpacity: 0.3,
          weight:      2
        }}
      >
        <Popup>
          <div style={{ fontSize: "13px", minWidth: "160px" }}>
            <strong style={{ display: "block", marginBottom: "6px" }}>
              {h.district || "Unknown District"}
            </strong>
            <div>Cases: <strong>{h.caseCount}</strong></div>
            <div>Risk Score: <strong>{h.riskScore}</strong></div>
            <div>Severity: <strong>{h.severity?.toUpperCase()}</strong></div>
            <div style={{ marginTop: "6px", color: "#666", fontSize: "12px" }}>
              {h.crimeTypes?.join(", ")}
            </div>
          </div>
        </Popup>
      </Circle>
    ))
  }
</MapContainer>
        </div>
        {/* AI Explanation */}
{aiExplanation && (
  <div
    className="glass"
    style={{
      borderRadius: "14px",
      padding: "18px 20px",
      marginBottom: "16px",
      border: "1px solid rgba(245,158,11,0.18)" // light amber border
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        marginBottom: "10px"
      }}
    >
      <Brain size={18} color="var(--amber-400)" />
      <h3
        style={{
          margin: 0,
          fontSize: "16px",
          fontWeight: 600,
          color: "var(--text-primary)"
        }}
      >
        AI Hotspot Analysis
      </h3>
    </div>

    <p
      style={{
        margin: 0,
        color: "var(--text-secondary)",
        lineHeight: 1.7,
        fontSize: "14px"
      }}
    >
      {aiExplanation}
    </p>
  </div>
)}

        {/* Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" ,justifyContent:"center"}}>
          {hotspots.map((h, i) => (
            <div key={i} className="glass" style={{
              borderRadius: "12px", padding: "16px 20px",
              borderLeft: `3px solid ${
                h.severity === "critical" ? "#ef4444" :
                h.severity === "high"     ? "var(--amber-400)" :
                h.severity === "medium"   ? "#6366f1" : "#22c55e"
              }`
            }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: "6px" }}>
                    Cluster #{i+1} — {h.district || "Unknown"}
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                    {h.caseCount} cases · {h.crimeTypes?.join(", ")}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    📍 {h.center?.lat?.toFixed(4)}, {h.center?.lng?.toFixed(4)}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "28px", fontWeight: 700, color: "var(--amber-400)" }}>
                    {h.riskScore}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>Risk Score</div>
                  <div style={{
                    fontSize: "11px", marginTop: "4px", padding: "2px 8px",
                    borderRadius: "4px", display: "inline-block",
                    background: h.severity === "critical" ? "rgba(239,68,68,0.2)" : "rgba(245,158,11,0.2)",
                    color: h.severity === "critical" ? "#fca5a5" : "var(--amber-400)"
                  }}>
                    {h.severity?.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </>
    )}
  </div>
  
)}

    </div>
  )
}