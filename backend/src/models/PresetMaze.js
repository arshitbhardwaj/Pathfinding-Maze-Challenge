const mongoose = require('mongoose');

const PresetMazeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    grid: {
      type: [[Number]],
      required: true
      // 0: empty, 1: wall, 2: start, 3: end
    },
    description: { type: String },
    enabledAlgorithms: {
      type: [String],
      default: ['bfs', 'dfs', 'dijkstra', 'astar']
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('PresetMaze', PresetMazeSchema);

