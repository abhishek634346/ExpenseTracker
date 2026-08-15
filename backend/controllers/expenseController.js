const mongoose = require('mongoose');
const Expense = require('../models/Expense');

// @desc    Get all expenses of logged-in user
// @route   GET /api/expenses
// @access  Private
const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.user.id }).sort({ date: -1 });
    return res.json(expenses);
  } catch (error) {
    console.error('Get expenses error:', error);
    return res.status(500).json({ message: 'Server error fetching expenses' });
  }
};

// @desc    Create a new expense
// @route   POST /api/expenses
// @access  Private
const createExpense = async (req, res) => {
  try {
    const { title, amount, category, date, notes } = req.body;

    if (!title || !amount || !category) {
      return res.status(400).json({ message: 'Please provide title, amount, and category' });
    }

    if (Number(amount) <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than zero' });
    }

    // Set date or default to now
    const expenseDate = date ? new Date(date) : new Date();

    const expense = await Expense.create({
      userId: req.user.id,
      title,
      amount: Number(amount),
      category,
      date: expenseDate,
      notes: notes || ''
    });

    return res.status(201).json(expense);
  } catch (error) {
    console.error('Create expense error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    return res.status(500).json({ message: 'Server error creating expense' });
  }
};

// @desc    Update an expense
// @route   PUT /api/expenses/:id
// @access  Private
const updateExpense = async (req, res) => {
  try {
    const { title, amount, category, date, notes } = req.body;

    // Find expense
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Verify expense ownership
    if (expense.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    // Update fields
    if (title) expense.title = title;
    if (amount !== undefined) {
      if (Number(amount) <= 0) {
        return res.status(400).json({ message: 'Amount must be greater than zero' });
      }
      expense.amount = Number(amount);
    }
    if (category) expense.category = category;
    if (date) expense.date = new Date(date);
    if (notes !== undefined) expense.notes = notes;

    const updatedExpense = await expense.save();
    return res.json(updatedExpense);
  } catch (error) {
    console.error('Update expense error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    return res.status(500).json({ message: 'Server error updating expense' });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
// @access  Private
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Verify ownership
    if (expense.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await expense.deleteOne();
    return res.json({ message: 'Expense removed', id: req.params.id });
  } catch (error) {
    console.error('Delete expense error:', error);
    return res.status(500).json({ message: 'Server error deleting expense' });
  }
};

// @desc    Get aggregated totals by category
// @route   GET /api/expenses/summary/category
// @access  Private
const getCategorySummary = async (req, res) => {
  try {
    const categorySummary = await Expense.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user.id) } },
      {
        $group: {
          _id: '$category',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Format output
    const formattedSummary = categorySummary.map(item => ({
      category: item._id,
      totalAmount: item.totalAmount,
      count: item.count
    }));

    return res.json(formattedSummary);
  } catch (error) {
    console.error('Get category summary error:', error);
    return res.status(500).json({ message: 'Server error generating category summary' });
  }
};

// @desc    Get aggregated totals by month
// @route   GET /api/expenses/summary/monthly
// @access  Private
const getMonthlySummary = async (req, res) => {
  try {
    const monthlySummary = await Expense.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user.id) } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' }
          },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: {
          '_id.year': 1,
          '_id.month': 1
        }
      }
    ]);

    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];

    const formattedSummary = monthlySummary.map(item => {
      const year = item._id.year;
      const month = item._id.month; // 1-12
      return {
        year,
        month,
        monthName: `${monthNames[month - 1]} ${year}`,
        totalAmount: item.totalAmount,
        count: item.count
      };
    });

    return res.json(formattedSummary);
  } catch (error) {
    console.error('Get monthly summary error:', error);
    return res.status(500).json({ message: 'Server error generating monthly summary' });
  }
};

module.exports = {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getCategorySummary,
  getMonthlySummary
};
