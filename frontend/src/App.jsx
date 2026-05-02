import React from 'react'
import { Routes, Route, Link, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import Dashboard from './pages/Dashboard.jsx'
import AdminPanel from './pages/AdminPanel.jsx'
import MapPage from './pages/MapPage.jsx'
import ComparisonPage from './pages/ComparisonPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import GamePage from './pages/GamePage.jsx'

function ProtectedRoute({ children, role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen neon-shell">
        <header className="sticky top-0 z-20 border-b border-cyan-400/20 bg-slate-950/80 backdrop-blur">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4">
            <Link to="/" className="text-lg font-extrabold md:text-xl neon-title">
              Pathfinding Maze
            </Link>
            <nav className="flex items-center gap-3 text-sm">
              <Link className="neon-btn px-3 py-1.5" to="/">Home</Link>
              <Link className="neon-btn px-3 py-1.5 font-bold" style={{borderColor:'rgba(34,211,238,0.6)',color:'#22d3ee'}} to="/game">🎮 Game</Link>
              <Link className="neon-btn px-3 py-1.5" to="/dashboard">Dashboard</Link>
            </nav>
          </div>
        </header>
        <main className="px-4 py-6 md:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/game" element={<GamePage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/map"
                element={
                  <ProtectedRoute>
                    <MapPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/compare"
                element={
                  <ProtectedRoute>
                    <ComparisonPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <HistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <AdminPanel />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </main>
      </div>
    </AuthProvider>
  )
}

function Landing() {
  return (
    <section className="neon-card mx-auto max-w-5xl p-8 text-center md:p-12">
      <span className="neon-pill">Dark Neon Edition</span>
      <h1 className="mt-4 text-3xl font-black md:text-5xl neon-title">Pathfinding Maze Challenge</h1>
      <p className="mx-auto mt-4 max-w-2xl text-sm text-cyan-100/80 md:text-base">
        Visualize BFS, DFS, Dijkstra, A*, and AH-BFS on interactive mazes. Compare algorithms,
        study performance metrics, and learn how each strategy explores the grid.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link className="neon-btn px-5 py-2.5 font-bold text-cyan-300" style={{borderColor:'rgba(34,211,238,0.7)',background:'linear-gradient(180deg,rgba(14,80,120,0.95),rgba(8,50,80,0.95))'}} to="/game">🎮 Play Game</Link>
        <Link className="neon-btn neon-btn-primary px-5 py-2.5 font-semibold" to="/signup">Get Started</Link>
        <Link className="neon-btn px-5 py-2.5 font-semibold" to="/login">Login</Link>
      </div>
    </section>
  )
}
