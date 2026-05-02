import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

export default function HistoryPage() {
  const [runs, setRuns] = useState([])
  const [comparisons, setComparisons] = useState([])
  const [achievements, setAchievements] = useState([])
  const [stats, setStats] = useState({ totals: null, byAlgorithm: [] })
  const [runPage, setRunPage] = useState(1)
  const [comparisonPage, setComparisonPage] = useState(1)
  const [runPagination, setRunPagination] = useState({ page: 1, limit: 10, total: 0 })
  const [comparisonPagination, setComparisonPagination] = useState({ page: 1, limit: 5, total: 0 })
  const [algorithmFilter, setAlgorithmFilter] = useState('')
  const [runSort, setRunSort] = useState('newest')
  const [comparisonSort, setComparisonSort] = useState('newest')
  const [searchQuery, setSearchQuery] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadBase = async () => {
    try {
      const [statsRes, achievementsRes] = await Promise.all([
        api.get('/mazes/analytics/stats'),
        api.get('/mazes/achievements/me')
      ])
      setStats(statsRes.data)
      setAchievements(achievementsRes.data.achievements || [])
    } catch (e) {
      console.error('Failed to load history base data')
    }
  }

  const loadRuns = async (page, filter, sort, search, from, to, limit = 10, applyState = true) => {
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sort: sort || 'newest'
      })
      if (filter) query.set('algorithm', filter)
      if (search) query.set('search', search)
      if (from) query.set('from', from)
      if (to) query.set('to', to)
      const { data } = await api.get(`/mazes/analytics/me?${query.toString()}`)
      if (applyState) {
        setRuns(data.runs || [])
        setRunPagination(data.pagination || { page: 1, limit: 10, total: 0 })
      }
      return data
    } catch (e) {
      console.error('Failed to load runs')
      return { runs: [], pagination: { page: 1, limit, total: 0 } }
    }
  }

  const loadComparisons = async (page, sort, search, from, to) => {
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: '5',
        sort: sort || 'newest'
      })
      if (search) query.set('search', search)
      if (from) query.set('from', from)
      if (to) query.set('to', to)
      const { data } = await api.get(`/mazes/comparisons/me?${query.toString()}`)
      setComparisons(data.comparisons || [])
      setComparisonPagination(data.pagination || { page: 1, limit: 5, total: 0 })
    } catch (e) {
      console.error('Failed to load comparisons')
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        await Promise.all([loadBase(), loadRuns(1, '', 'newest', '', '', ''), loadComparisons(1, 'newest', '', '', '')])
      } catch (e) {
        console.error('Failed to load history')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  useEffect(() => {
    if (!loading) {
      loadRuns(runPage, algorithmFilter, runSort, searchQuery, fromDate, toDate)
    }
  }, [runPage, algorithmFilter, runSort, searchQuery, fromDate, toDate])

  useEffect(() => {
    if (!loading) {
      loadComparisons(comparisonPage, comparisonSort, searchQuery, fromDate, toDate)
    }
  }, [comparisonPage, comparisonSort, searchQuery, fromDate, toDate])

  const exportRunsCsv = async () => {
    setIsExporting(true)
    try {
      const allRows = []
      let page = 1
      let totalPages = 1
      do {
        const data = await loadRuns(page, algorithmFilter, runSort, searchQuery, fromDate, toDate, 100, false)
        const pageRows = data?.runs || []
        const pagination = data?.pagination || { page: 1, limit: 100, total: 0 }
        allRows.push(...pageRows)
        totalPages = Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 100)))
        page += 1
      } while (page <= totalPages)
      if (!allRows.length) return;

      const headers = ['algorithm', 'mazeName', 'visitedCount', 'pathLength', 'durationMs', 'source', 'createdAt'];
      const rows = allRows.map((run) => [
        run.algorithm,
        run.mazeName || 'Grid',
        run.visitedCount,
        run.pathLength,
        run.durationMs,
        run.source || 'visualizer',
        new Date(run.createdAt).toISOString()
      ]);
      const csv = [headers, ...rows]
        .map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `run-history-all-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false)
    }
  };

  const runTotalPages = Math.max(1, Math.ceil((runPagination.total || 0) / (runPagination.limit || 10)))
  const comparisonTotalPages = Math.max(1, Math.ceil((comparisonPagination.total || 0) / (comparisonPagination.limit || 5)))

  if (loading) return <div className="neon-card p-6">Loading your history...</div>

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="neon-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h1 className="text-3xl font-black neon-title">Run History & Achievements</h1>
          <p className="mt-1 text-sm text-cyan-100/75">Track your performance, comparisons, and milestone unlocks.</p>
        </div>
        <Link to="/dashboard" className="neon-btn px-3 py-2 text-sm">Back to Dashboard</Link>
      </div>
      <div className="neon-card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs text-cyan-200/80">Global Search (maze/algorithm/winner)</label>
          <input
            value={searchQuery}
            onChange={(e) => {
              setRunPage(1)
              setComparisonPage(1)
              setSearchQuery(e.target.value)
            }}
            placeholder="Search..."
            className="w-full rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-sm text-cyan-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-cyan-200/80">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setRunPage(1)
              setComparisonPage(1)
              setFromDate(e.target.value)
            }}
            className="rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-sm text-cyan-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-cyan-200/80">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setRunPage(1)
              setComparisonPage(1)
              setToDate(e.target.value)
            }}
            className="rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-sm text-cyan-100"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="neon-card p-4"><p className="text-xs text-cyan-300">Total Runs</p><p className="text-2xl font-bold">{stats.totals?.totalRuns || 0}</p></div>
        <div className="neon-card p-4"><p className="text-xs text-cyan-300">Avg Duration</p><p className="text-2xl font-bold">{Math.round(stats.totals?.avgDurationMs || 0)} ms</p></div>
        <div className="neon-card p-4"><p className="text-xs text-cyan-300">Best Path</p><p className="text-2xl font-bold">{stats.totals?.bestPathLength || 0}</p></div>
        <div className="neon-card p-4"><p className="text-xs text-cyan-300">Achievements</p><p className="text-2xl font-bold">{achievements.length}</p></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="neon-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Recent Runs</h2>
            <div className="flex flex-wrap gap-2">
              <select
                value={algorithmFilter}
                onChange={(e) => {
                  setRunPage(1)
                  setAlgorithmFilter(e.target.value)
                }}
                className="rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-xs text-cyan-100"
              >
                <option value="">All Algorithms</option>
                <option value="bfs">BFS</option>
                <option value="dfs">DFS</option>
                <option value="dijkstra">Dijkstra</option>
                <option value="astar">A*</option>
                <option value="ahbfs">AH-BFS</option>
              </select>
              <select
                value={runSort}
                onChange={(e) => {
                  setRunPage(1)
                  setRunSort(e.target.value)
                }}
                className="rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-xs text-cyan-100"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="fastest">Fastest</option>
                <option value="slowest">Slowest</option>
                <option value="shortest">Shortest Path</option>
                <option value="longest">Longest Path</option>
              </select>
              <button className="neon-btn px-3 py-2 text-xs" onClick={exportRunsCsv} disabled={isExporting}>
                {isExporting ? 'Exporting...' : 'Export All CSV'}
              </button>
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            {runs.map((run) => (
              <li key={run._id} className="rounded border border-cyan-500/20 bg-slate-950/50 p-3">
                <div className="flex justify-between">
                  <span className="font-semibold">{run.algorithm.toUpperCase()} - {run.mazeName || 'Grid'}</span>
                  <span>{new Date(run.createdAt).toLocaleString()}</span>
                </div>
                <div className="mt-1 text-cyan-100/75">Visited: {run.visitedCount}, Path: {run.pathLength}, Time: {Math.round(run.durationMs)} ms</div>
              </li>
            ))}
            {runs.length === 0 && <li className="text-cyan-100/70">No runs yet.</li>}
          </ul>
          <div className="mt-3 flex items-center justify-between text-xs text-cyan-100/75">
            <span>Page {runPage} / {runTotalPages}</span>
            <div className="flex gap-2">
              <button className="neon-btn px-2 py-1" disabled={runPage <= 1} onClick={() => setRunPage((p) => Math.max(1, p - 1))}>Prev</button>
              <button className="neon-btn px-2 py-1" disabled={runPage >= runTotalPages} onClick={() => setRunPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        </section>

        <section className="neon-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Recent Comparisons</h2>
            <select
              value={comparisonSort}
              onChange={(e) => {
                setComparisonPage(1)
                setComparisonSort(e.target.value)
              }}
              className="rounded border border-cyan-500/30 bg-slate-950/70 p-2 text-xs text-cyan-100"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="bestWinner">Best Solved Rate</option>
              <option value="lowestVisited">Lowest Visited</option>
            </select>
          </div>
          <ul className="space-y-2 text-sm">
            {comparisons.map((cmp) => (
              <li key={cmp._id} className="rounded border border-cyan-500/20 bg-slate-950/50 p-3">
                <div className="flex justify-between">
                  <span className="font-semibold">{cmp.mazeName || 'Comparison Grid'}</span>
                  <span>{new Date(cmp.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="mt-1 text-cyan-100/75">Winner: {cmp.winner || '-'} | Solved: {cmp.solvedCount} | Total Visited: {cmp.totalVisited}</div>
              </li>
            ))}
            {comparisons.length === 0 && <li className="text-cyan-100/70">No comparisons yet.</li>}
          </ul>
          <div className="mt-3 flex items-center justify-between text-xs text-cyan-100/75">
            <span>Page {comparisonPage} / {comparisonTotalPages}</span>
            <div className="flex gap-2">
              <button className="neon-btn px-2 py-1" disabled={comparisonPage <= 1} onClick={() => setComparisonPage((p) => Math.max(1, p - 1))}>Prev</button>
              <button className="neon-btn px-2 py-1" disabled={comparisonPage >= comparisonTotalPages} onClick={() => setComparisonPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        </section>
      </div>

      <section className="neon-card p-5">
        <h2 className="mb-3 text-xl font-bold">Unlocked Achievements</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {achievements.map((achievement) => (
            <div key={achievement._id} className="rounded border border-green-500/30 bg-green-950/20 p-3">
              <p className="font-semibold text-green-300">{achievement.title}</p>
              <p className="text-sm text-cyan-100/75">{achievement.description}</p>
            </div>
          ))}
          {achievements.length === 0 && <p className="text-cyan-100/70">No achievements unlocked yet.</p>}
        </div>
      </section>
    </div>
  )
}
