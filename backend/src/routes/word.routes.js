const express = require('express');
const router = express.Router();
const WordController = require('../controllers/word.controller');
const verifyToken = require('../middlewares/auth.middleware');
router.get('/search', WordController.searchWords);
router.get('/analytics/weak-words', (req, res, next) => {
  verifyToken(req, res, () => {
    next();
  }).catch(() => {
    next();
  });
}, WordController.getWeakWordsAnalytics);
module.exports = router;
