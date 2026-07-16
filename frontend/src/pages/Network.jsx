import { useState, useEffect, useRef } from "react"
import { networkAPI } from "../services/api"
import { Network as NetworkIcon, Users, Link2 } from "lucide-react"

export default function Network() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState("")
  const canvasRef             = useRef(null)

  const load = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await networkAPI.get({})
      setData(res.data)
    } catch (e) {
      setError(e.response?.data?.error || "Failed to load network")
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!data || !canvasRef.current) return

    const canvas  = canvasRef.current
    const ctx     = canvas.getContext("2d")
    const { nodes, edges } = data

    if (!nodes?.length) return

    canvas.width  = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    const W = canvas.width
    const H = canvas.height

    // Position nodes in circle
    const positioned = nodes.map((n, i) => ({
      ...n,
      x: W/2 + (W/3) * Math.cos((2 * Math.PI * i) / nodes.length),
      y: H/2 + (H/3) * Math.sin((2 * Math.PI * i) / nodes.length)
    }))

    ctx.clearRect(0, 0, W, H)

    // Draw edges
    edges?.forEach(edge => {
      const s = positioned.find(n => n.id === edge.source)
      const t = positioned.find(n => n.id === edge.target)
      if (!s || !t) return
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(t.x, t.y)
      ctx.strokeStyle = "rgba(245,158,11,0.2)"
      ctx.lineWidth   = 1
      ctx.stroke()
    })

    // Draw nodes
    positioned.forEach(n => {
      const r     = 8 + (n.degreeCentrality || 0) * 20
      const color = n.role === "kingpin" ? "#ef4444"
                  : n.role === "broker"  ? "var(--amber-400)"
                  : "#6366f1"

      ctx.beginPath()
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2)
      ctx.fillStyle = color + "40"
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth   = 2
      ctx.stroke()

      ctx.fillStyle = "black"
      ctx.font      = "11px Inter"
      ctx.textAlign = "center"
      ctx.fillText(n.firNumber?.slice(0, 8) || `Case ${n.id}`, n.x, n.y + r + 14)
    })
  }, [data])

  return (
    <div className="slide-up">
      <div style={{ marginBottom: "24px" }}>
        <div style={{ fontSize: "11px", color: "var(--amber-400)", letterSpacing: "2px", textTransform: "uppercase" }}>
          Investigation
        </div>
        <h1 style={{ fontSize: "26px", fontWeight: 700, marginTop: "4px" }}>Case Network Analysis</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginTop: "4px" }}>
          Connected cases by beat area, IPC section, and time proximity
        </p>
      </div>

      {!data && !loading && (
        <div className="glass" style={{ borderRadius: "14px", padding: "40px", textAlign: "center" }}>
          <NetworkIcon size={48} color="var(--amber-400)" style={{ margin: "0 auto 16px" }} />
          <h3 style={{ fontSize: "18px", marginBottom: "12px" }}>Case Connection Network</h3>
          <p style={{ color: "var(--text-secondary)", marginBottom: "24px", fontSize: "14px" }}>
            Discover hidden connections between cases based on location, crime type, and timing
          </p>
          <button onClick={load} style={{
            padding: "12px 28px", borderRadius: "10px", border: "none",
            background: "linear-gradient(135deg, var(--amber-400), #d97706)",
            color: "#0a1628", fontWeight: 700, cursor: "pointer", fontSize: "14px"
          }}>
            Analyze Network
          </button>
        </div>
      )}

      {loading && (
        <div className="glass" style={{ borderRadius: "14px", padding: "40px", textAlign: "center" }}>
          <p style={{ color: "var(--text-secondary)" }}>Analyzing case connections...</p>
        </div>
      )}

      {error && (
        <div style={{
          padding: "16px", borderRadius: "12px",
          background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
          color: "#fca5a5", fontSize: "14px"
        }}>
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Stats */}
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
            gap: "12px", marginBottom: "20px"
          }}>
            {[
              { label: "Cases Analyzed", value: data.stats?.totalCasesAnalyzed },
              { label: "Connected",      value: data.stats?.connectedCases },
              { label: "Connections",    value: data.stats?.totalConnections },
              { label: "Clusters",       value: data.stats?.totalClusters },
            ].map((s, i) => (
              <div key={i} className="glass" style={{ borderRadius: "12px", padding: "16px" }}>
                <div style={{ fontSize: "24px", fontWeight: 700, color: "var(--amber-400)" }}>
                  {s.value ?? 0}
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* Graph */}
          <div className="glass" style={{ borderRadius: "14px", padding: "16px", marginBottom: "16px" }}>
            <canvas ref={canvasRef} style={{ width: "100%", height: "400px", display: "block" }} />
          </div>

          {/* Clusters */}
          {data.clusters?.length > 0 && (
            <div className="glass" style={{ borderRadius: "14px", padding: "20px" }}>
              <h3 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "16px" }}>
                Crime Clusters
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {data.clusters.map((c, i) => (
                  <div key={i} style={{
                    padding: "12px 16px", borderRadius: "10px",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid var(--border)"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: "14px" }}>
                          Cluster #{c.clusterId}
                        </span>
                        <span style={{ fontSize: "12px", color: "var(--text-secondary)", marginLeft: "12px" }}>
                          {c.caseCount} cases
                        </span>
                      </div>
                      <span style={{ fontSize: "12px", color: "var(--amber-400)" }}>
                        {c.possibleMO}
                      </span>
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "6px" }}>
                      Beats: {c.beats?.join(", ") || "—"} · Crimes: {c.crimeTypes?.join(", ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Explanation */}
          {data.explanation && (
            <div className="glass" style={{
              borderRadius: "14px", padding: "16px", marginTop: "16px",
              borderLeft: "3px solid var(--amber-400)"
            }}>
              <div style={{ fontSize: "12px", color: "var(--amber-400)", marginBottom: "8px", fontWeight: 600 }}>
                AI ANALYSIS
              </div>
              <p style={{ fontSize: "14px", color: "var(--text-primary)", lineHeight: 1.6 }}>
                {data.explanation}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}