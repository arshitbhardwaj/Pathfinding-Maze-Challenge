const PresetMaze = require('../models/PresetMaze');
const Analytics = require('../models/Analytics');
const ComparisonRun = require('../models/ComparisonRun');
const Achievement = require('../models/Achievement');

const ALGORITHMS = new Set(['bfs', 'dfs', 'dijkstra', 'astar', 'ahbfs']);
const COMPARISON_NAME_MAP = {
  BFS: 'bfs',
  DFS: 'dfs',
  Dijkstra: 'dijkstra',
  'A*': 'astar',
  'AH-BFS': 'ahbfs'
};

const ACHIEVEMENTS = {
  FIRST_RUN: {
    title: 'First Steps',
    description: 'Complete your very first pathfinding run.'
  },
  SPEED_DEMON: {
    title: 'Speed Demon',
    description: 'Finish a run in under 10ms.'
  },
  COMPARISON_ROOKIE: {
    title: 'Benchmark Rookie',
    description: 'Save your first algorithm comparison.'
  },
  COMPARISON_STREAK_3: {
    title: 'Benchmark Streak',
    description: 'Save 3 or more algorithm comparisons.'
  }
};

const awardAchievementIfMissing = async (userId, code, meta = {}) => {
  const template = ACHIEVEMENTS[code];
  if (!template) return null;
  const existing = await Achievement.findOne({ userId, code });
  if (existing) return null;
  const created = await Achievement.create({
    userId,
    code,
    title: template.title,
    description: template.description,
    meta
  });
  return created;
};

const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.listPresets = async (req, res) => {
  const mazes = await PresetMaze.find({ isActive: true });
  res.json({ mazes });
};

exports.getPreset = async (req, res) => {
  const { id } = req.params;
  const maze = await PresetMaze.findById(id);
  if (!maze) return res.status(404).json({ error: 'Maze not found' });
  res.json({ maze });
};

exports.trackRun = async (req, res) => {
  const { algorithm, mazeName, visitedCount, pathLength, durationMs, source, comparisonId } = req.body;
  if (!ALGORITHMS.has(algorithm)) {
    return res.status(400).json({ error: 'Unknown algorithm' });
  }
  const item = await Analytics.create({
    userId: req.user?.id,
    algorithm,
    mazeName,
    visitedCount,
    pathLength,
    durationMs,
    source: source === 'comparison' ? 'comparison' : 'visualizer',
    comparisonId
  });
  const unlocked = [];
  const firstRun = await Analytics.countDocuments({ userId: req.user.id });
  if (firstRun === 1) {
    const achievement = await awardAchievementIfMissing(req.user.id, 'FIRST_RUN');
    if (achievement) unlocked.push(achievement);
  }
  if (Number(durationMs) > 0 && Number(durationMs) < 10) {
    const achievement = await awardAchievementIfMissing(req.user.id, 'SPEED_DEMON', { durationMs: Number(durationMs) });
    if (achievement) unlocked.push(achievement);
  }
  res.status(201).json({ analytics: item, unlockedAchievements: unlocked });
};

exports.getMyRuns = async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const sort = String(req.query.sort || 'newest');
  const filter = { userId: req.user.id };
  if (req.query.algorithm && ALGORITHMS.has(req.query.algorithm)) {
    filter.algorithm = req.query.algorithm;
  }
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.createdAt.$lte = new Date(req.query.to);
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ mazeName: regex }, { algorithm: regex }];
  }
  const sortBy = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    fastest: { durationMs: 1, createdAt: -1 },
    slowest: { durationMs: -1, createdAt: -1 },
    shortest: { pathLength: 1, createdAt: -1 },
    longest: { pathLength: -1, createdAt: -1 }
  }[sort] || { createdAt: -1 };
  const [items, total] = await Promise.all([
    Analytics.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit),
    Analytics.countDocuments(filter)
  ]);
  res.json({ runs: items, pagination: { page, limit, total }, sort });
};

