import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/infrastructure/api/client";

type Product = {
  id: string;
  name: string;
  category: string;
  category_id: string | null;
  price: number;
  is_active: boolean;
};
type Category = { id: string; name: string; is_active: boolean };
type Branch = { id: string; name: string };
type Batch = {
  id: string;
  branch_id: string;
  product_id: string;
  batch_no: string;
  mfg_date: string;
  expiry_date: string;
  stock_qty: number;
  reorder_level: number;
  retail_products: { name: string; price: number; category: string } | null;
};
type Movement = {
  id: string;
  movement_type: string;
  quantity: number;
  direction: number;
  unit_cost: number;
  supplier: string;
  notes: string;
  movement_date: string;
  retail_products: { name: string } | null;
  branches: { name: string } | null;
};

export function RetailSection() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [branchId, setBranchId] = useState("");
  const [productId, setProductId] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [mfgDate, setMfgDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [stockQty, setStockQty] = useState("1");
  const [reorderLevel, setReorderLevel] = useState("2");
  const [unitCost, setUnitCost] = useState("0");
  const [supplier, setSupplier] = useState("");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [notice, setNotice] = useState("");
  const products = useQuery({
    queryKey: ["admin-retail-products"],
    queryFn: async () => (await apiRequest<{ data: Product[] }>("/api/admin/retail/products")).data,
  });
  const categories = useQuery({
    queryKey: ["admin-retail-categories"],
    queryFn: async () =>
      (await apiRequest<{ data: Category[] }>("/api/admin/retail/categories")).data,
  });
  const branches = useQuery({
    queryKey: ["admin-retail-branches"],
    queryFn: async () => (await apiRequest<{ data: Branch[] }>("/api/public/branches")).data,
  });
  const batches = useQuery({
    queryKey: ["admin-retail-batches"],
    queryFn: async () => (await apiRequest<{ data: Batch[] }>("/api/admin/retail")).data,
  });
  const movements = useQuery({
    queryKey: ["admin-retail-movements", month],
    queryFn: async () =>
      (await apiRequest<{ data: Movement[] }>(`/api/admin/retail/movements?month=${month}`)).data,
  });
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-retail-batches"] }),
      qc.invalidateQueries({ queryKey: ["admin-retail-movements"] }),
    ]);
  const createProduct = useMutation({
    mutationFn: () =>
      apiRequest("/api/admin/retail/products", {
        method: "POST",
        body: JSON.stringify({
          name,
          categoryId: categoryId || null,
          category: categories.data?.find((c) => c.id === categoryId)?.name ?? "",
          price: Number(price),
        }),
      }),
    onSuccess: async () => {
      setName("");
      setCategoryId("");
      setPrice("");
      setNotice("Product created.");
      await qc.invalidateQueries({ queryKey: ["admin-retail-products"] });
    },
  });
  const createBatch = useMutation({
    mutationFn: () =>
      apiRequest("/api/admin/retail/batches", {
        method: "POST",
        body: JSON.stringify({
          branchId,
          productId,
          batchNo,
          mfgDate,
          expiryDate,
          stockQty: Number(stockQty),
          reorderLevel: Number(reorderLevel),
          unitCost: Number(unitCost),
          supplier,
        }),
      }),
    onSuccess: async () => {
      setBatchNo("");
      setNotice("Purchase and stock history saved.");
      await refresh();
    },
  });
  const lowStock = (batches.data ?? []).filter((row) => row.stock_qty <= (row.reorder_level ?? 2));
  const purchaseUnits = (movements.data ?? [])
    .filter((row) => row.movement_type === "purchase" || row.movement_type === "restock")
    .reduce((total, row) => total + row.quantity, 0);
  async function addCategory() {
    if (!newCategory.trim()) return;
    try {
      await apiRequest("/api/admin/retail/categories", {
        method: "POST",
        body: JSON.stringify({ name: newCategory.trim() }),
      });
      setNewCategory("");
      await qc.invalidateQueries({ queryKey: ["admin-retail-categories"] });
    } catch (error) {
      setNotice((error as Error).message);
    }
  }
  async function adjustStock(batch: Batch) {
    const qty = window.prompt(`Current stock for ${batch.batch_no}`, String(batch.stock_qty));
    if (qty === null || !/^[0-9]+$/.test(qty)) return;
    const level = window.prompt("Alert at or below quantity", String(batch.reorder_level ?? 2));
    if (level === null || !/^[0-9]+$/.test(level)) return;
    try {
      await apiRequest(`/api/admin/retail/batches/${batch.id}`, {
        method: "PATCH",
        body: JSON.stringify({ stockQty: Number(qty), reorderLevel: Number(level) }),
      });
      setNotice("Stock and alert level updated.");
      await refresh();
    } catch (error) {
      setNotice((error as Error).message);
    }
  }
  async function archiveProduct(product: Product) {
    if (
      !window.confirm(`Remove ${product.name} from customer listings? Its stock history is kept.`)
    )
      return;
    try {
      await apiRequest(`/api/admin/retail/products/${product.id}`, { method: "DELETE" });
      await qc.invalidateQueries({ queryKey: ["admin-retail-products"] });
      await refresh();
    } catch (error) {
      setNotice((error as Error).message);
    }
  }
  async function editProduct(product: Product) {
    const nextName = window.prompt("Product name", product.name);
    if (nextName === null || !nextName.trim()) return;
    const nextPrice = window.prompt("Selling price (PKR)", String(product.price));
    if (nextPrice === null || !/^[0-9]+$/.test(nextPrice)) return;
    const nextCategory = window.prompt(
      "Category name",
      categories.data?.find((c) => c.id === product.category_id)?.name ?? product.category ?? "",
    );
    const category = categories.data?.find(
      (c) => c.name.toLowerCase() === nextCategory?.trim().toLowerCase(),
    );
    try {
      await apiRequest(`/api/admin/retail/products/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: nextName.trim(),
          price: Number(nextPrice),
          categoryId: category?.id ?? null,
          category: category ? undefined : (nextCategory ?? ""),
        }),
      });
      await qc.invalidateQueries({ queryKey: ["admin-retail-products"] });
      setNotice("Product details updated.");
    } catch (error) {
      setNotice((error as Error).message);
    }
  }
  async function editCategory(category: Category) {
    const name = window.prompt("Category name", category.name);
    if (name === null || !name.trim()) return;
    try {
      await apiRequest(`/api/admin/retail/categories/${category.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim() }),
      });
      await qc.invalidateQueries({ queryKey: ["admin-retail-categories"] });
    } catch (error) {
      setNotice((error as Error).message);
    }
  }
  return (
    <section className="mx-auto max-w-[1400px]">
      <p className="text-sm font-medium text-[#9A8B70]">Branch inventory</p>
      <h1 className="mt-1 text-3xl font-semibold text-[#29483D]">Retail stock & purchases</h1>
      <p className="mt-2 text-sm text-[#89938C]">
        Track purchased items, branch quantities, purchase costs and low-stock alerts.
      </p>
      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border bg-white p-4">
          <p className="text-sm text-muted-foreground">Active products</p>
          <p className="mt-1 text-2xl font-semibold">
            {(products.data ?? []).filter((p) => p.is_active).length}
          </p>
        </article>
        <article className="rounded-2xl border bg-white p-4">
          <p className="text-sm text-muted-foreground">Units received this month</p>
          <p className="mt-1 text-2xl font-semibold">{purchaseUnits}</p>
        </article>
        <article
          className={`rounded-2xl border p-4 ${lowStock.length ? "border-rose-200 bg-rose-50" : "bg-white"}`}
        >
          <p className="text-sm text-muted-foreground">Low stock alerts</p>
          <p className="mt-1 text-2xl font-semibold">{lowStock.length}</p>
        </article>
      </div>
      {lowStock.length > 0 && (
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <h2 className="font-semibold text-rose-800">Restock needed</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {lowStock.map((row) => (
              <span key={row.id} className="rounded-full bg-white px-3 py-1 text-sm text-rose-800">
                {row.retail_products?.name} ·{" "}
                {branches.data?.find((b) => b.id === row.branch_id)?.name} · {row.stock_qty} left
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <form
          className="space-y-3 rounded-2xl border bg-white p-5"
          onSubmit={(e) => {
            e.preventDefault();
            createProduct.mutate();
          }}
        >
          <h2 className="text-lg font-semibold">Add a product</h2>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Product name"
            className="min-h-11 w-full rounded-xl border px-3"
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="min-h-11 w-full rounded-xl border px-3"
          >
            <option value="">Choose category</option>
            {(categories.data ?? [])
              .filter((c) => c.is_active)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
          <input
            required
            min="0"
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Selling price PKR"
            className="min-h-11 w-full rounded-xl border px-3"
          />
          <button
            disabled={createProduct.isPending}
            className="rounded-full bg-[#29483D] px-5 py-2 text-sm text-white"
          >
            {createProduct.isPending ? "Saving…" : "Add product"}
          </button>
        </form>
        <form
          className="space-y-3 rounded-2xl border bg-white p-5"
          onSubmit={(e) => {
            e.preventDefault();
            createBatch.mutate();
          }}
        >
          <h2 className="text-lg font-semibold">Record a purchase</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              required
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="min-h-11 rounded-xl border px-3"
            >
              <option value="">Choose branch</option>
              {(branches.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="min-h-11 rounded-xl border px-3"
            >
              <option value="">Choose product</option>
              {(products.data ?? [])
                .filter((p) => p.is_active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
          <input
            required
            value={batchNo}
            onChange={(e) => setBatchNo(e.target.value)}
            placeholder="Batch / invoice reference"
            className="min-h-11 w-full rounded-xl border px-3"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs">
              Manufactured
              <input
                required
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border px-2"
              />
            </label>
            <label className="text-xs">
              Expires
              <input
                required
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border px-2"
              />
            </label>
            <label className="text-xs">
              Units purchased
              <input
                required
                min="1"
                type="number"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border px-2"
              />
            </label>
            <label className="text-xs">
              Alert at or below
              <input
                required
                min="0"
                type="number"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border px-2"
              />
            </label>
            <label className="text-xs">
              Cost per unit PKR
              <input
                min="0"
                type="number"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border px-2"
              />
            </label>
            <label className="text-xs">
              Supplier
              <input
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border px-2"
              />
            </label>
          </div>
          <button
            disabled={createBatch.isPending}
            className="rounded-full bg-[#29483D] px-5 py-2 text-sm text-white"
          >
            {createBatch.isPending ? "Saving…" : "Save purchase & stock"}
          </button>
        </form>
      </div>
      <section className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="text-lg font-semibold">Product categories</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(categories.data ?? [])
            .filter((c) => c.is_active)
            .map((c) => (
              <span key={c.id} className="rounded-full border px-3 py-1 text-sm">
                {c.name}
                <button
                  type="button"
                  onClick={() => void editCategory(c)}
                  className="ml-2 text-[#29483D]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Archive ${c.name}?`)) return;
                    await apiRequest(`/api/admin/retail/categories/${c.id}`, { method: "DELETE" });
                    await qc.invalidateQueries({ queryKey: ["admin-retail-categories"] });
                  }}
                  className="ml-2 text-rose-600"
                >
                  ×
                </button>
              </span>
            ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New category"
            className="min-h-10 rounded-xl border px-3"
          />
          <button
            type="button"
            onClick={() => void addCategory()}
            className="rounded-full border px-4 text-sm"
          >
            Add category
          </button>
        </div>
      </section>
      <section className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="text-lg font-semibold">Products</h2>
        {(products.data ?? []).map((p) => (
          <article
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b py-3"
          >
            <div>
              <p className="font-medium">
                {p.name} · {p.is_active ? "Active" : "Archived"}
              </p>
              <p className="text-sm text-muted-foreground">
                {categories.data?.find((c) => c.id === p.category_id)?.name ??
                  p.category ??
                  "Uncategorized"}{" "}
                · Rs. {p.price.toLocaleString()}
              </p>
            </div>
            {p.is_active && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void editProduct(p)}
                  className="rounded-full border px-3 py-1.5 text-sm"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void archiveProduct(p)}
                  className="rounded-full border px-3 py-1.5 text-sm text-rose-700"
                >
                  Archive
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Stock by branch</h2>
          <label className="text-sm">
            Month{" "}
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="ml-2 rounded-lg border px-2 py-1"
            />
          </label>
        </div>
        <div className="mt-3 space-y-3">
          {(batches.data ?? []).map((row) => (
            <article
              key={row.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4 ${row.stock_qty <= row.reorder_level ? "border-rose-300" : ""}`}
            >
              <div>
                <h3 className="font-semibold">
                  {row.retail_products?.name ?? "Retail item"} · {row.batch_no}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {branches.data?.find((b) => b.id === row.branch_id)?.name ?? row.branch_id} ·
                  Expires {row.expiry_date} · Stock {row.stock_qty} · Alert at {row.reorder_level}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void adjustStock(row)}
                className="rounded-full border px-4 py-2 text-sm"
              >
                Adjust stock / alert
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-7 rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-semibold">Purchase & stock history · {month}</h2>
        {(movements.data ?? []).map((row) => (
          <article key={row.id} className="border-b py-3 text-sm">
            <p className="flex flex-wrap justify-between gap-2 font-medium">
              {row.retail_products?.name ?? "Product"} · {row.movement_type} ·{" "}
              {row.direction < 0 ? "−" : "+"}
              {row.quantity} units <span>{row.movement_date}</span>
            </p>
            <p className="text-muted-foreground">
              {row.branches?.name ?? "Branch"}
              {row.supplier ? ` · ${row.supplier}` : ""}
              {row.unit_cost ? ` · Rs. ${row.unit_cost} each` : ""}
              {row.notes ? ` · ${row.notes}` : ""}
            </p>
          </article>
        ))}
        {!movements.data?.length && (
          <p className="py-4 text-sm text-muted-foreground">No stock movements this month.</p>
        )}
      </section>
    </section>
  );
}
