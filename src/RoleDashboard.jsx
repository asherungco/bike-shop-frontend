import { useEffect, useState } from "react";
import { apiRequest } from "./services/api.js";

const money = (centavos) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    (Number(centavos) || 0) / 100
  );

const dateTime = (value) => value ? new Date(value).toLocaleString() : "Not available";

function Panel({ id, title, description, children }) {
  return (
    <section id={id} className="scroll-mt-8 mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <div className="mb-5">
        <h2 className="text-xl font-black text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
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

export default function RoleDashboard({ currentUser }) {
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
      if (role === "admin") {
        setRequests(results[index++].data || []);
        setStaff(results[index++].data || []);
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

  async function updateOrder(orderId, status) {
    await perform(orderId, () => apiRequest(`/operations/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }), "Order status updated.");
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
    ? [{ id: "overview", label: "Overview" }, { id: "orders", label: "Customer Orders" }, { id: "bookings", label: "Repair Bookings" }, { id: "inventory", label: "Inventory" }, { id: "staff", label: "Staff Management" }, { id: "cancellations", label: "Cancellations" }]
    : role === "employee"
      ? [{ id: "overview", label: "Overview" }, { id: "orders", label: "Customer Orders" }, { id: "bookings", label: "Repair Bookings" }, { id: "inventory", label: "Inventory" }]
      : [{ id: "overview", label: "Overview" }, { id: "repairs", label: "Repair Workspace" }, { id: "inventory", label: "Inventory" }];

  if (loading) {
    return <main className="min-h-[65vh] bg-slate-100 px-6 py-16"><div className="mx-auto max-w-7xl text-slate-600">Loading {title.toLowerCase()}...</div></main>;
  }

  return (
    <main className="min-h-[70vh] bg-slate-100 px-4 py-8 md:px-6">
      <div className="mx-auto max-w-[1500px] lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
        <aside className="mb-6 rounded-2xl bg-slate-950 p-5 text-white shadow-xl lg:sticky lg:top-6 lg:mb-0 lg:h-fit">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 text-lg font-black text-slate-950">B</div>
            <div><p className="font-extrabold tracking-wide">BIKE SHOP</p><p className="text-xs text-slate-400">Operations portal</p></div>
          </div>
          <div className="mt-7 border-t border-white/10 pt-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
            <p className="mt-2 font-semibold">{currentUser.full_name || currentUser.email}</p>
            <span className="mt-1 inline-flex rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-bold capitalize text-emerald-300">{role}</span>
          </div>
          <nav className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1" aria-label="Dashboard sections">
            {navigation.map((item, index) => (
              <a key={item.id} href={`#${item.id}`} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white">
                <span className="w-5 text-center text-xs font-black text-emerald-400">{String(index + 1).padStart(2, "0")}</span>{item.label}
              </a>
            ))}
          </nav>
          <p className="mt-7 hidden border-t border-white/10 pt-4 text-xs leading-5 text-slate-500 lg:block">Use the sections to move between your daily tasks. Access is based on your account role.</p>
        </aside>
        <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-green-700">Bike Shop</p>
            <h1 className="mt-1 text-3xl font-black text-slate-900">{title}</h1>
            <p className="mt-2 text-slate-600">Welcome, {currentUser.full_name || currentUser.email}</p>
          </div>
          <button onClick={loadDashboard} className="rounded-lg bg-green-700 px-5 py-3 font-bold text-white hover:bg-green-800">Refresh Dashboard</button>
        </div>

        {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {role === "admin" && (
          <>
            <div id="overview" className="mt-6 grid scroll-mt-8 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Staff Accounts", staff.length],
                ["Inventory Products", inventory.length],
                ["Pending Cancellations", requests.length],
                ["Active Orders", orders.filter((o) => ["paid", "processing", "ready"].includes(o.status)).length],
              ].map(([label, value]) => <div key={label} className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></div>)}
            </div>

            <Panel id="orders" title="Customer Orders" description="Administrator overview of customer purchases and fulfillment progress.">
              {orders.length === 0 ? <Empty>No customer orders found.</Empty> : <div className="space-y-3">{orders.map((order) => {
                const next = order.status === "paid" ? "processing" : order.status === "processing" ? "ready" : order.status === "ready" ? "completed" : null;
                const label = next === "processing" ? "Start Processing" : next === "ready" ? "Mark Ready" : next === "completed" ? "Complete Order" : "";
                return <article key={order.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">Order #{String(order.id).slice(0, 8).toUpperCase()}</p><p className="text-sm text-slate-500">{order.users?.full_name || "Customer"} · {dateTime(order.created_at)}</p></div><Status>{order.status}</Status></div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><strong>{money(order.total_centavos)}</strong>{next && <button disabled={busy === order.id} onClick={() => updateOrder(order.id, next)} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{label}</button>}</div>
                </article>;
              })}</div>}
            </Panel>

            <Panel id="bookings" title="Repair Bookings" description="Administrator overview of repair appointments and front-desk actions.">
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

            <Panel id="staff" title="Staff Management" description="Create employee and mechanic accounts, and manage existing staff roles.">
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

            <Panel id="cancellations" title="Cancellation Requests" description="Only administrators can approve or reject customer cancellation requests.">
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
            <div id="overview" className="mt-6 grid scroll-mt-8 gap-4 sm:grid-cols-3">
              {[["Orders", orders.length], ["Repair Bookings", bookings.length], ["Repairs Ready for Payment", bookings.filter((b) => b.status === "ready_for_pickup").length]].map(([label, value]) => <div key={label} className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></div>)}
            </div>
            <Panel id="orders" title="Customer Orders" description="Process paid online orders and update fulfillment status.">
              {orders.length === 0 ? <Empty>No customer orders found.</Empty> : <div className="space-y-4">{orders.map((order) => {
                const next = order.status === "paid" ? "processing" : order.status === "processing" ? "ready" : order.status === "ready" ? "completed" : null;
                const label = next === "processing" ? "Start Processing" : next === "ready" ? "Mark Ready" : next === "completed" ? "Complete Order" : "";
                return <article key={order.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold">Order #{String(order.id).slice(0, 8).toUpperCase()}</p><p className="mt-1 text-sm text-slate-500">{order.users?.full_name || "Customer"} · {dateTime(order.created_at)}</p></div><Status>{order.status}</Status></div>
                  <div className="mt-3 space-y-1 text-sm">{(order.order_items || []).map((item) => <div key={item.id} className="flex justify-between gap-3"><span>{item.product_name} × {item.quantity}</span><span>{money(Number(item.unit_price_centavos) * Number(item.quantity))}</span></div>)}</div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><strong>{money(order.total_centavos)}</strong>{next && <button disabled={busy === order.id} onClick={() => updateOrder(order.id, next)} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{label}</button>}</div>
                </article>;
              })}</div>}
            </Panel>
            <Panel id="bookings" title="Repair Booking Desk" description="Confirm appointments, cancel bookings when necessary, and record payment after the mechanic marks a repair ready.">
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
            <div id="overview" className="mt-6 grid scroll-mt-8 gap-4 sm:grid-cols-3">
              {[["Awaiting Repair", bookings.filter((b) => b.status === "confirmed").length], ["In Repair", bookings.filter((b) => b.status === "in_repair").length], ["Ready for Pickup", bookings.filter((b) => b.status === "ready_for_pickup").length]].map(([label, value]) => <div key={label} className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></div>)}
            </div>
            <Panel id="repairs" title="Mechanic Repair Workspace" description="Work only on confirmed repairs. Start a repair, then enter the final cost when it is ready for customer pickup.">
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

        <Panel id="inventory" title="Inventory" description={role === "admin" ? "Review stock levels across the shop. Inventory administration remains restricted to administrators." : "Browse current product stock and availability. This section is view-only for your role."}>
          {inventory.length === 0 ? <Empty>No inventory products found.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500"><th className="p-3">Product</th><th className="p-3">SKU</th><th className="p-3">Stock</th><th className="p-3">Availability</th></tr></thead>
                <tbody>{inventory.map((product) => (
                  <tr key={product.id} className="border-b border-slate-100 last:border-0">
                    <td className="p-3 font-semibold text-slate-800">{product.name}</td>
                    <td className="p-3 text-slate-500">{product.sku || "—"}</td>
                    <td className="p-3 font-semibold tabular-nums">{product.stock_qty}</td>
                    <td className="p-3">{product.stock_qty === 0 ? <span className="font-semibold text-red-600">Out of stock</span> : product.stock_qty <= 5 ? <span className="font-semibold text-amber-600">Low stock</span> : <span className="font-semibold text-emerald-700">Available</span>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </Panel>
        </div>
      </div>
    </main>
  );
}
