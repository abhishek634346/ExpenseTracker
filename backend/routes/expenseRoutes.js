const express = require('express');
const router = express.Router();
const {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getCategorySummary,
  getMonthlySummary
} = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');

// Protect all routes in this router
router.use(protect);

router.route('/')
  .get(getExpenses)
  .post(createExpense);

router.route('/:id')
  .put(updateExpense)
  .delete(deleteExpense);

router.get('/summary/category', getCategorySummary);
router.get('/summary/monthly', getMonthlySummary);

module.exports = router;