exports.getMyRunStats = async (req, res) => {
  const userId = req.user.id;
  const [totals, byAlgorithm] = await Promise.all([
    Analytics.aggregate([
      { $match: { userId: req.user.id } },
      {
        $group: {
          _id: null,
          totalRuns: { $sum: 1 },
          avgDurationMs: { $avg: '$durationMs' },
          avgVisitedCount: { $avg: '$visitedCount' },
          bestPathLength: { $min: '$pathLength' }
        }
      }
    ]),
    Analytics.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$algorithm',
          runs: { $sum: 1 },
          avgDurationMs: { $avg: '$durationMs' },
          bestDurationMs: { $min: '$durationMs' },
          bestPathLength: { $min: '$pathLength' }
        }
      },
      { $sort: { runs: -1 } }
    ])
  ]);

  res.json({
    totals: totals[0] || { totalRuns: 0, avgDurationMs: 0, avgVisitedCount: 0, bestPathLength: 0 },
    byAlgorithm
  });
};

exports.saveComparison = async (req, res) => {
  const { mazeName, rows, cols, results } = req.body;
  if (!Array.isArray(results) || results.length === 0) {
    return res.status(400).json({ error: 'Results are required' });
  }

  const normalized = results.map((item, idx) => ({
    name: String(item.name || '').trim(),
    time: Number(item.time || 0),
    visited: Number(item.visited || 0),
    pathLength: Number(item.pathLength || 0),
    found: Boolean(item.found),
    rank: idx + 1
  }));

  const winner = normalized[0]?.name || null;
  const saved = await ComparisonRun.create({
    userId: req.user.id,
    mazeName: mazeName || 'Comparison Grid',
    rows: Number(rows || 0),
    cols: Number(cols || 0),
    winner,
    totalVisited: normalized.reduce((acc, cur) => acc + cur.visited, 0),
    solvedCount: normalized.filter((item) => item.found).length,
    results: normalized
  });

  const analyticsDocs = normalized.map((item) => ({
    userId: req.user.id,
    algorithm: COMPARISON_NAME_MAP[item.name],
    mazeName: mazeName || 'Comparison Grid',
    visitedCount: item.visited,
    pathLength: item.pathLength,
    durationMs: item.time,
    source: 'comparison',
    comparisonId: saved._id
  })).filter((item) => ALGORITHMS.has(item.algorithm));
  if (analyticsDocs.length) {
    await Analytics.insertMany(analyticsDocs);
  }
  const unlocked = [];
  const firstComparison = await ComparisonRun.countDocuments({ userId: req.user.id });
  if (firstComparison === 1) {
    const achievement = await awardAchievementIfMissing(req.user.id, 'COMPARISON_ROOKIE');
    if (achievement) unlocked.push(achievement);
  }
  if (firstComparison >= 3) {
    const achievement = await awardAchievementIfMissing(req.user.id, 'COMPARISON_STREAK_3', { totalComparisons: firstComparison });
    if (achievement) unlocked.push(achievement);
  }

  res.status(201).json({ comparison: saved, unlockedAchievements: unlocked });
};

exports.getMyComparisons = async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
  const sort = String(req.query.sort || 'newest');
  const sortBy = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    bestWinner: { solvedCount: -1, totalVisited: 1, createdAt: -1 },
    lowestVisited: { totalVisited: 1, createdAt: -1 }
  }[sort] || { createdAt: -1 };
  const filter = { userId: req.user.id };
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.createdAt.$lte = new Date(req.query.to);
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ mazeName: regex }, { winner: regex }];
  }
  const [items, total] = await Promise.all([
    ComparisonRun.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit),
    ComparisonRun.countDocuments(filter)
  ]);
  res.json({ comparisons: items, pagination: { page, limit, total }, sort });
};

exports.getMyAchievements = async (req, res) => {
  const items = await Achievement.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json({ achievements: items });
};

exports.getMyHistory = async (req, res) => {
  const [runs, comparisons, achievements] = await Promise.all([
    Analytics.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(25),
    ComparisonRun.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(10),
    Achievement.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(10)
  ]);
  res.json({ runs, comparisons, achievements });
};

