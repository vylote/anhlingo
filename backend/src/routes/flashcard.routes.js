const express = require('express');
const router = express.Router();
const authorize = require("../middlewares/authorize.middleware");
const flashcardController = require('../controllers/flashcard.controller');
const verifyToken = require('../middlewares/auth.middleware');

router.get('/', verifyToken, authorize("MANAGE_FLASHCARDS"), flashcardController.getMyFlashcards);

router.get('/daily', verifyToken, authorize("MANAGE_FLASHCARDS"), flashcardController.getDaily);

router.put('/:id', verifyToken, authorize("MANAGE_FLASHCARDS"), flashcardController.updateFlashcard);
router.delete('/:id', verifyToken, authorize("MANAGE_FLASHCARDS"), flashcardController.deleteFlashcard);

router.get('/practice/:topicId', verifyToken, authorize("MANAGE_FLASHCARDS"), flashcardController.getPracticeSet);

module.exports = router;