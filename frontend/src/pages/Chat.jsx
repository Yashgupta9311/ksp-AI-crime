import { useState, useRef, useEffect } from "react"
import { useAuth } from "../context/AuthContext"
import { chatAPI, exportAPI } from "../services/api"
import {
  Send, Mic, MicOff, Download, Trash2,
  Bot, User, Code, Database, ChevronDown
} from "lucide-react"
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts"

const SESSION_ID = `session_${Date.now()}`

function TypingIndicator() {
  return (
    <div style={{ display: "flex", gap: "6px", padding: "8px 0", alignItems: "center" }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: "8px", height: "8px", borderRadius: "50%",
          background: "var(--amber-400)",
          animation: `pulse-dot 1.2s ${i * 0.2}s infinite`
        }} />
      ))}
      <span style={{ fontSize: "12px", color: "var(--text-secondary)", marginLeft: "8px" }}>
        Analyzing...
      </span>
    </div>
  )
}

function SQLPanel({ sql, show, onToggle }) {
  return (
    <div style={{ marginTop: "10px" }}>
      <button
        onClick={onToggle}
        style={{
          display: "flex", alignItems: "center", gap: "6px",
          background: "none", border: "none", cursor: "pointer",
          color: "var(--text-secondary)", fontSize: "12px", padding: 0
        }}
      >
        <Code size={12} />
        {show ? "Hide" : "Show"} SQL Query
        <ChevronDown size={12} style={{ transform: show ? "rotate(180deg)" : "none", transition: "0.2s" }} />
      </button>
      {show && (
        <pre style={{
          marginTop: "8px", padding: "12px",
          background: "rgba(0,0,0,0.4)", borderRadius: "8px",
          fontSize: "11px", color: "#34d399",
          fontFamily: "monospace", overflowX: "auto",
          border: "1px solid rgba(52,211,153,0.2)"
        }}>
          {sql}
        </pre>
      )}
    </div>
  )
}

