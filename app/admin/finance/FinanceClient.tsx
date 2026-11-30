"use client";

import { useState } from "react";
import { Plus, Trash2, TrendingUp, TrendingDown, DollarSign } from "lucide-react";

export default function FinanceClient({
  initialReceipts,
  initialExpenses,
}: {
  initialReceipts: any[];
  initialExpenses: any[];
}) {
  const [expenses, setExpenses] = useState(initialExpenses);
  const [receipts] = useState(initialReceipts);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ amount: "", category: "GENERAL", description: "" });
  const [loading, setLoading] = useState(false);

  const totalIncome = receipts.reduce((sum, r) => sum + r.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalIncome - totalExpenses;

  async function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Number(form.amount),
        category: form.category,
        description: form.description,
      }),
    });

    if (res.ok) {
      const newExp = await res.json();
      setExpenses([newExp, ...expenses]);
      setShowForm(false);
      setForm({ amount: "", category: "GENERAL", description: "" });
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this expense?")) return;
    await fetch(`/api/finance?id=${id}`, { method: "DELETE" });
    setExpenses(expenses.filter((e) => e.id !== id));
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-1">
            Accounting &amp; Ledger
          </span>
          <h1 className="font-display text-3xl text-[#14352b]">Finance &amp; Net Profit</h1>
          <p className="text-[#4a5750] text-sm mt-1">
            Track income, log expenses, and calculate operational revenue.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-50 border border-red-300 text-red-800 font-bold hover:bg-red-700 hover:text-white transition-all text-sm"
        >
          <Plus size={16} /> Log Expense
        </button>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="glass p-6 border-l-4 border-l-emerald-600">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="text-emerald-700" size={20} />
            <h3 className="text-[#4a5750] font-bold text-xs uppercase tracking-wider">
              Gross Income
            </h3>
          </div>
          <p className="text-3xl font-display font-bold text-[#14352b]">
            ₦{totalIncome.toLocaleString()}
          </p>
        </div>
        <div className="glass p-6 border-l-4 border-l-red-600">
          <div className="flex items-center gap-3 mb-2">
            <TrendingDown className="text-red-700" size={20} />
            <h3 className="text-[#4a5750] font-bold text-xs uppercase tracking-wider">
              Gross Expenses
            </h3>
          </div>
          <p className="text-3xl font-display font-bold text-[#14352b]">
            ₦{totalExpenses.toLocaleString()}
          </p>
        </div>
        <div className="glass p-6 border-l-4 border-l-[#c9a15a]">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="text-[#a8803c]" size={20} />
            <h3 className="text-[#4a5750] font-bold text-xs uppercase tracking-wider">
              Net Profit
            </h3>
          </div>
          <p
            className={`text-3xl font-display font-bold ${
              netProfit >= 0 ? "text-emerald-800" : "text-red-700"
            }`}
          >
            ₦{netProfit.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSaveExpense} className="glass p-6 mb-8 mt-4">
          <h3 className="font-display text-xl mb-4 text-[#14352b]">Record New Expense</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
                Amount (₦)
              </label>
              <input
                type="number"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1b2420] font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1b2420] font-medium"
              >
                <option value="GENERAL">General</option>
                <option value="GENERATOR">Generator/Fuel</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="SALARY">Staff Salary</option>
                <option value="UTILITY">Utility/Internet</option>
                <option value="SUPPLIES">Supplies/Cleaning</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
                Description
              </label>
              <input
                type="text"
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="e.g. Bought 50L Fuel"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1b2420] font-medium"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1b2420] font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold rounded-full text-sm transition"
            >
              {loading ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      )}

      {/* Expenses Ledger */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-[#ddd3c6]">
          <h3 className="font-display text-xl text-[#14352b]">Expense Ledger</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f7f1ea] text-sm text-[#14352b] border-b border-[#ddd3c6]">
                <th className="p-4 font-bold">Date</th>
                <th className="p-4 font-bold">Description</th>
                <th className="p-4 font-bold">Category</th>
                <th className="p-4 font-bold">Amount</th>
                <th className="p-4 font-bold">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {expenses.length > 0 ? (
                expenses.map((exp) => (
                  <tr
                    key={exp.id}
                    className="border-b border-[#ddd3c6]/60 hover:bg-[#f7f1ea]/50"
                  >
                    <td className="p-4 text-[#4a5750]">
                      {new Date(exp.date).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-[#1b2420] font-semibold">{exp.description}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 bg-[#f7f1ea] border border-[#ddd3c6] text-[#14352b] text-xs font-bold rounded-full">
                        {exp.category}
                      </span>
                    </td>
                    <td className="p-4 text-red-700 font-bold">
                      - ₦{exp.amount.toLocaleString()}
                    </td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => handleDelete(exp.id)}
                        className="text-[#4a5750] hover:text-red-700 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#4a5750]">
                    No expenses recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
