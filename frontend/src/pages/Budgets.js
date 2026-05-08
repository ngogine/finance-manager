import { useState, useEffect } from 'react';
import { api, USER_ID } from '../api';

const EMPTY_FORM = {
  category_id: '',
  month: '',
  amount_limit: '',
};

export default function Budgets() {
  const [budgets, setBudgets]       = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [editingId, setEditingId]   = useState(null);
  const [showForm, setShowForm]     = useState(false);
  const [spending, setSpending]     = useState({});
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [budgetRes, catRes] = await Promise.all([
        api.getBudgets(),
        api.getCategories(),
      ]);
      setBudgets(budgetRes.data);
      setCategories(catRes.data.filter(c => c.type === 'expense'));

      // load spending separately so it doesn't block the rest
      try {
        const reportRes = await api.getReport({});
        const spendMap = {};
        Object.entries(reportRes.data.by_category).forEach(([name, val]) => {
          if (val.type === 'expense') spendMap[name] = val.total;
        });
        setSpending(spendMap);
      } catch (e) {
        console.warn('Could not load spending data', e);
      }
    } catch (e) {
      console.error('Failed to load budgets/categories', e);
    }
    setLoading(false);
  }

  const availableCategories = categories;

  function openAdd() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(true);
  }

  function openEdit(budget) {
    setForm({
      category_id:  budget.category_id,
      month:        budget.month,
      amount_limit: budget.amount_limit,
    });
    setEditingId(budget.budget_id);
    setShowForm(true);
  }

  function cancel() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit() {
    if (!form.category_id || !form.month || !form.amount_limit) {
      alert('Please fill in all fields');
      return;
    }
    const payload = {
      category_id:  parseInt(form.category_id),
      month:        form.month,
      amount_limit: parseFloat(form.amount_limit),
      user_id:      USER_ID,
    };
    try {
      if (editingId) {
        await api.updateBudget(editingId, { amount_limit: payload.amount_limit });
      } else {
        await api.createBudget(payload);
      }
      cancel();
      fetchAll();
    } catch (e) {
      alert('Error saving budget: ' + (e.response?.data?.detail || e.message));
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this budget?')) return;
    await api.deleteBudget(id);
    fetchAll();
  }

  function getProgress(budget) {
    const spent = spending[budget.category.name] || 0;
    const pct   = Math.min((spent / budget.amount_limit) * 100, 100);
    return { spent, pct };
  }

  function progressColor(pct) {
    if (pct >= 100) return '#ef4444';
    if (pct >= 80)  return '#f59e0b';
    return '#10b981';
  }

  if (loading) return <p style={{ padding: 32 }}>Loading...</p>;

  return (
    <div>
      <div className="page-header">
        <h1>🎯 Budgets</h1>
        <button className="btn btn-primary" onClick={openAdd}>
          + Add Budget
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>
            {editingId ? 'Edit Budget' : 'New Budget'}
          </h3>
          <div className="form-grid">
            <div className="form-group">
              <label>Category</label>
              <select
                value={form.category_id}
                onChange={e => setForm({ ...form, category_id: e.target.value })}
                disabled={!!editingId}
              >
                <option value="">Select a category</option>
                {availableCategories.map(cat => (
                  <option key={cat.category_id} value={cat.category_id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Month</label>
              <input
                type="month"
                value={form.month}
                onChange={e => setForm({ ...form, month: e.target.value })}
                disabled={!!editingId}
              />
            </div>
            <div className="form-group">
              <label>Budget Limit ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount_limit}
                onChange={e => setForm({ ...form, amount_limit: e.target.value })}
                placeholder="0.00"
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={handleSubmit}>
              {editingId ? 'Save Changes' : 'Add Budget'}
            </button>
            <button className="btn btn-ghost" onClick={cancel}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {budgets.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>
          No budgets set yet. Click "+ Add Budget" to get started.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {budgets.map(budget => {
            const { spent, pct } = getProgress(budget);
            const color          = progressColor(pct);
            const remaining      = budget.amount_limit - spent;

            return (
              <div className="card" key={budget.budget_id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                      {budget.category.name}
                    </h3>
                    <p style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                      {budget.month}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => openEdit(budget)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => handleDelete(budget.budget_id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div style={{ background: '#f3f4f6', borderRadius: 99, height: 10, marginBottom: 10 }}>
                  <div style={{
                    width: `${pct}%`,
                    background: color,
                    borderRadius: 99,
                    height: '100%',
                    transition: 'width 0.4s ease',
                  }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#6b7280' }}>
                    Spent: <strong style={{ color: '#dc2626' }}>${spent.toFixed(2)}</strong>
                  </span>
                  <span style={{ color: '#6b7280' }}>
                    Limit: <strong>${budget.amount_limit.toFixed(2)}</strong>
                  </span>
                </div>

                <div style={{ marginTop: 8, fontSize: 13 }}>
                  {remaining >= 0 ? (
                    <span style={{ color: '#059669', fontWeight: 600 }}>
                      ✓ ${remaining.toFixed(2)} remaining
                    </span>
                  ) : (
                    <span style={{ color: '#dc2626', fontWeight: 600 }}>
                      ⚠ ${Math.abs(remaining).toFixed(2)} over budget!
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}