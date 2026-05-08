import axios from 'axios';

const BASE = 'http://127.0.0.1:8000';
export const USER_ID = 1;

export const api = {
  // Categories
  getCategories: () =>
    axios.get(`${BASE}/users/${USER_ID}/categories`),

  createCategory: (data) =>
    axios.post(`${BASE}/categories`, data),

  deleteCategory: (id) =>
    axios.delete(`${BASE}/categories/${id}`),

  // Transactions
  getTransactions: () =>
    axios.get(`${BASE}/users/${USER_ID}/transactions`),

  createTransaction: (data) =>
    axios.post(`${BASE}/transactions`, data),

  updateTransaction: (id, data) =>
    axios.put(`${BASE}/transactions/${id}`, data),

  deleteTransaction: (id) =>
    axios.delete(`${BASE}/transactions/${id}`),

  // Budgets
  getBudgets: () =>
    axios.get(`${BASE}/users/${USER_ID}/budgets`),

  createBudget: (data) =>
    axios.post(`${BASE}/budgets`, data),

  updateBudget: (id, data) =>
    axios.put(`${BASE}/budgets/${id}`, data),

  deleteBudget: (id) =>
    axios.delete(`${BASE}/budgets/${id}`),

  // Report
  getReport: (params) =>
    axios.get(`${BASE}/users/${USER_ID}/report`, { params }),
};