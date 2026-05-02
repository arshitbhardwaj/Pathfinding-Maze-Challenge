const mongoose = require('mongoose');

const ComparisonResultSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    time: { type: Number, required: true },
    visited: { type: Number, default: 0 },
    pathLength: { type: Number, default: 0 },
    found: { type: Boolean, default: false },
    rank: { type: Number, default: 0 }
  },
  { _id: false }
);

const ComparisonRunSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mazeName: { type: String, default: 'Comparison Grid' },
    rows: { type: Number, required: true },
    cols: { type: Number, required: true },
    winner: { type: String },
    totalVisited: { type: Number, default: 0 },
    solvedCount: { type: Number, default: 0 },
    results: { type: [ComparisonResultSchema], default: [] }
  },
  { timestamps: true }
);

ComparisonRunSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ComparisonRun', ComparisonRunSchema);
