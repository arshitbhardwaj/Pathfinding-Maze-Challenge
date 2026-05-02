import React, { useEffect, useState } from 'react'
import api from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function AdminPanel() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [analytics, setAnalytics] = useState([])
  const [algoToggle, setAlgoToggle] = useState({ algorithm: 'bfs', enable: true })
  const [overview, setOverview] = useState(null)

  const fetchData = async () => {
    const { data: usersData } = await api.get('/admin/users')
    setUsers(usersData.users)
    const { data: anaData } = await api.get('/admin/analytics')
    setAnalytics(anaData.analytics)
    const { data: overviewData } = await api.get('/admin/overview')
    setOverview(overviewData)
  }

  useEffect(() => { fetchData() }, [])

  const toggleAlgo = async () => {
    await api.post('/admin/algorithms/toggle', algoToggle)
    fetchData()
  }

  if (!user || user.role !== 'admin') return <p>Forbidden</p>

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <section className="lg:col-span-2">
        <h3 className="text-xl font-semibold mb-2">Platform Overview</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 border rounded">Users: <strong>{overview?.overview?.usersCount ?? 0}</strong></div>
          <div className="p-3 border rounded">Runs: <strong>{overview?.overview?.runsCount ?? 0}</strong></div>
          <div className="p-3 border rounded">Comparisons: <strong>{overview?.overview?.comparisonsCount ?? 0}</strong></div>
          <div className="p-3 border rounded">Avg Duration: <strong>{Math.round(overview?.overview?.avgDurationMs ?? 0)} ms</strong></div>
        </div>
      </section>
      <section>
        <h3 className="text-xl font-semibold mb-2">Users</h3>
        <ul className="space-y-2">
          {users.map(u => (
            <li key={u._id} className="p-2 border rounded">
              <div className="font-medium">{u.name}</div>
              <div className="text-sm">{u.email} — {u.role}</div>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="text-xl font-semibold mb-2">Algorithm Toggle</h3>
        <div className="flex items-center gap-2 mb-3">
          <select className="border p-2 rounded" value={algoToggle.algorithm} onChange={(e) => setAlgoToggle({ ...algoToggle, algorithm: e.target.value })}>
            <option value="bfs">BFS</option>
            <option value="dfs">DFS</option>
            <option value="dijkstra">Dijkstra</option>
            <option value="astar">A*</option>
          </select>
          <select className="border p-2 rounded" value={String(algoToggle.enable)} onChange={(e) => setAlgoToggle({ ...algoToggle, enable: e.target.value === 'true' })}>
            <option value="true">Enable</option>
            <option value="false">Disable</option>
          </select>
          <button className="px-3 py-2 bg-primary text-white rounded" onClick={toggleAlgo}>Apply</button>
        </div>
        <h3 className="text-xl font-semibold mb-2">Analytics (latest)</h3>
        <ul className="space-y-2 max-h-60 overflow-auto">
          {analytics.map(a => (
            <li key={a._id} className="p-2 border rounded text-sm">
              <div>{a.algorithm} — {a.mazeName}</div>
              <div>visited: {a.visitedCount}, path: {a.pathLength}, time: {a.durationMs}ms</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
