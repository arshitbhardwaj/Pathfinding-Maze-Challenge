const mongoose = require('mongoose');

const AnalyticsSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    algorithm: { type: String, enum: ['bfs', 'dfs', 'dijkstra', 'astar', 'ahbfs'], required: true },
    mazeName: { type: String },
    visitedCount: { type: Number, default: 0 },
    pathLength: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
    source: { type: String, enum: ['visualizer', 'comparison'], default: 'visualizer' },
    comparisonId: { type: mongoose.Schema.Types.ObjectId, ref: 'ComparisonRun' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Analytics', AnalyticsSchema);

