import React, { useState, useEffect } from 'react';
import { Trash2, Plus, Calendar, PieChart, Layers, Info } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title as ChartTitle
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  ChartTitle
);

const CATEGORY_COLORS = {
  Food: '#3b82f6',          // Blue
  Transport: '#f97316',     // Orange
  Shopping: '#22c55e',      // Green
  Bills: '#eab308',         // Amber/Yellow
  Entertainment: '#ec4899', // Pink
  Health: '#15803d',        // Dark Green
  Other: '#a855f7'          // Purple
};

const formatINR = (amount) => {
  return '₹' + new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};


const Dashboard = () => {
  const { user } = useAuth();

  // State
  const [expenses, setExpenses] = useState([]);
  const [categorySummary, setCategorySummary] = useState([]);
  const [monthlySummary, setMonthlySummary] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Dashboard Data
  const fetchDashboardData = async () => {
    try {
      const [expensesRes, categoryRes, monthlyRes] = await Promise.all([
        api.get('/api/expenses'),
        api.get('/api/expenses/summary/category'),
        api.get('/api/expenses/summary/monthly')
      ]);

      setExpenses(expensesRes.data);
      setCategorySummary(categoryRes.data);
      setMonthlySummary(monthlyRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Form Handler
  const handleAddExpense = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Please enter an expense title.');
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setFormError('Please enter a positive amount.');
      return;
    }

    if (!category) {
      setFormError('Please select a category.');
      return;
    }

    if (!date) {
      setFormError('Please select a date.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/api/expenses', {
        title: title.trim(),
        amount: Number(amount),
        category,
        date,
        notes: notes.trim()
      });

      // Clear Form
      setTitle('');
      setAmount('');
      setCategory('');
      setNotes('');
      setDate(new Date().toISOString().split('T')[0]);

      // Refetch stats
      await fetchDashboardData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to add expense.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Handler
  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) {
      return;
    }

    try {
      await api.delete(`/api/expenses/${id}`);
      await fetchDashboardData();
    } catch (err) {
      alert('Failed to delete expense.');
    }
  };

  // Computed Metrics
  const totalSpent = categorySummary.reduce((sum, item) => sum + item.totalAmount, 0);
  const entriesCount = expenses.length;

  const topCategoryItem = [...categorySummary].sort((a, b) => b.totalAmount - a.totalAmount)[0];
  const topCategory = topCategoryItem ? topCategoryItem.category : 'N/A';

  // Donut Chart Data Setup
  const doughnutData = {
    labels: categorySummary.map(item => item.category),
    datasets: [
      {
        data: categorySummary.map(item => item.totalAmount),
        backgroundColor: categorySummary.map(item => CATEGORY_COLORS[item.category] || '#737373'),
        borderWidth: 0,
        hoverOffset: 4
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false // We use our own customized flat legend
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            const val = context.raw || 0;
            const percent = totalSpent > 0 ? ((val / totalSpent) * 100).toFixed(1) : 0;
            return ` ${formatINR(val)} (${percent}%)`;
          }
        }
      }
    },
    cutout: '70%'
  };

  // Monthly Spending Trend Chart Setup
  const monthlyChartData = {
    labels: monthlySummary.map(item => item.monthName),
    datasets: [
      {
        label: 'Monthly Spending',
        data: monthlySummary.map(item => item.totalAmount),
        backgroundColor: '#1baf7a', // Use primary brand teal-green accent
        borderRadius: 6,
        barPercentage: 0.6
      }
    ]
  };

  const monthlyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            return ` ${formatINR(context.raw)}`;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(255, 255, 255, 0.05)'
        },
        ticks: {
          color: '#a3a3a3'
        }
      },
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.05)'
        },
        ticks: {
          color: '#a3a3a3',
          callback: function (value) {
            return '₹' + new Intl.NumberFormat('en-IN').format(value);
          }
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="loader-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* 3 Metrics Cards */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-title">Total Spent</span>
          <span className="metric-value">{formatINR(totalSpent)}</span>
          <span className="metric-sub">Across all entries</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Entries Count</span>
          <span className="metric-value">{entriesCount}</span>
          <span className="metric-sub">Total records added</span>
        </div>
        <div className="metric-card">
          <span className="metric-title">Top Category</span>
          <span className="metric-value" style={{ color: topCategoryItem ? CATEGORY_COLORS[topCategory] : 'inherit' }}>
            {topCategory}
          </span>
          <span className="metric-sub">
            {topCategoryItem ? `${formatINR(topCategoryItem.totalAmount)} spent` : 'No data recorded'}
          </span>
        </div>
      </div>

      {/* Add Expense Form Card */}
      <div className="card">
        <h2 className="card-title">Add Expense</h2>
        <form onSubmit={handleAddExpense} className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="title">Title</label>
            <input
              id="title"
              type="text"
              className="form-input"
              placeholder="e.g. Grocery shopping"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="amount">Amount (₹)</label>
            <input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              className="form-input"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="category">Category</label>
            <select
              id="category"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Select category</option>
              <option value="Food">Food</option>
              <option value="Transport">Transport</option>
              <option value="Shopping">Shopping</option>
              <option value="Bills">Bills</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Health">Health</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="date">Date</label>
            <input
              id="date"
              type="date"
              className="form-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Adding...' : <><Plus size={18} style={{ marginRight: '4px' }} /> Add</>}
          </button>

          {formError && (
            <div className="inline-error">{formError}</div>
          )}
        </form>
      </div>

      {/* Two Column Grid */}
      <div className="dashboard-grid">
        {/* Left Column: Recent Expenses */}
        <div className="card" style={{ marginBottom: 0 }}>
          <h2 className="card-title">Recent Expenses</h2>
          {expenses.length === 0 ? (
            <div className="empty-state">
              <Layers className="empty-state-icon" />
              <p style={{ fontWeight: 500 }}>No expenses recorded yet</p>
              <p style={{ fontSize: '0.85rem' }}>Add your first expense using the form above.</p>
            </div>
          ) : (
            <div className="expenses-list-container">
              {expenses.map((expense) => (
                <div key={expense._id} className="expense-row">
                  <div className="expense-info">
                    <span 
                      className="category-dot" 
                      style={{ backgroundColor: CATEGORY_COLORS[expense.category] || '#737373' }} 
                    />
                    <div className="expense-title-group">
                      <span className="expense-title">{expense.title}</span>
                      <span className="expense-meta">
                        {expense.category} • {new Date(expense.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="expense-actions">
                    <span className="expense-amount">{formatINR(expense.amount)}</span>
                    <button 
                      onClick={() => handleDeleteExpense(expense._id)} 
                      className="btn-delete"
                      title="Delete expense"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: By Category Donut */}
        <div className="card" style={{ marginBottom: 0 }}>
          <h2 className="card-title">By Category</h2>
          {categorySummary.length === 0 ? (
            <div className="empty-state">
              <PieChart className="empty-state-icon" />
              <p style={{ fontWeight: 500 }}>No category details</p>
              <p style={{ fontSize: '0.85rem' }}>Spendings will be displayed by category here.</p>
            </div>
          ) : (
            <div className="chart-container">
              <div className="chart-wrapper">
                <Doughnut data={doughnutData} options={doughnutOptions} />
              </div>
              
              {/* Category Legend with Percentages */}
              <div className="legend-grid">
                {categorySummary.map((item) => {
                  const percent = totalSpent > 0 ? ((item.totalAmount / totalSpent) * 100).toFixed(0) : 0;
                  return (
                    <div key={item.category} className="legend-item">
                      <div className="legend-label-group">
                        <span 
                          className="category-dot" 
                          style={{ backgroundColor: CATEGORY_COLORS[item.category] }} 
                        />
                        <span>{item.category}</span>
                      </div>
                      <span className="legend-percent">{percent}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Spending Trend Chart */}
      <div className="card trend-card">
        <h2 className="card-title">Monthly Spending Trend</h2>
        {monthlySummary.length === 0 ? (
          <div className="empty-state" style={{ minHeight: '200px' }}>
            <Info className="empty-state-icon" />
            <p style={{ fontWeight: 500 }}>No monthly historical data</p>
            <p style={{ fontSize: '0.85rem' }}>Trends will load as you add data spanning months.</p>
          </div>
        ) : (
          <div style={{ height: '260px', position: 'relative' }}>
            <Bar data={monthlyChartData} options={monthlyChartOptions} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
