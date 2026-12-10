
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Loader2,
  Wallet,
  TrendingUp,
  TrendingDown,
  Receipt,
  Search,
  CalendarDays,
  Building2,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/infrastructure/supabase/client";
import { pkr } from "@/features/booking/model/payments";

type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  expense_date: string;
  branch_id: string | null;
  payment_method: string;
  description: string;
  created_at: string;
};

type Branch = {
  id: string;
  name: string;
};

const CATEGORIES = [
  "Rent",
  "Salaries",
  "Products",
  "Electricity",
  "Water",
  "Marketing",
  "Maintenance",
  "Internet",
  "Equipment",
  "Other",
];

const PAYMENT_METHODS = ["Cash", "Bank Transfer", "Card", "Online"];

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const currentMonth = () => today().slice(0, 7);

const EMPTY_FORM = {
  title: "",
  category: "Other",
  amount: "",
  expense_date: today(),
  branch_id: "",
  payment_method: "Cash",
  description: "",
};

export function ExpensesSection() {
  const queryClient = useQueryClient();

  const [month, setMonth] = useState(currentMonth());
  const [branchFilter, setBranchFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const expensesQuery = useQuery({
    queryKey: ["salon-expenses"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("salon_expenses")
        .select("*")
        .order("expense_date", { ascending: false });

      if (error) throw error;
      return data as Expense[];
    },
  });

  const branchesQuery = useQuery({
    queryKey: ["expense-branches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("id, name")
        .order("name");

      if (error) throw error;
      return data as Branch[];
    },
  });

  const bookingsQuery = useQuery({
    queryKey: ["expenses-bookings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("amount_due, total_amount, status, booking_date, branch_name");

      if (error) throw error;
      return data ?? [];
    },
  });

  const expenses = expensesQuery.data ?? [];
  const branches = branchesQuery.data ?? [];
  const bookings = bookingsQuery.data ?? [];

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();

    return expenses.filter((expense) => {
      if (!expense.expense_date.startsWith(month)) return false;

      if (
        branchFilter !== "all" &&
        expense.branch_id !== branchFilter
      ) {
        return false;
      }

      if (
        q &&
        ![expense.title, expense.category, expense.description]
          .some((value) => String(value).toLowerCase().includes(q))
      ) {
        return false;
      }

      return true;
    });
  }, [expenses, month, branchFilter, search]);

  const monthlyBookings = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          booking.booking_date.startsWith(month) &&
          booking.status !== "cancelled",
      ),
    [bookings, month],
  );

  const revenue = monthlyBookings.reduce(
    (sum, booking) => sum + Number(booking.amount_due || 0),
    0,
  );

  const totalBookingValue = monthlyBookings.reduce(
    (sum, booking) => sum + Number(booking.total_amount || 0),
    0,
  );

  const totalExpenses = filteredExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0,
  );

  const profit = revenue - totalExpenses;

  const pendingPayments = Math.max(0, totalBookingValue - revenue);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) {
        throw new Error("Please enter an expense title.");
      }

      const amount = Number(form.amount);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Please enter a valid amount.");
      }

      const payload = {
        title: form.title.trim(),
        category: form.category,
        amount,
        expense_date: form.expense_date,
        branch_id: form.branch_id || null,
        payment_method: form.payment_method,
        description: form.description.trim(),
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await (supabase as any)
          .from("salon_expenses")
          .update(payload)
          .eq("id", editingId);

        if (error) throw error;
      } else {
        const { data: authData } = await supabase.auth.getUser();

        const { error } = await (supabase as any)
          .from("salon_expenses")
          .insert({
            ...payload,
            created_by: authData.user?.id ?? null,
          });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salon-expenses"] });
      closeForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("salon_expenses")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salon-expenses"] });
    },
  });

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM, expense_date: today() });
    saveMutation.reset();
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, expense_date: today() });
    saveMutation.reset();
    setShowForm(true);
  }

  function openEditForm(expense: Expense) {
    setEditingId(expense.id);
    setForm({
      title: expense.title,
      category: expense.category,
      amount: String(expense.amount),
      expense_date: expense.expense_date,
      branch_id: expense.branch_id ?? "",
      payment_method: expense.payment_method,
      description: expense.description ?? "",
    });
    saveMutation.reset();
    setShowForm(true);
  }

  const selectedMonthName = new Date(`${month}-01T00:00:00`).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" },
  );

  const loading =
    expensesQuery.isLoading ||
    branchesQuery.isLoading ||
    bookingsQuery.isLoading;

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-[#29483D]" />
      </div>
    );
  }

  if (expensesQuery.isError || bookingsQuery.isError || branchesQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
        <p className="font-semibold text-red-600">
          Could not load financial data.
        </p>
        <p className="mt-2 text-sm text-gray-500">
          {String(
            expensesQuery.error?.message ||
              bookingsQuery.error?.message ||
              branchesQuery.error?.message,
          )}
        </p>
        <button
          type="button"
          onClick={() => {
            void expensesQuery.refetch();
            void branchesQuery.refetch();
            void bookingsQuery.refetch();
          }}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#29483D] px-5 py-2.5 text-sm text-white"
        >
          <RefreshCw className="size-4" />
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#9A8B70]">
            Financial Management
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">
            Expenses & Profit
          </h1>
          <p className="mt-2 text-sm text-[#89938C]">
            Track salon income, expenses and business performance.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-5 text-sm font-medium text-white shadow-sm transition hover:bg-[#203C32]"
        >
          <Plus className="size-4" />
          Add Expense
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E9EDE8] bg-white p-4">
        <CalendarDays className="size-5 text-[#9A8B70]" />
        <label className="text-sm font-medium text-[#68766D]">
          Select month
        </label>
        <input
          type="month"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          className="min-h-10 rounded-xl border border-[#E4E9E3] bg-white px-3 text-sm outline-none focus:border-[#29483D]"
        />

        <label className="ml-0 flex items-center gap-2 text-sm font-medium text-[#68766D] sm:ml-auto">
          <Building2 className="size-4" />
          Branch
        </label>
        <select
          value={branchFilter}
          onChange={(event) => setBranchFilter(event.target.value)}
          className="min-h-10 rounded-xl border border-[#E4E9E3] bg-white px-3 text-sm outline-none focus:border-[#29483D]"
        >
          <option value="all">All branches</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Received Income"
          value={pkr(revenue)}
          note="Payments received from bookings"
          icon={TrendingUp}
          color="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          title="Total Expenses"
          value={pkr(totalExpenses)}
          note={`${filteredExpenses.length} recorded expenses`}
          icon={TrendingDown}
          color="bg-rose-50 text-rose-700"
        />
        <StatCard
          title="Net Profit"
          value={pkr(profit)}
          note="Income minus expenses"
          icon={Wallet}
          color="bg-blue-50 text-blue-700"
          negative={profit < 0}
        />
        <StatCard
          title="Outstanding Payments"
          value={pkr(pendingPayments)}
          note="Remaining booking balances"
          icon={Receipt}
          color="bg-amber-50 text-amber-700"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">
              Financial Overview
            </h2>
            <p className="mt-1 text-sm text-[#89938C]">
              Income and expenses for {selectedMonthName}
            </p>
          </div>

          <div className="mt-7 space-y-6">
            <FinancialBar
              label="Received Income"
              amount={revenue}
              max={Math.max(revenue, totalExpenses, 1)}
              color="bg-emerald-500"
            />
            <FinancialBar
              label="Total Expenses"
              amount={totalExpenses}
              max={Math.max(revenue, totalExpenses, 1)}
              color="bg-rose-400"
            />
            <FinancialBar
              label="Net Profit"
              amount={Math.abs(profit)}
              max={Math.max(revenue, totalExpenses, 1)}
              color={profit >= 0 ? "bg-blue-500" : "bg-amber-500"}
            />
          </div>

          <div className="mt-7 rounded-xl bg-[#F5F7F4] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-[#68766D]">
                Total booking value
              </span>
              <span className="font-semibold text-[#29483D]">
                {pkr(totalBookingValue)}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-sm text-[#68766D]">
                Received payments
              </span>
              <span className="font-semibold text-emerald-700">
                {pkr(revenue)}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm md:p-6">
          <h2 className="text-lg font-semibold text-[#29483D]">
            Expense Categories
          </h2>
          <p className="mt-1 text-sm text-[#89938C]">
            Where your money is being spent
          </p>

          <div className="mt-5 space-y-4">
            {Object.entries(
              filteredExpenses.reduce<Record<string, number>>(
                (result, expense) => {
                  result[expense.category] =
                    (result[expense.category] || 0) + Number(expense.amount);
                  return result;
                },
                {},
              ),
            )
              .sort((a, b) => b[1] - a[1])
              .map(([category, amount]) => (
                <div key={category}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-[#526158]">
                      {category}
                    </span>
                    <span className="font-semibold text-[#29483D]">
                      {pkr(amount)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EEF1ED]">
                    <div
                      className="h-full rounded-full bg-[#B49B72]"
                      style={{
                        width: `${totalExpenses ? (amount / totalExpenses) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}

            {filteredExpenses.length === 0 && (
              <p className="py-10 text-center text-sm text-[#89938C]">
                No expenses recorded for this month.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#E9EDE8] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF0EC] p-5 md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#29483D]">
              Expense History
            </h2>
            <p className="mt-1 text-sm text-[#89938C]">
              Manage recorded salon expenses
            </p>
          </div>

          <div className="flex min-h-10 items-center gap-2 rounded-full border border-[#E4E9E3] px-4">
            <Search className="size-4 text-[#89938C]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search expenses..."
              className="w-36 bg-transparent text-sm outline-none sm:w-48"
            />
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Receipt className="mx-auto size-10 text-[#A5B0A8]" />
            <h3 className="mt-3 font-semibold text-[#29483D]">
              No expenses found
            </h3>
            <p className="mt-1 text-sm text-[#89938C]">
              Add your first expense to start tracking salon costs.
            </p>
            <button
              type="button"
              onClick={openAddForm}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#29483D] px-5 py-2.5 text-sm text-white"
            >
              <Plus className="size-4" />
              Add Expense
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-[#F7F8F6] text-xs uppercase tracking-wide text-[#89938C]">
                <tr>
                  <th className="px-5 py-4 font-semibold">Expense</th>
                  <th className="px-5 py-4 font-semibold">Category</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 font-semibold">Branch</th>
                  <th className="px-5 py-4 font-semibold">Payment</th>
                  <th className="px-5 py-4 text-right font-semibold">Amount</th>
                  <th className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0EC]">
                {filteredExpenses.map((expense) => {
                  const branch = branches.find(
                    (item) => item.id === expense.branch_id,
                  );

                  return (
                    <tr key={expense.id} className="hover:bg-[#FAFBF9]">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#29483D]">
                          {expense.title}
                        </p>
                        {expense.description && (
                          <p className="mt-1 max-w-48 truncate text-xs text-[#89938C]">
                            {expense.description}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {expense.category}
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {expense.expense_date}
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {branch?.name || "All / Not assigned"}
                      </td>
                      <td className="px-5 py-4 text-[#68766D]">
                        {expense.payment_method}
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-[#29483D]">
                        {pkr(Number(expense.amount))}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(expense)}
                            aria-label="Edit expense"
                            className="rounded-lg border border-[#E4E9E3] p-2 text-[#29483D] hover:bg-[#EAF0EB]"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => {
                              if (window.confirm("Delete this expense?")) {
                                deleteMutation.mutate(expense.id);
                              }
                            }}
                            aria-label="Delete expense"
                            className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEF0EC] p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-semibold text-[#29483D]">
                  {editingId ? "Edit Expense" : "Add New Expense"}
                </h2>
                <p className="mt-1 text-sm text-[#89938C]">
                  Enter your salon expense details.
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-full p-2 text-[#68766D] hover:bg-[#F5F7F4]"
                aria-label="Close form"
              >
                <X className="size-5" />
              </button>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                saveMutation.mutate();
              }}
              className="space-y-4 p-5 sm:p-6"
            >
              <FormField label="Expense title">
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="e.g. Monthly shop rent"
                  className="form-input"
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Category">
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({ ...form, category: event.target.value })
                    }
                    className="form-input"
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Amount (PKR)">
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) =>
                      setForm({ ...form, amount: event.target.value })
                    }
                    placeholder="e.g. 25000"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Expense date">
                  <input
                    required
                    type="date"
                    value={form.expense_date}
                    onChange={(event) =>
                      setForm({ ...form, expense_date: event.target.value })
                    }
                    className="form-input"
                  />
                </FormField>

                <FormField label="Branch">
                  <select
                    value={form.branch_id}
                    onChange={(event) =>
                      setForm({ ...form, branch_id: event.target.value })
                    }
                    className="form-input"
                  >
                    <option value="">All / Not assigned</option>
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Payment method">
                  <select
                    value={form.payment_method}
                    onChange={(event) =>
                      setForm({ ...form, payment_method: event.target.value })
                    }
                    className="form-input"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method}>{method}</option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField label="Description (optional)">
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Additional expense details..."
                  className="form-input resize-none"
                />
              </FormField>

              {saveMutation.isError && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {saveMutation.error.message}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#EEF0EC] pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="min-h-11 rounded-full border border-[#DDE4DD] px-5 text-sm font-medium text-[#68766D] hover:bg-[#F5F7F4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29483D] px-6 text-sm font-medium text-white hover:bg-[#203C32] disabled:opacity-60"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  {editingId ? "Update Expense" : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteMutation.isError && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
          Could not delete expense: {deleteMutation.error.message}
        </p>
      )}

      <style>{`
        .form-input {
          width: 100%;
          min-height: 44px;
          border: 1px solid #E4E9E3;
          border-radius: 12px;
          background: white;
          padding: 10px 13px;
          color: #29483D;
          font-size: 14px;
          outline: none;
        }
        .form-input:focus {
          border-color: #29483D;
          box-shadow: 0 0 0 3px rgba(41,72,61,0.08);
        }
      `}</style>
    </div>
  );
}

function StatCard({
  title,
  value,
  note,
  icon: Icon,
  color,
  negative = false,
}: {
  title: string;
  value: string;
  note: string;
  icon: typeof Wallet;
  color: string;
  negative?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[#E9EDE8] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#87918A]">{title}</p>
        <div className={`flex size-10 items-center justify-center rounded-xl ${color}`}>
          <Icon className="size-5" />
        </div>
      </div>
      <p
        className={`mt-4 text-2xl font-bold ${
          negative ? "text-red-600" : "text-[#29483D]"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-[#89938C]">{note}</p>
    </div>
  );
}

function FinancialBar({
  label,
  amount,
  max,
  color,
}: {
  label: string;
  amount: number;
  max: number;
  color: string;
}) {
  const width = Math.min(100, (amount / max) * 100);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-[#68766D]">{label}</span>
        <span className="text-sm font-semibold text-[#29483D]">
          {pkr(amount)}
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-[#EEF1ED]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[#526158]">{label}</span>
      {children}
    </label>
  );
}
