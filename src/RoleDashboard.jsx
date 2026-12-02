import { useEffect, useState } from "react";
import { apiRequest } from "./services/api.js";

const money = (centavos) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    (Number(centavos) || 0) / 100
  );

const dateTime = (value) => value ? new Date(value).toLocaleString() : "Not available";

function Panel({ id, title, children, activeSection }) {
  if (activeSection !== id) return null;
  return (
    <section id={id} className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_12px_36px_rgba(15,23,42,0.06)] sm:mt-6 sm:p-6">
      <div className="mb-5">
        <h2 className="text-xl font-black text-slate-900">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Empty({ children }) {
  return <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">{children}</p>;
}

function Status({ children }) {
  return <span className="inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold capitalize text-slate-700">{String(children || "unknown").replaceAll("_", " ")}</span>;
}

export default function RoleDashboard({ currentUser, onProductChanged }) {
  const role = currentUser.role;
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [costs, setCosts] = useState({});
  const [staffForm, setStaffForm] = useState({ full_name: "", email: "", password: "", role: "employee" });
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newProduct, setNewProduct] = useState({ sku: "", name: "", category_id: "", kind: "bike", price: "", stock_qty: "0", description: "", image_url: "" });
  const [productImageFile, setProductImageFile] = useState(null);
  const [stockProductId, setStockProductId] = useState("");
  const [stockNewQty, setStockNewQty] = useState("");
  const [adminSaving, setAdminSaving] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const calls = [];
      if (role === "admin" || role === "employee") {
        calls.push(apiRequest("/operations/orders?limit=100"));
        calls.push(apiRequest("/bookings?limit=100"));
      } else {
        calls.push(apiRequest("/bookings?limit=100"));
      }
      calls.push(apiRequest("/operations/inventory"));
      if (role === "admin") {
        calls.push(apiRequest("/operations/cancellation-requests"));
        calls.push(apiRequest("/auth/staff"));
        calls.push(apiRequest("/categories"));
      }
      const results = await Promise.all(calls);
      let index = 0;
      if (role === "admin" || role === "employee") {
        setOrders(results[index++].data || []);
        setBookings(results[index++].data || []);
      } else {
        setBookings(results[index++].data || []);
        setOrders([]);
      }
      setInventory(results[index++].data || []);
      setStockProductId((current) => current || results[index - 1].data?.[0]?.id || "");
      if (role === "admin") {
        setRequests(results[index++].data || []);
        setStaff(results[index++].data || []);
        setCategories(results[index++].data || []);
      }
    } catch (err) {
      setError(err.message || "Unable to load dashboard information.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDashboard(); }, [role]);

  async function perform(key, request, successMessage) {
    try {
      setBusy(key);
      await request();
      if (successMessage) window.alert(successMessage);
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "The action could not be completed.");
    } finally {
      setBusy("");
    }
  }

  async function createStaff(event) {
    event.preventDefault();
    await perform("create-staff", async () => {
      await apiRequest("/auth/staff", {
        method: "POST",
        body: JSON.stringify(staffForm),
      });
      setStaffForm({ full_name: "", email: "", password: "", role: "employee" });
    }, "Staff account created.");
  }

  async function changeStaffRole(id, roleValue) {
    await perform(id, () => apiRequest(`/auth/staff/${id}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role: roleValue }),
    }), "Staff role updated.");
  }


  async function createProduct(event) {
    event.preventDefault();
    const price = Number(newProduct.price);
    const stock = Number(newProduct.stock_qty);
    if (!newProduct.sku.trim() || !newProduct.name.trim() || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      window.alert("Enter a SKU, product name, valid price, and whole-number stock quantity.");
      return;
    }
    try {
      setAdminSaving(true);
      let imageUrl = newProduct.image_url.trim() || null;
      if (productImageFile) {
        const imageUpload = await apiRequest("/products/images", {
          method: "POST",
          body: JSON.stringify({ image_data: await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
            reader.onerror = () => reject(new Error("Could not read the selected image."));
            reader.readAsDataURL(productImageFile);
          }), content_type: productImageFile.type, file_name: productImageFile.name })
        });
        imageUrl = imageUpload.data?.public_url || null;
        if (!imageUrl) throw new Error("No public image URL was returned.");
      }
      await apiRequest("/products", { method: "POST", body: JSON.stringify({
        sku: newProduct.sku.trim(), name: newProduct.name.trim(),
        category_id: newProduct.category_id ? Number(newProduct.category_id) : null,
        kind: newProduct.kind, price_centavos: Math.round(price * 100), stock_qty: stock,
        description: newProduct.description.trim(), requires_assembly: false, is_active: true, image_url: imageUrl
      }) });
      setNewProduct({ sku: "", name: "", category_id: "", kind: "bike", price: "", stock_qty: "0", description: "", image_url: "" });
      setProductImageFile(null);
      window.alert("Product created and published to the shop.");
      onProductChanged?.();
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to create product.");
    } finally {
      setAdminSaving(false);
    }
  }

  async function createCategory(event) {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (name.length < 2 || name.length > 80) {
      window.alert("Category names must be between 2 and 80 characters.");
      return;
    }
    try {
      setAdminSaving(true);
      await apiRequest("/categories", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      setNewCategoryName("");
      window.alert("Category created.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to create category.");
    } finally {
      setAdminSaving(false);
    }
  }

  async function removeCategory(category) {
    if (!window.confirm(`Delete the category "${category.name}"? Categories assigned to products cannot be deleted.`)) return;
    await perform(`category-${category.id}`, () => apiRequest(`/categories/${category.id}`, {
      method: "DELETE",
    }), "Category deleted.");
  }

  async function deactivateProduct(product) {
    if (!window.confirm(`Deactivate "${product.name}"? It will be removed from the customer-facing shop but retained in inventory records.`)) return;
    await perform(`product-${product.id}`, () => apiRequest(`/products/${product.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: false }),
    }), "Product deactivated and removed from the shop.");
    onProductChanged?.();
  }

  async function restockProduct(event) {
    event.preventDefault();
    const amount = Number(stockNewQty);
    const product = inventory.find((item) => String(item.id) === String(stockProductId));
    if (!product || !Number.isInteger(amount) || amount < 1) {
      window.alert("Choose a product and enter a whole-number quantity greater than zero.");
      return;
    }
    const nextQuantity = Number(product.stock_qty || 0) + amount;
    try {
      setAdminSaving(true);
      await apiRequest("/operations/inventory/adjust", { method: "PATCH", body: JSON.stringify({ product_id: stockProductId, new_qty: nextQuantity, reason: "Admin stock replenishment" }) });
      setStockNewQty("");
      window.alert(product.name + " restocked. New quantity: " + nextQuantity + ".");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to restock product.");
    } finally {
      setAdminSaving(false);
    }
  }

  async function updateOrder(orderId, status) {
    await perform(orderId, () => apiRequest(`/operations/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }), "Order status updated.");
  }

  async function removeOrderFromList(order) {
    if (!["completed", "cancelled", "expired"].includes(order.status)) return;
    if (!window.confirm("Remove this finished order from the active Customer Orders list? The order and payment records will be retained.")) return;
    await perform(`archive-order-${order.id}`, () => apiRequest(`/operations/orders/${order.id}`, {
      method: "DELETE",
    }), "Order removed from the active Customer Orders list.");
  }

  async function updateBooking(bookingId, status, finalCostPesos) {
    const body = { status };
    if (status === "ready_for_pickup") {
      const parsed = Number(finalCostPesos);
      if (String(finalCostPesos ?? "").trim() === "" || !Number.isFinite(parsed) || parsed < 0) {
        window.alert("Enter a valid repair cost before marking the repair ready.");
        return;
      }
      body.final_cost_centavos = Math.round(parsed * 100);
    }
    await perform(bookingId, () => apiRequest(`/bookings/${bookingId}/status`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }), status === "in_repair" ? "Repair started." : "Repair status updated.");
  }

  async function cancelBooking(bookingId) {
    await perform(bookingId, () => apiRequest(`/bookings/${bookingId}/cancel`, {
      method: "PATCH",
    }), "Booking cancelled.");
  }

  async function recordRepairPayment(bookingId) {
    await perform(bookingId, () => apiRequest(`/bookings/${bookingId}/payment`, {
      method: "PATCH",
      body: JSON.stringify({ payment_status: "paid" }),
    }), "Repair payment recorded.");
  }

  async function reviewCancellation(id, action) {
    const verb = action === "approve" ? "approve this request and cancel the order" : "reject this request";
    if (!window.confirm(`Are you sure you want to ${verb}?`)) return;
    await perform(id, () => apiRequest(`/operations/cancellation-requests/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    }), action === "approve"
      ? "Cancellation approved. Any required refund is pending manual processing."
      : "Cancellation request rejected.");
  }

  const title = role === "admin" ? "Admin Dashboard" : role === "employee" ? "Staff Workspace" : "Mechanic Workspace";
  const navigation = role === "admin"
    ? [
        { id: "overview", label: "Overview", category: "Workspace" },
        { id: "orders", label: "Customer Orders", category: "Sales" },
        { id: "bookings", label: "Repair Bookings", category: "Service" },
        { id: "inventory", label: "Inventory", category: "Stock" },
        { id: "staff", label: "Staff Management", category: "Administration" },
        { id: "cancellations", label: "Cancellations", category: "Administration" },
      ]
    : role === "employee"
      ? [
          { id: "overview", label: "Overview", category: "Workspace" },
          { id: "orders", label: "Customer Orders", category: "Sales" },
          { id: "bookings", label: "Repair Bookings", category: "Service" },
          { id: "inventory", label: "Inventory", category: "Stock" },
        ]
      : [
          { id: "overview", label: "Overview", category: "Workspace" },
          { id: "repairs", label: "Repair Workspace", category: "Service" },
          { id: "inventory", label: "Inventory", category: "Stock" },
        ];

  if (loading) {
    return <main className="min-h-[65vh] bg-slate-100 px-6 py-16"><div className="mx-auto max-w-7xl text-slate-600">Loading {title.toLowerCase()}...</div></main>;
  }

  return (
    <main data-role-dashboard="true" className="min-h-[70vh] bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.16),_transparent_42%),linear-gradient(180deg,#07111f_0%,#0b1727_55%,#0a1220_100%)] px-3 py-4 sm:px-5 sm:py-7 lg:px-6">
      <div className="mx-auto max-w-[1500px] lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-7">
        <aside className="mb-4 rounded-[1.5rem] border border-emerald-400/20 bg-slate-950/95 p-4 text-white shadow-2xl shadow-black/25 sm:mb-6 sm:p-5 lg:sticky lg:top-6 lg:mb-0 lg:h-fit">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 text-lg font-black text-slate-950">V</div>
            <div><p className="font-extrabold tracking-wide">VELOFORGE</p><p className="text-xs text-slate-400">Operations portal</p></div>
          </div>
          <div className="mt-7 border-t border-white/10 pt-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
            <p className="mt-2 font-semibold">{currentUser.full_name || currentUser.email}</p>
            <span className="mt-1 inline-flex rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-bold capitalize text-emerald-300">{role}</span>
          </div>
          <nav className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:mt-6 lg:grid-cols-1 lg:gap-1.5" aria-label="Dashboard sections">
            {navigation.map((item, index) => (
              <div key={item.id} className="min-w-0">
                {(index === 0 || navigation[index - 1].category !== item.category) && (
                  <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 lg:block">{item.category}</p>
                )}
                <button
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  aria-current={activeSection === item.id ? "page" : undefined}
                  className={`flex min-h-[54px] w-full min-w-0 items-center gap-2 rounded-xl border px-2.5 py-3 text-left text-[11px] font-bold leading-tight transition sm:px-3 sm:text-sm lg:min-h-11 lg:border-transparent lg:py-2.5 ${activeSection === item.id ? "border-emerald-300/40 bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/30" : "border-white/5 bg-slate-900/80 text-slate-300 hover:border-emerald-400/30 hover:bg-slate-800 hover:text-white lg:bg-transparent"}`}
                >
                  <span className={`w-5 text-center text-xs font-black ${activeSection === item.id ? "text-slate-950" : "text-emerald-400"}`}>{String(index + 1).padStart(2, "0")}</span>
                  {item.label}
                </button>
              </div>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">
        <div className="flex flex-col items-stretch justify-between gap-4 rounded-[1.5rem] border border-emerald-400/20 bg-slate-900/95 p-4 shadow-2xl shadow-black/20 backdrop-blur sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700">VeloForge · Operations</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          </div>
          <button onClick={loadDashboard} className="min-h-11 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/15 transition hover:bg-emerald-800">Refresh Dashboard</button>
        </div>

        {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {role === "admin" && (
          <>
            <div id="overview" hidden={activeSection !== "overview"} className="mt-5 grid scroll-mt-8 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
              {[
                ["Staff Accounts", staff.length],
                ["Inventory Products", inventory.length],
                ["Pending Cancellations", requests.length],
                ["Active Orders", orders.filter((o) => ["paid", "processing", "ready"].includes(o.status)).length],
              ].map(([label, value]) => <div key={label} className="rounded-2xl border border-white bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></div>)}
            </div>

            <Panel id="orders" activeSection={activeSection} title="Customer Orders" description="Administrator overview of customer purchases and fulfillment progress.">
              {orders.length === 0 ? <Empty>No customer orders found.</Empty> : <div className="space-y-3">{orders.map((order) => {
                const next = order.status === "paid" ? "processing" : order.status === "processing" ? "ready" : order.status === "ready" ? "completed" : null;
                const label = next === "processing" ? "Start Processing" : next === "ready" ? "Mark Ready" : next === "completed" ? "Complete Order" : "";
                return <article key={order.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">Order #{String(order.id).slice(0, 8).toUpperCase()}</p><p className="text-sm text-slate-500">{order.users?.full_name || "Customer"} · {dateTime(order.created_at)}</p></div><Status>{order.status}</Status></div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                    <strong>{money(order.total_centavos)}</strong>
                    <div className="flex flex-wrap gap-2">
                      {next && <button disabled={busy === order.id} onClick={() => updateOrder(order.id, next)} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{label}</button>}
                      {["completed", "cancelled", "expired"].includes(order.status) && <button type="button" disabled={busy === `archive-order-${order.id}`} onClick={() => removeOrderFromList(order)} className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50">{busy === `archive-order-${order.id}` ? "Removing..." : "Remove from list"}</button>}
                    </div>
                  </div>
                </article>;
              })}</div>}
            </Panel>

            <Panel id="bookings" activeSection={activeSection} title="Repair Bookings" description="Administrator overview of repair appointments and front-desk actions.">
              {bookings.length === 0 ? <Empty>No repair bookings found.</Empty> : <div className="space-y-3">{bookings.map((booking) => {
                const canConfirm = ["held", "pending"].includes(booking.status);
                const canCancel = ["held", "pending", "confirmed"].includes(booking.status);
                return <article key={booking.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">{booking.service_slots?.service_types?.name || "Repair Service"}</p><p className="text-sm text-slate-500">{booking.users?.full_name || "Customer"} · {dateTime(booking.service_slots?.starts_at)}</p></div><Status>{booking.status}</Status></div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {canConfirm && <button disabled={busy === booking.id} onClick={() => updateBooking(booking.id, "confirmed")} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Confirm Booking</button>}
                    {canCancel && <button disabled={busy === booking.id} onClick={() => cancelBooking(booking.id)} className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50">Cancel Booking</button>}
                    {booking.status === "ready_for_pickup" && booking.payment_status !== "paid" && <button disabled={busy === booking.id} onClick={() => recordRepairPayment(booking.id)} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Record Payment Received</button>}
                  </div>
                </article>;
              })}</div>}
            </Panel>

            <Panel id="staff" activeSection={activeSection} title="Staff Management" description="Create employee and mechanic accounts, and manage existing staff roles.">
              <form onSubmit={createStaff} className="grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-2">
                <input required minLength={2} placeholder="Full name" value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                <input required type="email" placeholder="Email address" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                <input required type="password" minLength={8} placeholder="Temporary password (8+ characters)" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                <div className="flex gap-2">
                  <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm">
                    <option value="employee">Employee</option><option value="mechanic">Mechanic</option>
                  </select>
                  <button disabled={busy === "create-staff"} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy === "create-staff" ? "Creating..." : "Create Staff"}</button>
                </div>
              </form>
              {staff.length === 0 ? <Empty>No staff accounts found.</Empty> : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b text-slate-500"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Created</th></tr></thead>
                    <tbody>{staff.map((person) => <tr key={person.id} className="border-b last:border-0">
                      <td className="p-3 font-semibold">{person.full_name || "—"}</td><td className="p-3">{person.email}</td>
                      <td className="p-3">{person.role === "admin" ? <Status>admin</Status> : <select value={person.role} onChange={(e) => changeStaffRole(person.id, e.target.value)} disabled={busy === person.id} className="rounded-lg border border-slate-200 bg-white px-2 py-2"><option value="employee">Employee</option><option value="mechanic">Mechanic</option></select>}</td>
                      <td className="p-3 text-slate-500">{dateTime(person.created_at)}</td>
                    </tr>)}</tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel id="cancellations" activeSection={activeSection} title="Cancellation Requests" description="Only administrators can approve or reject customer cancellation requests.">
              {requests.length === 0 ? <Empty>No pending cancellation requests.</Empty> : <div className="space-y-4">{requests.map((request) => <article key={request.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">Order #{String(request.order_id).slice(0, 8).toUpperCase()}</p><p className="text-sm text-slate-500">{request.users?.full_name || "Customer"} · {request.users?.email || ""}</p></div><Status>pending</Status></div>
                <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">{request.reason}</p>
                <p className="mt-2 text-sm text-slate-500">Total: {money(request.orders?.total_centavos)}</p>
                <div className="mt-4 flex flex-wrap gap-2"><button disabled={busy === request.id} onClick={() => reviewCancellation(request.id, "approve")} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Approve & Cancel</button><button disabled={busy === request.id} onClick={() => reviewCancellation(request.id, "reject")} className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50">Reject</button></div>
              </article>)}</div>}
            </Panel>


          </>
        )}

        {role === "employee" && (
          <>
            <div id="overview" hidden={activeSection !== "overview"} className="mt-5 grid scroll-mt-8 gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-4">
              {[["Orders", orders.length], ["Repair Bookings", bookings.length], ["Repairs Ready for Payment", bookings.filter((b) => b.status === "ready_for_pickup").length]].map(([label, value]) => <div key={label} className="rounded-2xl border border-white bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></div>)}
            </div>
            <Panel id="orders" activeSection={activeSection} title="Customer Orders" description="Process paid online orders and update fulfillment status.">
              {orders.length === 0 ? <Empty>No customer orders found.</Empty> : <div className="space-y-4">{orders.map((order) => {
                const next = order.status === "paid" ? "processing" : order.status === "processing" ? "ready" : order.status === "ready" ? "completed" : null;
                const label = next === "processing" ? "Start Processing" : next === "ready" ? "Mark Ready" : next === "completed" ? "Complete Order" : "";
                return <article key={order.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold">Order #{String(order.id).slice(0, 8).toUpperCase()}</p><p className="mt-1 text-sm text-slate-500">{order.users?.full_name || "Customer"} · {dateTime(order.created_at)}</p></div><Status>{order.status}</Status></div>
                  <div className="mt-3 space-y-1 text-sm">{(order.order_items || []).map((item) => <div key={item.id} className="flex justify-between gap-3"><span>{item.product_name} × {item.quantity}</span><span>{money(Number(item.unit_price_centavos) * Number(item.quantity))}</span></div>)}</div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                    <strong>{money(order.total_centavos)}</strong>
                    <div className="flex flex-wrap gap-2">
                      {next && <button disabled={busy === order.id} onClick={() => updateOrder(order.id, next)} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{label}</button>}
                      {["completed", "cancelled", "expired"].includes(order.status) && <button type="button" disabled={busy === `archive-order-${order.id}`} onClick={() => removeOrderFromList(order)} className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50">{busy === `archive-order-${order.id}` ? "Removing..." : "Remove from list"}</button>}
                    </div>
                  </div>
                </article>;
              })}</div>}
            </Panel>
            <Panel id="bookings" activeSection={activeSection} title="Repair Booking Desk" description="Confirm appointments, cancel bookings when necessary, and record payment after the mechanic marks a repair ready.">
              {bookings.length === 0 ? <Empty>No repair bookings found.</Empty> : <div className="space-y-4">{bookings.map((booking) => {
                const canConfirm = ["held", "pending"].includes(booking.status);
                const canCancel = ["held", "pending", "confirmed"].includes(booking.status);
                return <article key={booking.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">{booking.service_slots?.service_types?.name || "Repair Service"}</p><p className="text-sm text-slate-500">{booking.users?.full_name || "Customer"} · {booking.users?.email || ""}</p></div><Status>{booking.status}</Status></div>
                  <p className="mt-2 text-sm text-slate-600">{booking.problem_description || booking.bike_description || "No repair notes."}</p>
                  <p className="mt-2 text-xs text-slate-500">Appointment: {dateTime(booking.service_slots?.starts_at)}</p>
                  {booking.status === "ready_for_pickup" && <p className="mt-2 font-bold text-green-700">Repair cost: {money(booking.final_cost_centavos)} · Payment: {booking.payment_status || "unpaid"}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {canConfirm && <button disabled={busy === booking.id} onClick={() => updateBooking(booking.id, "confirmed")} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Confirm Booking</button>}
                    {canCancel && <button disabled={busy === booking.id} onClick={() => cancelBooking(booking.id)} className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50">Cancel Booking</button>}
                    {booking.status === "ready_for_pickup" && booking.payment_status !== "paid" && <button disabled={busy === booking.id} onClick={() => recordRepairPayment(booking.id)} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Record Payment Received</button>}
                  </div>
                </article>;
              })}</div>}
            </Panel>
          </>
        )}

        {role === "mechanic" && (
          <>
            <div id="overview" hidden={activeSection !== "overview"} className="mt-5 grid scroll-mt-8 gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-4">
              {[["Awaiting Repair", bookings.filter((b) => b.status === "confirmed").length], ["In Repair", bookings.filter((b) => b.status === "in_repair").length], ["Ready for Pickup", bookings.filter((b) => b.status === "ready_for_pickup").length]].map(([label, value]) => <div key={label} className="rounded-2xl border border-white bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></div>)}
            </div>
            <Panel id="repairs" activeSection={activeSection} title="Mechanic Repair Workspace" description="Work only on confirmed repairs. Start a repair, then enter the final cost when it is ready for customer pickup.">
              {bookings.filter((b) => ["confirmed", "in_repair", "ready_for_pickup"].includes(b.status)).length === 0 ? <Empty>No active repair jobs are assigned right now.</Empty> : <div className="space-y-4">{bookings.filter((b) => ["confirmed", "in_repair", "ready_for_pickup"].includes(b.status)).map((booking) => <article key={booking.id} className="rounded-xl border border-slate-200 p-5">
                <div className="flex flex-wrap justify-between gap-2"><div><p className="text-lg font-bold">{booking.service_slots?.service_types?.name || "Repair Service"}</p><p className="mt-1 text-sm text-slate-600">{booking.users?.full_name || "Customer"}</p></div><Status>{booking.status}</Status></div>
                <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-xs font-bold uppercase text-slate-500">Appointment</p><p className="mt-1 text-sm font-semibold">{dateTime(booking.service_slots?.starts_at)}</p></div><div><p className="text-xs font-bold uppercase text-slate-500">Bike</p><p className="mt-1 text-sm font-semibold">{booking.bikes?.nickname || booking.bike_description || "Customer bike"}</p></div></div>
                <p className="mt-4 text-sm leading-6 text-slate-700"><strong>Reported problem:</strong> {booking.problem_description || "No problem description provided."}</p>
                {booking.status === "confirmed" && <button disabled={busy === booking.id} onClick={() => updateBooking(booking.id, "in_repair")} className="mt-4 rounded-lg bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Start Repair</button>}
                {booking.status === "in_repair" && <div className="mt-4 flex flex-wrap items-end gap-3"><label className="min-w-48 flex-1 text-sm font-semibold">Final repair cost (₱)<input type="number" min="0" step="0.01" value={costs[booking.id] ?? (booking.final_cost_centavos == null ? "" : Number(booking.final_cost_centavos) / 100)} onChange={(e) => setCosts((current) => ({ ...current, [booking.id]: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-3" /></label><button disabled={busy === booking.id} onClick={() => updateBooking(booking.id, "ready_for_pickup", costs[booking.id] ?? (booking.final_cost_centavos == null ? "" : Number(booking.final_cost_centavos) / 100))} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Mark Ready & Set Cost</button></div>}
                {booking.status === "ready_for_pickup" && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-800">Ready for pickup · Final cost: {money(booking.final_cost_centavos)} · Waiting for front-desk payment.</p>}
              </article>)}</div>}
            </Panel>
          </>
        )}

        <Panel id="inventory" activeSection={activeSection} title="Inventory">
          {role === "admin" && (
            <div className="mb-7 grid gap-5 xl:grid-cols-2">
              <form onSubmit={createProduct} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-lg font-black">Add Product</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input required value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} placeholder="SKU" className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                  <input required value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} placeholder="Product name" className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                  <select value={newProduct.category_id} onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option value="">No category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
                  <select value={newProduct.kind} onChange={(e) => setNewProduct({ ...newProduct, kind: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option value="bike">Bike</option><option value="part">Part</option><option value="accessory">Accessory</option></select>
                  <input required type="number" min="0" step="0.01" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} placeholder="Price (PHP)" className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                  <input required type="number" min="0" step="1" value={newProduct.stock_qty} onChange={(e) => setNewProduct({ ...newProduct, stock_qty: e.target.value })} placeholder="Initial stock" className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                </div>
                <label className="block rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400">
                  <span className="mb-2 block text-xs font-black uppercase tracking-wider text-emerald-300">Product image</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setProductImageFile(e.target.files?.[0] || null)} className="block w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-950/70 p-2 text-sm text-slate-300 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-emerald-500 file:px-4 file:py-2 file:text-sm file:font-bold file:text-slate-950 file:transition-colors hover:file:bg-emerald-400" />
                  <span className="mt-2 block text-xs font-medium text-slate-400">{productImageFile?.name || "Choose a JPG, PNG, WEBP, or GIF image."}</span>
                </label>
                <input value={newProduct.image_url} onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })} placeholder="Or paste product image URL" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                <textarea value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} rows={2} placeholder="Product description" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                <button disabled={adminSaving} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{adminSaving ? "Saving..." : "Add Product"}</button>
              </form>
              <form onSubmit={restockProduct} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-lg font-black">Restock Inventory</h3>
                <select required value={stockProductId} onChange={(e) => setStockProductId(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option value="">Select product</option>{inventory.map((product) => <option key={product.id} value={product.id}>{product.name} — Current: {product.stock_qty}</option>)}</select>
                <input required type="number" min="1" step="1" value={stockNewQty} onChange={(e) => setStockNewQty(e.target.value)} placeholder="Quantity to add" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm" />
                <button disabled={adminSaving || !inventory.length} className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{adminSaving ? "Updating..." : "Add Stock"}</button>
              </form>
              <section className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900/80 p-5 text-slate-100 xl:col-span-2">
                <div>
                  <h3 className="text-lg font-black text-white">Category Management</h3>
                  <p className="mt-1 text-sm text-slate-400">Create and manage the categories customers see in the shop.</p>
                </div>
                <form onSubmit={createCategory} className="flex flex-col gap-3 sm:flex-row">
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name"
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white placeholder:text-slate-500"
                  />
                  <button disabled={adminSaving} className="rounded-lg bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">
                    {adminSaving ? "Saving..." : "Add Category"}
                  </button>
                </form>
                {categories.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-700 px-4 py-5 text-center text-sm text-slate-400">No categories yet. Add your first category above.</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((category) => (
                      <div key={category.id} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3">
                        <span className="truncate text-sm font-semibold text-slate-100">{category.name}</span>
                        <button
                          type="button"
                          disabled={busy === `category-${category.id}`}
                          onClick={() => removeCategory(category)}
                          className="shrink-0 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
                        >
                          {busy === `category-${category.id}` ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-xs text-slate-500">A category linked to any product is protected. Reassign those products before deleting it.</p>
              </section>
            </div>
          )}

          {inventory.length === 0 ? <Empty>No inventory products found.</Empty> : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {inventory.map((product) => (
                <article key={product.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="flex h-48 items-center justify-center bg-slate-50 p-4">
                    {product.image_url ? (
                      <img src={product.image_url} alt={product.name} loading="lazy" className="h-full w-full object-contain" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm font-medium text-slate-400">No product image</div>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900">{product.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">{product.sku || "No SKU"}{product.kind ? ` · ${String(product.kind).replaceAll("_", " ")}` : ""}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${product.stock_qty === 0 ? "bg-red-50 text-red-700" : product.stock_qty <= 5 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                        {product.stock_qty === 0 ? "Out of stock" : product.stock_qty <= 5 ? "Low stock" : "Available"}
                      </span>
                    </div>
                    <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4">
                      <div><p className="text-xs text-slate-500">Available stock</p><p className="mt-1 text-2xl font-black tabular-nums text-slate-900">{product.stock_qty}</p></div>
                      <p className="text-sm font-bold text-slate-700">{money(product.price_centavos)}</p>
                    </div>
                    {role === "admin" && (
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          disabled={busy === `product-${product.id}`}
                          onClick={() => deactivateProduct(product)}
                          className="w-full rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-500/15 disabled:opacity-50"
                        >
                          {busy === `product-${product.id}` ? "Deactivating..." : "Deactivate Product"}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </Panel>
        </div>
      </div>
    </main>
  );
}
