
import React, { useState } from 'react';
import api from '../services/api';
import { bfs } from '../algorithms/bfs';
import { dfs } from '../algorithms/dfs';
import { dijkstra } from '../algorithms/dijkstra';
import { astar } from '../algorithms/astar';
import { ahBfs } from '../algorithms/ahBfs';
import { findStartEnd } from '../algorithms/gridUtils';


const DEFAULT_ROWS = 20;
const DEFAULT_COLS = 40;

const createGrid = (rows, cols) => {
    const grid = [];
    for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
            // Randomly generate walls (20% chance)
            if (Math.random() < 0.2) row.push(1);
            else row.push(0);
        }
        grid.push(row);
    }
    // Ensure Start and End are empty and within bounds
    const startR = Math.floor(rows / 2);
    const startC = Math.floor(cols * 0.15);
    const endR = Math.floor(rows / 2);
    const endC = Math.floor(cols * 0.85);
    
    // Safety check
    if (grid[startR] && grid[startR][startC] !== undefined) grid[startR][startC] = 2;
    if (grid[endR] && grid[endR][endC] !== undefined) grid[endR][endC] = 3;
    
    return grid;
};

const ALGORITHMS = [
    { name: 'BFS', func: bfs },
    { name: 'DFS', func: dfs },
    { name: 'Dijkstra', func: dijkstra },
    { name: 'A*', func: astar },
    { name: 'AH-BFS', func: ahBfs },
];

