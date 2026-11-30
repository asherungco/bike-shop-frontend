import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "./services/api.js";

const money = (centavos) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    (Number(centavos) || 0) / 100
  );
const dateTime = (value) => value ? new Date(value).toLocaleString() : "Not available";
const shortId = (value) => String(value || "").slice(0, 8).toUpperCase();
const statusLabel = (value) => String(value || "unknown").replaceAll("_", " ");

function Status({ children }) {
  const value = String(children || "unknown");
  const tone = ["paid", "completed", "ready", "ready_for_pickup", "confirmed"].includes(value)
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
    : ["pending", "held", "processing", "in_repair"].includes(value)
      ? "bg-amber-50 text-amber-700 ring-amber-200"
      : ["cancelled", "rejected", "failed"].includes(value)
        ? "bg-rose-50 text-rose-700 ring-rose-200"
        : "bg-slate-100 text-slate-600 ring-slate-200";
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ring-1 ring-inset ${tone}`}>{statusLabel(value)}</span>;
}

function Section({ title, description, action, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-xl font-extrabold tracking-tight text-slate-900">{title}</h2>{description && <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ title, description }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center"><div className="text-2xl">📋</div><p className="mt-2 font-bold text-slate-800">{title}</p><p className="mt-1 text-sm text-slate-500">{description}</p></div>;
}

function Metric({ label, value, detail, icon }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-slate-500">{label}</p><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-lg">{icon}</span></div><p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{value}</p>{detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}</div>;
}

function ActionButton({ children, onClick, disabled, variant = "primary" }) {
  const styles = variant === "danger"
    ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
    : variant === "secondary"
      ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      : variant === "blue"
        ? "bg-blue-700 text-white hover:bg-blue-800"
        : "bg-emerald-700 text-white hover:bg-emerald-800";
  return <button type="button" disabled={disabled} onClick={onClick} className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles}`}>{children}</button>;
}

