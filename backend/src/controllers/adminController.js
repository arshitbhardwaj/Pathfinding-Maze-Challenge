const User = require('../models/User');
const PresetMaze = require('../models/PresetMaze');
const Analytics = require('../models/Analytics');
const ComparisonRun = require('../models/ComparisonRun');

exports.getUsers = async (req, res) => {
  const users = await User.find().select('-passwordHash');
  res.json({ users });
};

exports.createPresetMaze = async (req, res) => {
  const { name, grid, description, enabledAlgorithms } = req.body;
  const maze = await PresetMaze.create({ name, grid, description, enabledAlgorithms });
  res.status(201).json({ maze });
};

exports.updatePresetMaze = async (req, res) => {
  const { id } = req.params;
  const update = req.body;
  const maze = await PresetMaze.findByIdAndUpdate(id, update, { new: true });
  res.json({ maze });
};

exports.toggleAlgorithmGlobal = async (req, res) => {
  // simplistic global toggle by updating all active preset mazes
  const { algorithm, enable } = req.body;
  if (!['bfs', 'dfs', 'dijkstra', 'astar', 'ahbfs'].includes(algorithm)) {
    return res.status(400).json({ error: 'Unknown algorithm' });
  }
  const mazes = await PresetMaze.find({ isActive: true });
  await Promise.all(
    mazes.map((m) => {
      const set = new Set(m.enabledAlgorithms);
      if (enable) set.add(algorithm);
      else set.delete(algorithm);
      m.enabledAlgorithms = Array.from(set);
      return m.save();
    })
  );
  res.json({ message: 'Updated algorithm availability', algorithm, enable });
};

exports.getAnalytics = async (req, res) => {
  const items = await Analytics.find().sort({ createdAt: -1 }).limit(100);
  res.json({ analytics: items });
};

exports.getOverview = async (req, res) => {
  const [usersCount, runsCount, comparisonsCount, algoUsage, durationAgg] = await Promise.all([
    User.countDocuments(),
    Analytics.countDocuments(),
    ComparisonRun.countDocuments(),
    Analytics.aggregate([
      { $group: { _id: '$algorithm', runs: { $sum: 1 } } },
      { $sort: { runs: -1 } }
    ]),
    Analytics.aggregate([
      { $group: { _id: null, avgDurationMs: { $avg: '$durationMs' }, avgVisitedCount: { $avg: '$visitedCount' } } }
    ])
  ]);
  res.json({
    overview: {
      usersCount,
      runsCount,
      comparisonsCount,
      avgDurationMs: durationAgg[0]?.avgDurationMs || 0,
      avgVisitedCount: durationAgg[0]?.avgVisitedCount || 0
    },
    algorithmUsage: algoUsage
  });
};

