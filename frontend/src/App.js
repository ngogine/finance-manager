import { useState } from 'react';
import Transactions from './pages/Transactions';
import Report from './pages/Report';
import Budgets from './pages/Budgets';
import './App.css';

const NAV_ITEMS = [
  { key: 'transactions', label: '💳 Transactions' },
  { key: 'report',       label: '📊 Report' },
  { key: 'budgets',      label: '🎯 Budgets' },
];

export default function App() {
  const [page, setPage] = useState('transactions');

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h2>💰 Finance</h2>
          <p>Manager</p>
        </div>
        {NAV_ITEMS.map(item => (
          <button
            key={item.key}
            className={`nav-btn ${page === item.key ? 'active' : ''}`}
            onClick={() => setPage(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <main className="content">
        {page === 'transactions' && <Transactions />}
        {page === 'report'       && <Report />}
        {page === 'budgets'      && <Budgets />}
      </main>
    </div>
  );
}