export default function RoleDashboard({ currentUser }) {
  const role = currentUser.role;
  const isAdmin = role === "admin";
  const isEmployee = role === "employee";
  const title = isAdmin ? "Admin Dashboard" : isEmployee ? "Employee Dashboard" : "Mechanic Workspace";
  const navigation = isAdmin
    ? [{ id: "overview", label: "Overview", icon: "▦" }, { id: "orders", label: "Customer Orders", icon: "🛍", countKey: "orders" }, { id: "repairs", label: "Repair Bookings", icon: "🔧", countKey: "bookings" }, { id: "staff", label: "Staff Management", icon: "👥", countKey: "staff" }, { id: "cancellations", label: "Cancellation Requests", icon: "↩", countKey: "requests" }, { id: "inventory", label: "Inventory", icon: "📦", countKey: "inventory" }]
    : isEmployee
      ? [{ id: "overview", label: "Overview", icon: "▦" }, { id: "orders", label: "Customer Orders", icon: "🛍", countKey: "orders" }, { id: "repairs", label: "Repair Booking Desk", icon: "🔧", countKey: "bookings" }]
      : [{ id: "overview", label: "Overview", icon: "▦" }, { id: "repairs", label: "My Repair Jobs", icon: "🔧", countKey: "bookings" }];
  const [activeSection, setActiveSection] = useState("overview");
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
      if (isAdmin || isEmployee) {
        calls.push(apiRequest("/operations/orders?limit=100"));
        calls.push(apiRequest("/bookings?limit=100"));
      } else {
        calls.push(apiRequest("/bookings?limit=100"));
      }
      if (isAdmin) {
        calls.push(apiRequest("/operations/inventory"));
        calls.push(apiRequest("/operations/cancellation-requests"));
        calls.push(apiRequest("/auth/staff"));
      }
      const results = await Promise.all(calls);
      let index = 0;
      if (isAdmin || isEmployee) {
        setOrders(results[index++].data || []);
        setBookings(results[index++].data || []);
      } else {
        setBookings(results[index++].data || []);
        setOrders([]);
      }
      if (isAdmin) {
        setInventory(results[index++].data || []);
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
      await apiRequest("/auth/staff", { method: "POST", body: JSON.stringify(staffForm) });
      setStaffForm({ full_name: "", email: "", password: "", role: "employee" });
    }, "Staff account created.");
  }

  async function changeStaffRole(id, roleValue) {
    await perform(id, () => apiRequest(`/auth/staff/${id}/role`, { method: "PATCH", body: JSON.stringify({ role: roleValue }) }), "Staff role updated.");
  }

  async function updateOrder(orderId, status) {
    await perform(orderId, () => apiRequest(`/operations/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }), "Order status updated.");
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
    await perform(bookingId, () => apiRequest(`/bookings/${bookingId}/status`, { method: "PATCH", body: JSON.stringify(body) }), status === "in_repair" ? "Repair started." : "Repair status updated.");
  }

  async function cancelBooking(bookingId) {
    if (!window.confirm("Cancel this repair booking?")) return;
    await perform(bookingId, () => apiRequest(`/bookings/${bookingId}/cancel`, { method: "PATCH" }), "Booking cancelled.");
  }

  async function recordRepairPayment(bookingId) {
    if (!window.confirm("Confirm that the customer has paid for this repair?")) return;
    await perform(bookingId, () => apiRequest(`/bookings/${bookingId}/payment`, { method: "PATCH", body: JSON.stringify({ payment_status: "paid" }) }), "Repair payment recorded.");
  }

  async function reviewCancellation(id, action) {
    const verb = action === "approve" ? "approve this request and cancel the order" : "reject this request";
    if (!window.confirm(`Are you sure you want to ${verb}?`)) return;
    await perform(id, () => apiRequest(`/operations/cancellation-requests/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }), action === "approve" ? "Cancellation approved. Any required refund is pending manual processing." : "Cancellation request rejected.");
  }

  const activeOrders = orders.filter((o) => ["paid", "processing", "ready"].includes(o.status));
  const repairQueue = bookings.filter((b) => ["held", "pending", "confirmed", "in_repair", "ready_for_pickup"].includes(b.status));
  const mechanicJobs = bookings.filter((b) => ["confirmed", "in_repair", "ready_for_pickup"].includes(b.status));
  const counts = { orders: orders.length, bookings: bookings.length, staff: staff.length, requests: requests.length, inventory: inventory.length };
  const activeNav = navigation.find((item) => item.id === activeSection) || navigation[0];

  const orderCards = (showItems = false) => orders.length === 0 ? <Empty title="No customer orders yet" description="New customer purchases will appear here." /> : (
    <div className="space-y-4">{orders.map((order) => {
      const next = order.status === "paid" ? "processing" : order.status === "processing" ? "ready" : order.status === "ready" ? "completed" : null;
      const label = next === "processing" ? "Start Processing" : next === "ready" ? "Mark Ready for Pickup" : next === "completed" ? "Complete Order" : "";
      return <article key={order.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-extrabold text-slate-900">Order #{shortId(order.id)}</p><p className="mt-1 text-sm text-slate-500">{order.users?.full_name || "Customer"} · {dateTime(order.created_at)}</p></div><Status>{order.status}</Status></div>
        {showItems && <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3">{(order.order_items || []).map((item) => <div key={item.id} className="flex justify-between gap-3 text-sm"><span className="text-slate-700">{item.product_name} × {item.quantity}</span><span className="font-semibold text-slate-800">{money(Number(item.unit_price_centavos) * Number(item.quantity))}</span></div>)}</div>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><div><p className="text-xs text-slate-400">Order total</p><p className="text-lg font-black text-slate-900">{money(order.total_centavos)}</p></div>{next && <ActionButton disabled={busy === order.id} onClick={() => updateOrder(order.id, next)}>{label}</ActionButton>}</div>
      </article>;
    })}</div>
  );

  const bookingCards = (mechanicOnly = false) => {
    const list = mechanicOnly ? mechanicJobs : bookings;
    if (!list.length) return <Empty title={mechanicOnly ? "No active repair jobs" : "No repair bookings yet"} description={mechanicOnly ? "Confirmed repair jobs will show up here when they are ready to be worked on." : "Customer repair appointments will appear here."} />;
    return <div className="space-y-4">{list.map((booking) => {
      const canConfirm = ["held", "pending"].includes(booking.status);
      const canCancel = ["held", "pending", "confirmed"].includes(booking.status);
      return <article key={booking.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-extrabold text-slate-900">{booking.service_slots?.service_types?.name || "Repair Service"}</p><p className="mt-1 text-sm text-slate-500">{booking.users?.full_name || "Customer"} · {booking.users?.email || ""}</p></div><Status>{booking.status}</Status></div>
        <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2"><div><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Appointment</p><p className="mt-1 text-sm font-semibold text-slate-800">{dateTime(booking.service_slots?.starts_at)}</p></div><div><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Bike</p><p className="mt-1 text-sm font-semibold text-slate-800">{booking.bikes?.nickname || booking.bike_description || "Customer bike"}</p></div></div>
        <p className="mt-3 text-sm leading-6 text-slate-600"><strong className="text-slate-800">Reported issue:</strong> {booking.problem_description || "No repair notes provided."}</p>
        {(booking.status === "ready_for_pickup" || booking.final_cost_centavos != null) && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">Repair cost: {money(booking.final_cost_centavos)} <span className="font-medium">· Payment: {booking.payment_status || "unpaid"}</span></p>}
        {!mechanicOnly && <div className="mt-4 flex flex-wrap gap-2">
          {canConfirm && <ActionButton disabled={busy === booking.id} onClick={() => updateBooking(booking.id, "confirmed")}>Confirm Booking</ActionButton>}
          {canCancel && <ActionButton variant="danger" disabled={busy === booking.id} onClick={() => cancelBooking(booking.id)}>Cancel Booking</ActionButton>}
          {booking.status === "ready_for_pickup" && booking.payment_status !== "paid" && <ActionButton variant="blue" disabled={busy === booking.id} onClick={() => recordRepairPayment(booking.id)}>Confirm Payment Received</ActionButton>}
          {booking.payment_status === "paid" && <span className="self-center text-sm font-bold text-emerald-700">✓ Payment recorded</span>}
        </div>}
        {mechanicOnly && booking.status === "confirmed" && <div className="mt-4"><ActionButton variant="blue" disabled={busy === booking.id} onClick={() => updateBooking(booking.id, "in_repair")}>Start Repair</ActionButton></div>}
        {mechanicOnly && booking.status === "in_repair" && <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"><label className="flex-1 text-sm font-bold text-slate-700">Final repair cost (₱)<input type="number" min="0" step="0.01" value={costs[booking.id] ?? (booking.final_cost_centavos == null ? "" : Number(booking.final_cost_centavos) / 100)} onChange={(e) => setCosts((current) => ({ ...current, [booking.id]: e.target.value }))} placeholder="Enter final amount" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label><ActionButton disabled={busy === booking.id} onClick={() => updateBooking(booking.id, "ready_for_pickup", costs[booking.id] ?? (booking.final_cost_centavos == null ? "" : Number(booking.final_cost_centavos) / 100))}>Mark Ready & Save Cost</ActionButton></div>}
        {mechanicOnly && booking.status === "ready_for_pickup" && <p className="mt-4 text-sm font-semibold text-emerald-700">Repair complete. Waiting for the employee to confirm payment.</p>}
      </article>;
    })}</div>;
  };

  if (loading) return <main className="min-h-[70vh] bg-slate-50 px-4 py-16"><div className="mx-auto max-w-7xl"><div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" /><div className="mt-6 grid gap-4 sm:grid-cols-3"><div className="h-28 animate-pulse rounded-2xl bg-slate-200" /><div className="h-28 animate-pulse rounded-2xl bg-slate-200" /><div className="h-28 animate-pulse rounded-2xl bg-slate-200" /></div></div></main>;

  return (
    <main className="min-h-[75vh] bg-slate-50 px-4 py-7 md:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><p className="text-xs font-extrabold uppercase tracking-[0.24em] text-emerald-300">Bike Shop · Staff Portal</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1><p className="mt-2 text-sm text-slate-300">Welcome back, {currentUser.full_name || currentUser.email}</p></div>
            <button onClick={loadDashboard} className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/20">↻ Refresh data</button>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-slate-300"><span className="rounded-full bg-white/10 px-3 py-1.5 capitalize">{role} access</span><span className="rounded-full bg-white/10 px-3 py-1.5">Updated when you refresh</span></div>
        </header>

        {error && <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">{error}</div>}

        <nav aria-label="Dashboard sections" className="mt-6 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <div className="flex gap-2 overflow-x-auto">{navigation.map((item) => <button key={item.id} onClick={() => setActiveSection(item.id)} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${activeSection === item.id ? "bg-emerald-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}><span>{item.icon}</span><span>{item.label}</span>{item.countKey && <span className={`rounded-full px-2 py-0.5 text-[11px] ${activeSection === item.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>{counts[item.countKey]}</span>}</button>)}</div>
        </nav>

        <div className="mt-6">
          {activeSection === "overview" && <>
            <div className="mb-6"><h2 className="text-xl font-extrabold text-slate-900">At a glance</h2><p className="mt-1 text-sm text-slate-500">A quick summary of the work and tasks in your dashboard.</p></div>
            {isAdmin && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Staff Accounts" value={staff.length} detail="Employees and mechanics" icon="👥" /><Metric label="Products in Inventory" value={inventory.length} detail="Products currently listed" icon="📦" /><Metric label="Cancellation Requests" value={requests.length} detail="Requests waiting for review" icon="↩️" /><Metric label="Active Orders" value={activeOrders.length} detail="Paid and being fulfilled" icon="🛍️" /></div>}
            {isEmployee && <div className="grid gap-4 sm:grid-cols-3"><Metric label="Customer Orders" value={orders.length} detail="All orders in the system" icon="🛍️" /><Metric label="Repair Bookings" value={bookings.length} detail="All customer appointments" icon="🔧" /><Metric label="Awaiting Payment" value={bookings.filter((b) => b.status === "ready_for_pickup" && b.payment_status !== "paid").length} detail="Repairs ready at the front desk" icon="💳" /></div>}
            {!isAdmin && !isEmployee && <div className="grid gap-4 sm:grid-cols-3"><Metric label="Awaiting Repair" value={bookings.filter((b) => b.status === "confirmed").length} detail="Confirmed jobs ready to start" icon="🧰" /><Metric label="In Progress" value={bookings.filter((b) => b.status === "in_repair").length} detail="Jobs currently being repaired" icon="🔧" /><Metric label="Ready for Pickup" value={bookings.filter((b) => b.status === "ready_for_pickup").length} detail="Completed repair jobs" icon="✅" /></div>}
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-extrabold text-slate-900">Quick guide</h3>
                {isAdmin ? <ul className="mt-3 space-y-3 text-sm text-slate-600"><li><strong>Customer Orders:</strong> Monitor purchases and fulfillment.</li><li><strong>Repair Bookings:</strong> Confirm appointments and oversee payments.</li><li><strong>Staff Management:</strong> Add employee and mechanic accounts.</li><li><strong>Cancellation Requests:</strong> Review customer requests and decide approve or reject.</li><li><strong>Inventory:</strong> Check product stock levels.</li></ul> : isEmployee ? <ul className="mt-3 space-y-3 text-sm text-slate-600"><li><strong>Customer Orders:</strong> Move paid orders through processing, ready for pickup, and completed.</li><li><strong>Repair Booking Desk:</strong> Confirm appointments and record payment after a mechanic finishes the repair.</li><li><strong>Payment rule:</strong> Only confirm payment after the customer has actually paid at the store.</li></ul> : <ul className="mt-3 space-y-3 text-sm text-slate-600"><li><strong>My Repair Jobs:</strong> Open confirmed jobs assigned to the repair queue.</li><li><strong>Start Repair:</strong> Change a confirmed job to in repair.</li><li><strong>Finish Repair:</strong> Enter the final cost and mark the job ready for pickup.</li></ul>}
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5"><h3 className="font-extrabold text-emerald-950">Needs your attention</h3>
                {isAdmin ? <div className="mt-3 space-y-2 text-sm text-emerald-900"><p>• {requests.length} cancellation request(s) to review</p><p>• {orders.filter((o) => o.status === "paid").length} paid order(s) ready for processing</p><p>• {bookings.filter((b) => ["held", "pending"].includes(b.status)).length} repair booking(s) awaiting confirmation</p></div> : isEmployee ? <div className="mt-3 space-y-2 text-sm text-emerald-900"><p>• {orders.filter((o) => o.status === "paid").length} paid order(s) ready for processing</p><p>• {bookings.filter((b) => ["held", "pending"].includes(b.status)).length} booking(s) awaiting confirmation</p><p>• {bookings.filter((b) => b.status === "ready_for_pickup" && b.payment_status !== "paid").length} repair payment(s) to confirm</p></div> : <div className="mt-3 space-y-2 text-sm text-emerald-900"><p>• {bookings.filter((b) => b.status === "confirmed").length} confirmed job(s) waiting to start</p><p>• {bookings.filter((b) => b.status === "in_repair").length} job(s) currently in repair</p></div>}
              </div>
            </div>
            {isAdmin && <div className="mt-6"><Section title="Recent customer orders" description="Latest orders at a glance." action={<button onClick={() => setActiveSection("orders")} className="text-sm font-bold text-emerald-700 hover:text-emerald-900">View all orders →</button>}>{orders.length ? <div className="space-y-3">{orders.slice(0, 3).map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"><div><p className="font-bold text-slate-800">Order #{shortId(order.id)}</p><p className="text-xs text-slate-500">{order.users?.full_name || "Customer"}</p></div><div className="flex items-center gap-3"><Status>{order.status}</Status><strong>{money(order.total_centavos)}</strong></div></div>)}</div> : <Empty title="No orders yet" description="New customer orders will appear here." />}</Section></div>}
          </>}

          {activeSection === "orders" && (isAdmin || isEmployee) && <Section title="Customer Orders" description="Track customer purchases and move each paid order through the fulfillment process.">{orderCards(isEmployee)}</Section>}

          {activeSection === "repairs" && <Section title={isAdmin ? "Repair Bookings" : isEmployee ? "Repair Booking Desk" : "My Repair Jobs"} description={isAdmin ? "Oversee repair appointments and front-desk actions." : isEmployee ? "Confirm appointments and record payment only after the repair is ready and the customer has paid." : "Work through confirmed repair jobs, record the final repair cost, and mark completed jobs ready for pickup."}>{bookingCards(!isAdmin && !isEmployee)}</Section>}

          {activeSection === "staff" && isAdmin && <Section title="Staff Management" description="Create employee and mechanic accounts, then manage existing staff roles.">
            <form onSubmit={createStaff} className="grid gap-3 rounded-2xl bg-slate-50 p-4 md:grid-cols-2">
              <label className="text-xs font-bold text-slate-600">Full name<input required minLength={2} placeholder="e.g. Juan Dela Cruz" value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
              <label className="text-xs font-bold text-slate-600">Email address<input required type="email" placeholder="name@example.com" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
              <label className="text-xs font-bold text-slate-600">Temporary password<input required type="password" minLength={8} placeholder="At least 8 characters" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
              <div className="flex items-end gap-2"><label className="flex-1 text-xs font-bold text-slate-600">Account type<select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal"><option value="employee">Employee</option><option value="mechanic">Mechanic</option></select></label><button disabled={busy === "create-staff"} className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{busy === "create-staff" ? "Creating..." : "Add Staff Member"}</button></div>
            </form>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-extrabold text-slate-900">Existing staff</h3><p className="text-sm text-slate-500">{staff.length} account(s)</p></div></div>
            {!staff.length ? <div className="mt-4"><Empty title="No staff accounts found" description="Use the form above to add your first employee or mechanic." /></div> : <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Created</th></tr></thead><tbody>{staff.map((person) => <tr key={person.id} className="border-t border-slate-100"><td className="p-4 font-bold text-slate-800">{person.full_name || "—"}</td><td className="p-4 text-slate-600">{person.email}</td><td className="p-4">{person.role === "admin" ? <Status>admin</Status> : <select value={person.role} onChange={(e) => changeStaffRole(person.id, e.target.value)} disabled={busy === person.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2"><option value="employee">Employee</option><option value="mechanic">Mechanic</option></select>}</td><td className="p-4 text-slate-500">{dateTime(person.created_at)}</td></tr>)}</tbody></table></div>}
          </Section>}

          {activeSection === "cancellations" && isAdmin && <Section title="Cancellation Requests" description="Review customer requests. Approving a request cancels the order; any required refund remains pending manual processing.">
            {!requests.length ? <Empty title="No cancellation requests" description="Customer cancellation requests will appear here for review." /> : <div className="space-y-4">{requests.map((request) => <article key={request.id} className="rounded-2xl border border-slate-200 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-extrabold text-slate-900">Order #{shortId(request.order_id)}</p><p className="mt-1 text-sm text-slate-500">{request.users?.full_name || "Customer"} · {request.users?.email || ""}</p></div><Status>pending</Status></div><div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Customer's reason</p><p className="mt-1 text-sm leading-6 text-slate-700">{request.reason || "No reason provided."}</p></div><p className="mt-3 text-sm font-bold text-slate-800">Order total: {money(request.orders?.total_centavos)}</p><div className="mt-4 flex flex-wrap gap-2"><ActionButton disabled={busy === request.id} onClick={() => reviewCancellation(request.id, "approve")}>Approve & Cancel Order</ActionButton><ActionButton variant="danger" disabled={busy === request.id} onClick={() => reviewCancellation(request.id, "reject")}>Reject Request</ActionButton></div></article>)}</div>}
          </Section>}

          {activeSection === "inventory" && isAdmin && <Section title="Inventory Management" description="Monitor product stock levels and quickly spot items that need restocking.">
            {!inventory.length ? <Empty title="No inventory products found" description="Products will appear here when they are available in the catalog." /> : <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-4">Product</th><th className="p-4">SKU</th><th className="p-4">Stock</th><th className="p-4">Stock status</th></tr></thead><tbody>{inventory.map((product) => <tr key={product.id} className="border-t border-slate-100"><td className="p-4 font-bold text-slate-800">{product.name}</td><td className="p-4 text-slate-500">{product.sku || "—"}</td><td className="p-4 font-bold">{product.stock_qty}</td><td className="p-4"><Status>{product.stock_qty === 0 ? "out of stock" : product.stock_qty <= 5 ? "low stock" : "available"}</Status></td></tr>)}</tbody></table></div>}
          </Section>}
        </div>
        <p className="mt-8 text-center text-xs text-slate-400">Bike Shop Staff Portal · Use the section tabs above to navigate your workspace.</p>
      </div>
    </main>
  );
}