export default function AlgorithmComparison() {
    const [rows, setRows] = useState(DEFAULT_ROWS);
    const [cols, setCols] = useState(DEFAULT_COLS);
    const [grid, setGrid] = useState(createGrid(DEFAULT_ROWS, DEFAULT_COLS));
    const [results, setResults] = useState([]);
    const [isRunning, setIsRunning] = useState(false);
    const [unlockToasts, setUnlockToasts] = useState([]);

    const parseTime = (value) => Number(value);

    // Debounce grid regeneration on size change or require button click?
    // Let's require button click to avoid constant regeneration while typing
    const handleGenerate = () => {
        let r = parseInt(rows);
        let c = parseInt(cols);
        // Constraints
        if (isNaN(r) || r < 5) r = 5;
        if (isNaN(c) || c < 5) c = 5;
        if (r > 50) r = 50; 
        if (c > 100) c = 100;
        
        setRows(r);
        setCols(c);
        setGrid(createGrid(r, c));
        setResults([]);
    };

    const runComparison = async () => {
        setIsRunning(true);
        setResults([]);
        const { start, end } = findStartEnd(grid);

        if (!start || !end) {
            alert('Error: Missing start or end point.');
            setIsRunning(false);
            return;
        }

        const newResults = [];

        // Run each algorithm sequentially
        for (const algo of ALGORITHMS) {
            const startTime = performance.now();
            let result;
            try {
                result = algo.func(grid, start, end);
            } catch (e) {
                console.error(`Error running ${algo.name}:`, e);
                result = { visited: [], path: [] };
            }
            const endTime = performance.now();

            newResults.push({
                name: algo.name,
                time: (endTime - startTime).toFixed(2),
                visited: result.visited.length,
                pathLength: result.path.length,
                found: result.path.length > 0
            });
            
            await new Promise(resolve => setTimeout(resolve, 10));
        }

        newResults.sort((a, b) => {
             if (!a.found && !b.found) return 0;
             if (!a.found) return 1;
             if (!b.found) return -1;
             
             if (a.pathLength !== b.pathLength) return a.pathLength - b.pathLength;
             return parseTime(a.time) - parseTime(b.time);
        });

        setResults(newResults);
        try {
            const { data } = await api.post('/mazes/comparisons', {
                mazeName: 'Comparison Benchmark Grid',
                rows,
                cols,
                results: newResults
            });
            if (data?.unlockedAchievements?.length) {
                setUnlockToasts((prev) => [...prev, ...data.unlockedAchievements]);
            }
        } catch (e) {
            console.error('Failed to save comparison run');
        }
        setIsRunning(false);
    };

    React.useEffect(() => {
        if (!unlockToasts.length) return undefined;
        const timeout = setTimeout(() => setUnlockToasts((prev) => prev.slice(1)), 2800);
        return () => clearTimeout(timeout);
    }, [unlockToasts]);

    const winner = results[0];
    const totalVisited = results.reduce((acc, item) => acc + item.visited, 0);
    const solvedCount = results.filter((item) => item.found).length;

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-cyan-100">
             {unlockToasts.length > 0 && (
                <div className="fixed right-4 top-20 z-50 flex w-[320px] flex-col gap-2">
                    {unlockToasts.map((item, idx) => (
                        <div key={`${item.code}-${idx}`} className="rounded-lg border border-green-500/40 bg-green-950/90 p-3 shadow-lg">
                            <p className="text-xs uppercase tracking-wide text-green-300">Achievement unlocked</p>
                            <p className="font-semibold text-green-100">{item.title}</p>
                            <p className="text-xs text-green-200/80">{item.description}</p>
                        </div>
                    ))}
                </div>
            )}
             <div className="neon-card w-full p-6">
                <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h2 className="text-2xl font-black neon-title">Algorithm Performance Comparison</h2>
                        <p className="mt-1 text-sm text-cyan-100/75">Run all algorithms on one maze and review the ranked benchmark board.</p>
                    </div>
                    <div className="rounded-lg border border-cyan-500/20 bg-[#0b1221] p-2">
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-semibold text-gray-400">Rows:</label>
                            <input 
                                type="number" 
                                value={rows} 
                                onChange={(e) => setRows(e.target.value)} 
                                className="w-16 p-1 rounded bg-[#0d1b2a] border border-cyan-500/30 text-center focus:border-cyan-400 outline-none"
                                min="5" max="50"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-semibold text-gray-400">Cols:</label>
                            <input 
                                type="number" 
                                value={cols} 
                                onChange={(e) => setCols(e.target.value)} 
                                className="w-16 p-1 rounded bg-[#0d1b2a] border border-cyan-500/30 text-center focus:border-cyan-400 outline-none"
                                min="5" max="100"
                            />
                        </div>
                        <button
                            onClick={handleGenerate} 
                            disabled={isRunning}
                            className="neon-btn mt-2 w-full px-3 py-1.5 text-sm font-semibold"
                        >
                            Apply & New Maze
                        </button>
                    </div>
                </div>

                <div className="mb-4 flex justify-end">
                     <button 
                         onClick={runComparison} 
                         disabled={isRunning}
                         className="neon-btn neon-btn-primary w-full px-6 py-2 font-bold sm:w-auto"
                     >
                         {isRunning ? 'Running...' : 'Run Benchmark'}
                     </button>
                </div>

                {/* Grid Preview (Small) */}
                <div className="mb-8 flex justify-center overflow-auto max-h-[500px]">
                    <div 
                        className="grid border border-cyan-500/30 p-1 bg-[#0b1221]"
                        style={{ gridTemplateColumns: `repeat(${cols}, 15px)` }}
                    >
                        {grid.map((row, r) => 
                            row.map((val, c) => (
                                <div 
                                    key={`${r}-${c}`} 
                                    className={`w-[15px] h-[15px] ${
                                        val === 1 ? 'bg-gray-600' : 
                                        val === 2 ? 'bg-green-500' : 
                                        val === 3 ? 'bg-red-500' : 'bg-[#0d1b2a]'
                                    } border border-gray-900/20`}
                                />
                            ))
                        )}
                    </div>
                </div>

                {/* Results Table */}
                {results.length > 0 && (
                    <div className="space-y-4">
                        <div className="grid gap-3 md:grid-cols-3">
                            <div className="rounded-lg border border-cyan-500/20 bg-slate-950/60 p-3">
                                <p className="text-xs uppercase tracking-wide text-cyan-300">Top Performer</p>
                                <p className="mt-1 text-lg font-bold text-green-300">{winner?.name}</p>
                            </div>
                            <div className="rounded-lg border border-cyan-500/20 bg-slate-950/60 p-3">
                                <p className="text-xs uppercase tracking-wide text-cyan-300">Solved Algorithms</p>
                                <p className="mt-1 text-lg font-bold">{solvedCount}/{results.length}</p>
                            </div>
                            <div className="rounded-lg border border-cyan-500/20 bg-slate-950/60 p-3">
                                <p className="text-xs uppercase tracking-wide text-cyan-300">Total Search Effort</p>
                                <p className="mt-1 text-lg font-bold">{totalVisited} nodes</p>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left">
                            <thead>
                                <tr className="border-b border-cyan-500/30 text-cyan-300">
                                    <th className="p-3">Rank</th>
                                    <th className="p-3">Algorithm</th>
                                    <th className="p-3">Path Length</th>
                                    <th className="p-3">Nodes Visited</th>
                                    <th className="p-3">Time (ms)</th>
                                    <th className="p-3">Insight</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.map((res, idx) => (
                                    <tr 
                                        key={res.name} 
                                        className={`border-b border-cyan-500/10 hover:bg-cyan-900/10 transition ${idx === 0 ? 'bg-green-900/20' : ''}`}
                                    >
                                        <td className="p-3 font-bold text-xl">
                                            {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                                        </td>
                                        <td className="p-3 font-semibold text-cyan-200">{res.name}</td>
                                        <td className="p-3">{res.found ? res.pathLength : '❌ No Path'}</td>
                                        <td className="p-3">{res.visited}</td>
                                        <td className="p-3">{res.time}</td>
                                        <td className="p-3 text-sm text-gray-400">
                                            {res.found 
                                                ? `${res.pathLength <= winner.pathLength ? 'Shortest route tier' : 'Longer path'}`
                                                : 'Failed to reach target'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    </div>
                )}
             </div>
        </div>
    );
}
