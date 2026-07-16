import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "./context/AuthContext"
import Login from "./pages/Login"
import Dashboard from "./pages/Dashboard"
import Chat from "./pages/Chat"
import Analytics from "./pages/Analytics"
import Network from "./pages/Network"
import Layout from "./components/Layout"
import CreateUser from "./pages/CreateUser"

import ChangePassword from "./pages/ChangePassword"

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      height: "100vh", background: "#050d1a", color: "#f59e0b"
    }}>
      Loading...
    </div>
  )

  if (!user) return <Navigate to="/login" />


  const mustChange = user.mustChangePassword === true || user.mustChangePassword === "true"

  if (mustChange && window.location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />
  }

  return children
}




function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/" element={
        <ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>
      } />
      <Route path="/chat" element={
        <ProtectedRoute><Layout><Chat /></Layout></ProtectedRoute>
      } />
      <Route path="/analytics" element={
        <ProtectedRoute><Layout><Analytics /></Layout></ProtectedRoute>
      } />
      <Route path="/network" element={
        <ProtectedRoute><Layout><Network /></Layout></ProtectedRoute>
      } />
      <Route path="/change-password" element={
  user ? <ChangePassword /> : <Navigate to="/login" />
} />
      <Route path="/create-user" element={
        <ProtectedRoute><Layout><CreateUser /></Layout></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}