function VizBlock({ vizType, data }) {
  if (!data || data.length === 0) return null

  const keys = Object.keys(data[0] || {}).filter(k => k !== "month" && k !== "year" && k !== "district")
  const numKey = keys.find(k => typeof data[0][k] === "number" || !isNaN(Number(data[0][k])))

  if (vizType === "trend" && numKey) {
    return (
      <div style={{ marginTop: "12px", height: "180px" }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <XAxis dataKey="month" stroke="#475569" tick={{ fontSize: 11 }} />
            <YAxis stroke="#475569" tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                background: "var(--navy-800)",
                border: "1px solid var(--border)",
                borderRadius: "8px", fontSize: "12px"
              }}
            />
            <Line
              type="monotone" dataKey={numKey}
              stroke="var(--amber-400)" strokeWidth={2}
              dot={{ fill: "var(--amber-400)", r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )
  }

 if (vizType === "table" || data.length > 2) {
  const cols = Object.keys(data[0] || {}).slice(0, 5)
  return (
    <div style={{ marginTop: "12px", borderRadius: "10px", overflow: "hidden", border: "1px solid var(--border)" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.05)" }}>
              {cols.map(col => (
                <th key={col} style={{
                  padding: "10px 12px", textAlign: "left",
                  color: "var(--text-secondary)", fontWeight: 600,
                  fontSize: "11px", textTransform: "uppercase",
                  letterSpacing: "0.5px", whiteSpace: "nowrap",
                  borderBottom: "1px solid var(--border)"
                }}>
                  {col.replace(/_/g, " ")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 8).map((row, i) => (
              <tr key={i} style={{
                borderTop: "1px solid rgba(255,255,255,0.04)",
                background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)"
              }}>
                {cols.map(col => {
                  const val = row[col]
                  const isNum = typeof val === "number" || (!isNaN(Number(val)) && val !== null && val !== "")
                  return (
                    <td key={col} style={{
                      padding: "9px 12px",
                      color: isNum ? "var(--amber-400)" : "var(--text-primary)",
                      fontWeight: isNum ? 600 : 400,
                      maxWidth: "200px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap"
                    }}
                      title={String(val ?? "")}
                    >
                      {isNum
                        ? Number(val).toLocaleString()
                        : String(val ?? "—").slice(0, 35)}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.length > 8 && (
        <div style={{
          padding: "8px 12px", fontSize: "11px",
          color: "var(--text-secondary)",
          background: "rgba(255,255,255,0.02)",
          borderTop: "1px solid var(--border)"
        }}>
          Showing 8 of {data.length} records — ask for specific filters to narrow results
        </div>
      )}
    </div>
  )
}

  return null
}

function Message({ msg }) {
  const [showSQL, setShowSQL] = useState(false)
  const isUser = msg.role === "user"

  return (
    <div className="slide-up" style={{
      display: "flex", gap: "12px",
      flexDirection: isUser ? "row-reverse" : "row",
      marginBottom: "20px"
    }}>
      {/* Avatar */}
      <div style={{
        width: "36px", height: "36px", borderRadius: "10px", flexShrink: 0,
        background: isUser
          ? "linear-gradient(135deg, var(--amber-400), #d97706)"
          : "var(--navy-700)",
        display: "flex", alignItems: "center", justifyContent: "center"
      }}>
        {isUser
          ? <User size={18} color="#0a1628" />
          : <Bot size={18} color="var(--amber-400)" />
        }
      </div>

      {/* Bubble */}
      <div style={{ maxWidth: "75%", minWidth: "120px" }}>
        <div style={{
          padding: "14px 16px",
          background: isUser ? "var(--navy-700)" : "var(--navy-800)",
          borderRadius: isUser ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
          border: "1px solid var(--border)"
        }}>
          <p style={{ fontSize: "14px", lineHeight: 1.6, color: "var(--text-primary)" }}>
            {msg.content}
          </p>

          {msg.vizType && msg.vizType !== "simple" && (
            <VizBlock vizType={msg.vizType} data={msg.data} />
          )}

          {msg.sql && (
            <SQLPanel sql={msg.sql} show={showSQL} onToggle={() => setShowSQL(!showSQL)} />
          )}

          {msg.resultCount !== undefined && (
            <div style={{
              marginTop: "8px", display: "flex", alignItems: "center", gap: "6px",
              fontSize: "11px", color: "var(--text-secondary)"
            }}>
              <Database size={11} />
              {msg.resultCount} records · {msg.responseTime}ms
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Chat() {
  const { user }                          = useAuth()
  const [messages, setMessages]           = useState([])
  const [input, setInput]                 = useState("")
  const [loading, setLoading]             = useState(false)
  const [listening, setListening]         = useState(false)
  const [voiceLang, setVoiceLang]     = useState("en-IN")
  const bottomRef                         = useRef(null)
  const recognitionRef                    = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  const send = async (text) => {
    const q = text || input.trim()
    if (!q || loading) return
    setInput("")

    const userMsg = { role: "user", content: q }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await chatAPI.send(q, SESSION_ID)
      const { answer, sql, data, vizType, resultCount, responseTime } = res.data
      setMessages(prev => [...prev, {
        role: "assistant", content: answer,
        sql, data, vizType, resultCount, responseTime
      }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: err.response?.data?.error || "Error processing query. Please try again."
      }])
    } finally {
      setLoading(false)
    }
  }

 const toggleVoice = () => {
  if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
    alert("Voice not supported in this browser — use Chrome")
    return
  }

  if (listening) {
    recognitionRef.current?.stop()
    setListening(false)
    return
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  const recognition       = new SpeechRecognition()

  // Kannada + English both support
  recognition.lang          = voiceLang   
  recognition.interimResults = false
  recognition.maxAlternatives = 1

  recognition.onresult = e => {
    const text = e.results[0][0].transcript
    setInput(text)
    setListening(false)
  }

  recognition.onerror = (e) => {
    console.error("Voice error:", e.error)
    setListening(false)
  }

  recognition.onend = () => setListening(false)
  recognition.start()
  recognitionRef.current = recognition
  setListening(true)
}

  const exportPDF = async () => {
    try {
      const res = await exportAPI.pdf(messages, user?.name)
      const url = URL.createObjectURL(res.data)
      const a   = document.createElement("a")
      a.href    = url
      a.download = `ksp-investigation-${Date.now()}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      alert("Export failed")
    }
  }

  const clearChat = async () => {
    setMessages([])
    await chatAPI.clearHistory(SESSION_ID).catch(() => {})
  }
  const suggestions = [
  "How many cases are registered in Bagalkot?",
  "Show crime types distribution across all districts",
  "Which station has the most cases in 2016?",
  "Show monthly trend of cases in 2016"
]

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 104px)" }}>

      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        marginBottom: "16px"
      }}>
        <div>
          <h1 style={{ fontSize: "22px", fontWeight: 700 }}>Crime Intelligence Chat</h1>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "2px" }}>
            Ask questions in natural language — AI generates SQL automatically
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          {messages.length > 0 && (
            <>
              <button onClick={exportPDF} style={{
                display: "flex", alignItems: "center", gap: "6px",
                padding: "8px 14px", borderRadius: "8px", border: "1px solid var(--border)",
                background: "transparent", color: "var(--text-secondary)",
                cursor: "pointer", fontSize: "13px"
              }}>
                <Download size={14} /> Export PDF
              </button>
              <button onClick={clearChat} style={{
                display: "flex", alignItems: "center", gap: "6px",
                padding: "8px 14px", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.3)",
                background: "transparent", color: "#f87171",
                cursor: "pointer", fontSize: "13px"
              }}>
                <Trash2 size={14} /> Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="glass" style={{
        flex: 1, borderRadius: "16px", padding: "20px",
        overflowY: "auto", marginBottom: "16px"
      }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: "center", paddingTop: "60px" }}>
            <Bot size={48} color="var(--amber-400)" style={{ margin: "0 auto 16px" }} />
            <h3 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "8px" }}>
              SCRB Crime Intelligence Assistant
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "28px" }}>
              Query the crime database using natural language
            </p>
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr",
              gap: "10px", maxWidth: "500px", margin: "0 auto"
            }}>
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => send(s)} style={{
                  padding: "12px 14px", borderRadius: "10px",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)", cursor: "pointer",
                  fontSize: "12px", textAlign: "left",
                  transition: "all 0.2s"
                }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = "var(--amber-400)"
                    e.currentTarget.style.color = "var(--text-primary)"
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = "var(--border)"
                    e.currentTarget.style.color = "var(--text-secondary)"
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => <Message key={i} msg={msg} />)}
            {loading && (
              <div style={{ display: "flex", gap: "12px" }}>
                <div style={{
                  width: "36px", height: "36px", borderRadius: "10px",
                  background: "var(--navy-700)",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  <Bot size={18} color="var(--amber-400)" />
                </div>
                <div style={{
                  padding: "14px 16px", background: "var(--navy-800)",
                  borderRadius: "4px 16px 16px 16px",
                  border: "1px solid var(--border)"
                }}>
                  <TypingIndicator />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="glass" style={{ borderRadius: "14px", padding: "12px" }}>
          {/* Language selector */}
  <div style={{ 
    display: "flex", alignItems: "center", gap: "8px",
    marginBottom: "8px", paddingBottom: "8px",
    borderBottom: "1px solid var(--border)"
  }}>
    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
      Voice Language:
    </span>
    {[
      { code: "en-IN", label: "English" },
      { code: "kn-IN", label: "ಕನ್ನಡ" },
      { code: "hi-IN", label: "हिंदी" },
    ].map(lang => (
      <button
        key={lang.code}
        onClick={() => setVoiceLang(lang.code)}
        style={{
          padding: "3px 10px", borderRadius: "6px",
          border: `1px solid ${voiceLang === lang.code ? "var(--amber-400)" : "var(--border)"}`,
          background: voiceLang === lang.code ? "rgba(245,158,11,0.15)" : "transparent",
          color: voiceLang === lang.code ? "var(--amber-400)" : "var(--text-secondary)",
          cursor: "pointer", fontSize: "12px"
        }}
      >
        {lang.label}
      </button>
    ))}
  </div>

  
        <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            placeholder="Ask about crime data... (Enter to send, Shift+Enter for new line)"
            rows={1}
            style={{
              flex: 1, background: "transparent", border: "none",
              color: "var(--text-primary)", fontSize: "14px",
              resize: "none", outline: "none", lineHeight: 1.6,
              maxHeight: "120px", overflowY: "auto"
            }}
          />
          <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
            <button
              onClick={toggleVoice}
              style={{
                width: "40px", height: "40px", borderRadius: "10px",
                background: listening ? "rgba(245,158,11,0.2)" : "transparent",
                border: `1px solid ${listening ? "var(--amber-400)" : "var(--border)"}`,
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                color: listening ? "var(--amber-400)" : "var(--text-secondary)"
              }}
            >
              {listening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
            <button
              onClick={() => send()}
              disabled={!input.trim() || loading}
              style={{
                width: "40px", height: "40px", borderRadius: "10px",
                background: input.trim() && !loading
                  ? "linear-gradient(135deg, var(--amber-400), #d97706)"
                  : "rgba(255,255,255,0.05)",
                border: "none", cursor: input.trim() && !loading ? "pointer" : "not-allowed",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: input.trim() && !loading ? "#0a1628" : "var(--text-secondary)"
              }}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}