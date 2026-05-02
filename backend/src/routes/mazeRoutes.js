const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  listPresets,
  getPreset,
  trackRun,
  getMyRuns,
  getMyRunStats,
  saveComparison,
  getMyComparisons,
  getMyAchievements,
  getMyHistory
} = require('../controllers/mazeController');

router.get('/presets', listPresets);
router.get('/presets/:id', getPreset);
router.post('/analytics', auth, trackRun);
router.get('/analytics/me', auth, getMyRuns);
router.get('/analytics/stats', auth, getMyRunStats);
router.post('/comparisons', auth, saveComparison);
router.get('/comparisons/me', auth, getMyComparisons);
router.get('/achievements/me', auth, getMyAchievements);
router.get('/history/me', auth, getMyHistory);

module.exports = router;

