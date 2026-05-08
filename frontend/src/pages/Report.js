import { useState, useEffect } from 'react';
import { api } from '../api';
// remove Legend from imports
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer
} from 'recharts';

const COLORS = ['#4f46e5','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316','#ec4899'];

export default function Report() {
  const [categories, setCategories] = useState([]);
  const [filters, setFilters]       = useState({
    start_date:  '',
    end_date:    '',
    category_id: '',
    type:        '',
  });
  const [report, setReport]     = useState(null);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    api.getCategories().then(res => setCategories(res.data));
    runReport({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runReport(overrideFilters) {
    setLoading(true);
    const params = overrideFilters !== undefined ? overrideFilters : filters;
    // strip empty strings so they don't get sent as query params
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v !== '')
    );
    const res = await api.getReport(cleaned);
    setReport(res.data);
    setLoading(false);
  }

  function handleFilter() {
    runReport(filters);
  }

  function handleReset() {
    const cleared = { start_date: '', end_date: '', category_id: '', type: '' };
    setFilters(cleared);
    runReport(cleared);
  }

  // build chart data from by_category
  const barData = report
    ? Object.entries(report.by_category).map(([name, val]) => ({
        name,
        total: parseFloat(val.total.toFixed(2)),
      }))
    : [];

  const pieData = report
    ? Object.entries(report.by_category).map(([name, val]) => ({
        name,
        value: parseFloat(val.total.toFixed(2)),
      }))
    : [];

  return (
    <div>
      <div className="page-header">
        <h1>📊 Spending Report</h1>
      </div>

      {/* ── Filters ── */}
      <div className="card">
        <h3 style={{ marginBottom: 16 }}>Filters</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Start Date</label>
            <input
              type="date"
              value={filters.start_date}
              onChange={e => setFilters({ ...filters, start_date: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>End Date</label>
            <input
              type="date"
              value={filters.end_date}
              onChange={e => setFilters({ ...filters, end_date: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Category</label>
            {/* ★ Built dynamically from DB ★ */}
            <select
              value={filters.category_id}
              onChange={e => setFilters({ ...filters, category_id: e.target.value })}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.category_id} value={cat.category_id}>
                  {cat.name} ({cat.type})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Type</label>
            <select
              value={filters.type}
              onChange={e => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={handleFilter}>
            Generate Report
          </button>
          <button className="btn btn-ghost" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      {loading && <p style={{ padding: '16px 0' }}>Loading report...</p>}

      {report && !loading && (
        <>
          {/* ── Summary Cards ── */}
          <div className="summary-grid">
            <div className="summary-card">
              <div className="label">Total Income</div>
              <div className="value value-income">
                ${report.summary.total_income.toFixed(2)}
              </div>
            </div>
            <div className="summary-card">
              <div className="label">Total Expenses</div>
              <div className="value value-expense">
                ${report.summary.total_expense.toFixed(2)}
              </div>
            </div>
            <div className="summary-card">
              <div className="label">Net Balance</div>
              <div className={`value ${report.summary.net >= 0 ? 'value-income' : 'value-expense'}`}>
                ${report.summary.net.toFixed(2)}
              </div>
            </div>
            <div className="summary-card">
              <div className="label">Transactions</div>
              <div className="value" style={{ color: '#4f46e5' }}>
                {report.summary.transaction_count}
              </div>
            </div>
          </div>

          {/* ── Charts ── */}
          {barData.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
              <div className="card">
                <h3 style={{ marginBottom: 16 }}>Spending by Category</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={barData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={val => `$${val}`} />
                    <Bar dataKey="total" radius={[4,4,0,0]}>
                      {barData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="card">
                <h3 style={{ marginBottom: 16 }}>Category Breakdown</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={val => `$${val}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── Transactions Table ── */}
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>
              Transactions ({report.summary.transaction_count})
            </h3>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {report.transactions.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: '#9ca3af' }}>
                      No transactions match the selected filters
                    </td>
                  </tr>
                )}
                {report.transactions.map(txn => (
                  <tr key={txn.transaction_id}>
                    <td>{txn.date}</td>
                    <td>{txn.description || '—'}</td>
                    <td>{txn.category}</td>
                    <td>
                      <span className={`badge badge-${txn.type}`}>
                        {txn.type}
                      </span>
                    </td>
                    <td className={`amount-${txn.type}`}>
                      {txn.type === 'income' ? '+' : '-'}${txn.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── By Category Breakdown ── */}
          {Object.keys(report.by_category).length > 0 && (
            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Category Summary</h3>
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Type</th>
                    <th># Transactions</th>
                    <th>Total</th>
                    <th>Average</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(report.by_category).map(([name, val]) => (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>
                        <span className={`badge badge-${val.type}`}>
                          {val.type}
                        </span>
                      </td>
                      <td>{val.count}</td>
                      <td className={`amount-${val.type}`}>
                        ${val.total.toFixed(2)}
                      </td>
                      <td className={`amount-${val.type}`}>
                        ${(val.total / val.count).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}