import { useState, useEffect } from 'react';
import { api, USER_ID } from '../api';

const EMPTY_FORM = {
  description: '',
  amount: '',
  date: '',
  type: 'expense',
  category_id: '',
};

const EMPTY_CAT_FORM = {
  name: '',
  type: 'expense',
};

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories]     = useState([]);
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [editingId, setEditingId]       = useState(null);
  const [showForm, setShowForm]         = useState(false);
  const [showCatForm, setShowCatForm]   = useState(false);
  const [catForm, setCatForm]           = useState(EMPTY_CAT_FORM);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    const [txRes, catRes] = await Promise.all([
      api.getTransactions(),
      api.getCategories(),
    ]);
    setTransactions(txRes.data);
    setCategories(catRes.data);
    setLoading(false);
  }

  const filteredCategories = categories.filter(c => c.type === form.type);

  function openAdd() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(true);
    setShowCatForm(false);
  }

  function openEdit(txn) {
    setForm({
      description: txn.description || '',
      amount:      txn.amount,
      date:        txn.date,
      type:        txn.type,
      category_id: txn.category_id,
    });
    setEditingId(txn.transaction_id);
    setShowForm(true);
    setShowCatForm(false);
  }

  function cancel() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowCatForm(false);
    setCatForm(EMPTY_CAT_FORM);
  }

  async function handleAddCategory() {
    if (!catForm.name.trim()) {
      alert('Please enter a category name');
      return;
    }
    const res = await api.createCategory({
      name:    catForm.name.trim(),
      type:    catForm.type,
      user_id: USER_ID,
    });
    // refresh categories and auto-select the new one
    const catRes = await api.getCategories();
    setCategories(catRes.data);
    setForm(prev => ({
      ...prev,
      type:        catForm.type,
      category_id: res.data.category_id,
    }));
    setShowCatForm(false);
    setCatForm(EMPTY_CAT_FORM);
  }

  async function handleSubmit() {
    if (!form.description || !form.amount || !form.date || !form.category_id) {
      alert('Please fill in all fields');
      return;
    }
    if (editingId) {
      const updatePayload = {
        category_id: parseInt(form.category_id),
        amount:      parseFloat(form.amount),
        date:        form.date,
        description: form.description,
        type:        form.type,
      };
      await api.updateTransaction(editingId, updatePayload);
    } else {
      const createPayload = {
        ...form,
        amount:      parseFloat(form.amount),
        category_id: parseInt(form.category_id),
        user_id:     USER_ID,
      };
      await api.createTransaction(createPayload);
    }
    cancel();
    fetchAll();
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this transaction?')) return;
    await api.deleteTransaction(id);
    fetchAll();
  }

  if (loading) return <p style={{ padding: 32 }}>Loading...</p>;

  return (
    <div>
      <div className="page-header">
        <h1>💳 Transactions</h1>
        <button className="btn btn-primary" onClick={openAdd}>
          + Add Transaction
        </button>
      </div>

      {/* ── Add / Edit Form ── */}
      {showForm && (
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>
            {editingId ? 'Edit Transaction' : 'New Transaction'}
          </h3>
          <div className="form-grid">
            <div className="form-group">
              <label>Description</label>
              <input
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="e.g. Grocery run"
              />
            </div>
            <div className="form-group">
              <label>Amount ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value, category_id: '' })}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div className="form-group">
              <label>Category</label>
              <select
                value={form.category_id}
                onChange={e => setForm({ ...form, category_id: e.target.value })}
              >
                <option value="">Select a category</option>
                {filteredCategories.map(cat => (
                  <option key={cat.category_id} value={cat.category_id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {/* ── Add new category link ── */}
              {!showCatForm && (
                <button
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#4f46e5',
                    fontSize: 12,
                    marginTop: 6,
                    padding: 0,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                  onClick={() => {
                    setCatForm({ ...EMPTY_CAT_FORM, type: form.type });
                    setShowCatForm(true);
                  }}
                >
                  + Add new category
                </button>
              )}
            </div>
          </div>

          {/* ── Inline new category form ── */}
          {showCatForm && (
            <div style={{
              background: '#f8f9ff',
              border: '1px solid #e0e7ff',
              borderRadius: 10,
              padding: 16,
              marginBottom: 16,
            }}>
              <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: '#4f46e5' }}>
                New Category
              </p>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Category Name</label>
                  <input
                    value={catForm.name}
                    onChange={e => setCatForm({ ...catForm, name: e.target.value })}
                    placeholder="e.g. Coffee"
                  />
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select
                    value={catForm.type}
                    onChange={e => setCatForm({ ...catForm, type: e.target.value })}
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 8, paddingBottom: 2 }}>
                  <button className="btn btn-primary" style={{ padding: '9px 16px' }} onClick={handleAddCategory}>
                    Add
                  </button>
                  <button className="btn btn-ghost" style={{ padding: '9px 16px' }} onClick={() => setShowCatForm(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={handleSubmit}>
              {editingId ? 'Save Changes' : 'Add Transaction'}
            </button>
            <button className="btn btn-ghost" onClick={cancel}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Transactions Table ── */}
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#9ca3af' }}>
                  No transactions yet
                </td>
              </tr>
            )}
            {transactions.map(txn => (
              <tr key={txn.transaction_id}>
                <td>{txn.date}</td>
                <td>{txn.description || '—'}</td>
                <td>{txn.category.name}</td>
                <td>
                  <span className={`badge badge-${txn.type}`}>
                    {txn.type}
                  </span>
                </td>
                <td className={`amount-${txn.type}`}>
                  {txn.type === 'income' ? '+' : '-'}${txn.amount.toFixed(2)}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '6px 12px', fontSize: 13 }}
                      onClick={() => openEdit(txn)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '6px 12px', fontSize: 13 }}
                      onClick={() => handleDelete(txn.transaction_id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}