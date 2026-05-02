const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const {
  getUsers,
  createPresetMaze,
  updatePresetMaze,
  toggleAlgorithmGlobal,
  getAnalytics,
  getOverview
} = require('../controllers/adminController');

router.use(auth, requireRole('admin'));

router.get('/users', getUsers);
router.post('/presets', createPresetMaze);
router.put('/presets/:id', updatePresetMaze);
router.post('/algorithms/toggle', toggleAlgorithmGlobal);
router.get('/analytics', getAnalytics);
router.get('/overview', getOverview);

module.exports = router;

