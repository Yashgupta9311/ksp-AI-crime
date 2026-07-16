import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { Shield, MessageSquare, BarChart2, Network, LogOut, Menu, X, Bell, ChevronRight, UserPlus } from "lucide-react"

const navItems = [
  { path: "/",            label: "Dashboard",     icon: Shield,        roles: ["inspector","sp","scrb_admin"] },
  { path: "/chat",        label: "AI Chat",       icon: MessageSquare, roles: ["inspector","sp","scrb_admin"] },
  { path: "/analytics",   label: "Analytics",     icon: BarChart2,     roles: ["sp","scrb_admin"] },
  { path: "/network",     label: "Network",       icon: Network,       roles: ["scrb_admin"] },
  { path: "/create-user", label: "Manage Users",  icon: UserPlus,      roles: ["sp","scrb_admin"] },
]

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const { user, logout }              = useAuth()
  const navigate                      = useNavigate()
  const location                      = useLocation()

  const visibleNav = navItems.filter(n => n.roles.includes(user?.role))

  const handleLogout = () => { logout(); navigate("/login") }

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--navy-950)" }}>

      {/* Sidebar */}
      <div style={{
        width: sidebarOpen ? "240px" : "64px",
          overflow: "visible",
        background: "var(--navy-900)",
        borderRight: "1px solid var(--border)",
        display: "flex", flexDirection: "column",
        transition: "width 0.3s ease",
        flexShrink: 0, position: "sticky", top: 0, height: "100vh"
      }}>
        {/* Logo */}
       <div
  style={{
    padding: "20px 16px",
    borderBottom: "1px solid var(--border)",
    display: "flex",
    alignItems: "center",
    justifyContent: sidebarOpen ? "space-between" : "center",
  }}
>
  {sidebarOpen && (
    <>
      <div
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "10px",
          background: "linear-gradient(135deg, var(--amber-400), #d97706)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Shield size={20} color="#0a1628" />
      </div>

      <div style={{ flex: 1, marginLeft: 12 }}>
       
      </div>
    </>
  )}

  <button onClick={() => setSidebarOpen(!sidebarOpen)}
      style={{
    background: "none",
    border: "none",
    outline: "none",
    cursor: "pointer",
    color: "var(--text-secondary)",
    padding: "6px",
  }}>
    {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
  </button>
</div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: "4px" }}>
          {visibleNav.map(item => {
            const Icon    = item.icon
            const active  = location.pathname === item.path
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                style={{
                  display: "flex", alignItems: "center", gap: "12px",
                  padding: "10px 12px", borderRadius: "10px", border: "none",
                  cursor: "pointer", textAlign: "left", width: "100%",
                  background: active ? "rgba(245,158,11,0.15)" : "transparent",
                  color: active ? "var(--amber-400)" : "var(--text-secondary)",
                  borderLeft: active ? "2px solid var(--amber-400)" : "2px solid transparent",
                  transition: "all 0.2s"
                }}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                {sidebarOpen && (
                  <span style={{ fontSize: "14px", fontWeight: active ? 600 : 400 }}>
                    {item.label}
                  </span>
                )}
                {sidebarOpen && active && (
                  <ChevronRight size={14} style={{ marginLeft: "auto" }} />
                )}
              </button>
            )
          })}
        </nav>

        {/* User */}
        <div style={{
          padding: "12px 8px",
          borderTop: "1px solid var(--border)"
        }}>
          {sidebarOpen && (
            <div style={{
              padding: "10px 12px", marginBottom: "4px",
              background: "rgba(255,255,255,0.03)",
              borderRadius: "10px"
            }}>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>
                {user?.name}
              </div>
              <div style={{
                fontSize: "11px", color: "var(--amber-400)",
                textTransform: "uppercase", letterSpacing: "1px"
              }}>
                {user?.role?.replace("_", " ")}
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            style={{
              display: "flex", alignItems: "center", gap: "12px",
              padding: "10px 12px", borderRadius: "10px", border: "none",
              cursor: "pointer", width: "100%",
              background: "transparent", color: "#f87171",
              transition: "background 0.2s"
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.1)"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {sidebarOpen && <span style={{ fontSize: "14px" }}>Sign Out</span>}
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Topbar */}
        <div style={{
          height: "56px", padding: "0 24px",
          borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "black", backdropFilter: "blur(12px)",
          position: "sticky", top: 0, zIndex: 10
        }}>
          <div style={{ fontSize: "14px", color: "white" }}>
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long", day: "numeric", month: "long", year: "numeric"
            })}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: "6px",
              fontSize: "12px", color: "white"
            }}>
              <div style={{
                width: "6px", height: "6px", borderRadius: "50%",
                background: "green",
                animation: "pulse-dot 2s infinite"
              }} />
              System Online
            </div>
          </div>
        </div>

        {/* Page content */}
        <div style={{ flex: 1, overflow: "auto", padding: "24px" }}>
          {children}
        </div>
      </div>
    </div>
  )
}