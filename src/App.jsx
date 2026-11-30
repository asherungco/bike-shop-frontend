import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";
import {
  Bike,
  Search,
  ShoppingBag,
  Menu,
  ArrowRight,
  Wrench,
  ShieldCheck,
  Truck,
  ChevronRight,
  X,
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  LogOut,
} from "lucide-react";
import { apiRequest } from "./services/api.js";
import RoleDashboard from "./RoleDashboard.jsx";
import { supabase } from "./supabase.js";

const categoryIcons = {
  Bikes: "🚵",
  "Wheels & Tires": "🛞",
  Brakes: "⚙️",
  Drivetrain: "⛓️",
  Accessories: "🪖",
};

function formatPrice(priceCentavos) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(priceCentavos || 0) / 100);
}


function AIBikeAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [needs, setNeeds] = useState("");
  const [budget, setBudget] = useState("");
  const [preferredKind, setPreferredKind] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [message, setMessage] = useState("");

  async function getRecommendations(event) {
    event.preventDefault();

    if (needs.trim().length < 5) {
      setError("Please describe your riding needs (at least 5 characters).");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    setRecommendations([]);

    try {
      const result = await apiRequest("/ai/recommendations", {
        method: "POST",
        body: JSON.stringify({
          needs: needs.trim(),
          ...(budget.trim()
            ? { budget_centavos: Math.round(Number(budget) * 100) }
            : {}),
          ...(preferredKind
            ? { preferred_kind: preferredKind }
            : {}),
        }),
      });

      const items = result.data?.recommendations || [];
      setRecommendations(items);
      setMessage(
        items.length
          ? "Here are some bikes and products that match your needs!"
          : "We couldn't find products matching those preferences. Try adjusting your budget or requirements."
      );
    } catch (err) {
      setError(err.message || "Unable to get recommendations. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-[100]">
      {isOpen && (
        <div className="mb-4 flex max-h-[75vh] w-[min(380px,calc(100vw-40px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-green-700 px-5 py-4 text-white">
            <div>
              <h2 className="font-black">AI Bike Assistant</h2>
              <p className="text-xs text-green-100">
                Find the right ride for you
              </p>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="rounded-full px-3 py-1 text-xl hover:bg-green-800"
              aria-label="Close assistant"
            >
              ×
            </button>
          </div>

          <div className="space-y-4 overflow-y-auto p-5">
            <p className="text-sm leading-relaxed text-slate-600">
              Hello! Tell me what kind of riding you plan to do, and I'll
              recommend products from our available inventory.
            </p>

            <form onSubmit={getRecommendations} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-bold">
                  What do you need a bike for?
                </label>
                <textarea
                  value={needs}
                  onChange={(e) => setNeeds(e.target.value)}
                  placeholder="Example: I need a mountain bike for trails and weekend rides..."
                  maxLength={1000}
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-green-600"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold">
                  Budget (₱) — optional
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="Example: 15000"
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold">
                  Preferred product type
                </label>
                <select
                  value={preferredKind}
                  onChange={(e) => setPreferredKind(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-green-600"
                >
                  <option value="">No preference</option>
                  <option value="bike">Bike</option>
                  <option value="accessory">Accessory</option>
                  <option value="part">Part</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-800 disabled:opacity-50"
              >
                {loading ? "Finding recommendations..." : "Find My Bike"}
              </button>
            </form>

            {error && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {message && (
              <p className="text-sm font-semibold text-slate-700">
                {message}
              </p>
            )}

            {recommendations.map((item) => {
              const product = item.product;

              return (
                <div
                  key={product.id}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  {product.image_url && (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-36 w-full bg-slate-100 object-contain"
                    />
                  )}

                  <div className="p-3">
                    <h3 className="font-bold text-slate-900">
                      {product.name}
                    </h3>

                    <p className="mt-1 text-sm font-bold text-green-700">
                      {new Intl.NumberFormat("en-PH", {
                        style: "currency",
                        currency: "PHP",
                      }).format(product.price_centavos / 100)}
                    </p>

                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      {item.reason}
                    </p>

                    <Link
                      to={`/product/${product.id}`}
                      onClick={() => setIsOpen(false)}
                      className="mt-3 inline-block text-sm font-bold text-green-700 hover:underline"
                    >
                      View Product →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="ml-auto flex items-center gap-2 rounded-full bg-green-700 px-5 py-4 font-bold text-white shadow-xl transition hover:bg-green-800"
      >
        <span className="text-xl">✦</span>
        <span>AI Bike Assistant</span>
      </button>
    </div>
  );
}



function App() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("bike_shop_user")) || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    async function loadStoreData() {
      try {
        setLoading(true);
        setError("");

        const [categoryResponse, firstPage] = await Promise.all([
          apiRequest("/categories"),
          apiRequest("/products"),
        ]);

        const loadedCategories = categoryResponse.data || [];
        const allProducts = [...(firstPage.data || [])];
        const totalPages = firstPage.pagination?.pages || 1;

        for (let page = 2; page <= totalPages; page++) {
          const response = await apiRequest(`/products?page=${page}`);
          allProducts.push(...(response.data || []));
        }

        const categoryMap = new Map(
          loadedCategories.map((category) => [
            String(category.id),
            category.name,
          ])
        );

        const activeProducts = allProducts
          .filter((product) => product.is_active)
          .map((product) => ({
            ...product,
            category:
              categoryMap.get(String(product.category_id)) || "Other",
          }));

        setCategories(loadedCategories);
        setProducts(activeProducts);
      } catch (err) {
        console.error("Store loading error:", err);
        setError(err.message || "Unable to load store products.");
      } finally {
        setLoading(false);
      }
    }

    loadStoreData();
  }, []);

  function addToCart(product) {
    if (!currentUser) {
      window.alert(
        "Please log in or create an account to add products to your cart."
      );
      return;
    }

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.id === product.id
      );

      if (existing) {
        return currentCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...currentCart, { ...product, quantity: 1 }];
    });
  }

  function updateQuantity(productId, amount) {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(productId) {
    setCart((currentCart) =>
      currentCart.filter((item) => item.id !== productId)
    );
  }

  async function handleLogout() {
    const confirmed = window.confirm(
      "Are you sure you want to sign out?"
    );

    if (!confirmed) return;

    try {
      await supabase.auth.signOut();
    } finally {
      localStorage.removeItem("bike_shop_token");
      localStorage.removeItem("bike_shop_user");
      setCurrentUser(null);
    }
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white text-slate-900">
        <Header
          cartCount={cartCount}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        {loading ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center">
            <Bike size={42} className="animate-pulse text-green-700" />
            <p className="mt-4 font-semibold text-slate-600">
              Loading Bike Shop...
            </p>
          </div>
        ) : error ? (
          <div className="mx-auto max-w-xl px-6 py-24 text-center">
            <h2 className="text-2xl font-black text-red-700">
              Unable to load store
            </h2>
            <p className="mt-3 text-slate-500">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-green-700 px-6 py-3 font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : (
          <Routes>
            <Route
              path="/dashboard"
              element={
                currentUser &&
                ["admin", "employee", "mechanic"].includes(currentUser.role)
                  ? <RoleDashboard currentUser={currentUser} />
                  : <Navigate to="/login" replace />
              }
            />

            <Route
              path="/"
              element={
                <HomePage
                  categories={categories}
                  products={products}
                />
              }
            />

            <Route
              path="/shop"
              element={
                <ShopPage
                  products={products}
                  categories={categories}
                  addToCart={addToCart}
                  currentUser={currentUser}
                />
              }
            />

            <Route
              path="/product/:id"
              element={
                <ProductPage
                  products={products}
                  addToCart={addToCart}
                />
              }
            />

            <Route
              path="/cart"
              element={
                currentUser ? (
                  <CartPage
                    cart={cart}
                    updateQuantity={updateQuantity}
                    removeFromCart={removeFromCart}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            <Route
              path="/my-orders"
              element={
                currentUser?.role === "customer"
                  ? <MyOrdersPage />
                  : <Navigate to="/login" replace />
              }
            />

            <Route path="/services" element={<ServicesPage />} />

            <Route
              path="/login"
              element={<LoginPage onLogin={setCurrentUser} />}
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}

        <AIBikeAssistant />
        <Footer />
      </div>
    </BrowserRouter>
  );
}





function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState("");

  async function loadOrders() {
    try {
      setLoading(true);
      setError("");
      const response = await apiRequest("/orders?limit=100");
      setOrders(response.data || []);
    } catch (err) {
      setError(err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function submitCancellationRequest(orderId) {
    const reason = (reasons[orderId] || "").trim();
    if (reason.length < 5) {
      setError("Please enter a cancellation reason of at least 5 characters.");
      return;
    }

    try {
      setSubmitting(orderId);
      setError("");
      await apiRequest(`/orders/${orderId}/cancellation-request`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      setReasons((current) => ({ ...current, [orderId]: "" }));
      window.alert("Your cancellation request was sent to the shop admin.");
      await loadOrders();
    } catch (err) {
      setError(err.message || "Unable to submit the cancellation request.");
    } finally {
      setSubmitting("");
    }
  }

  if (loading) {
    return <main className="mx-auto max-w-5xl px-6 py-20 text-center">Loading your orders...</main>;
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-5xl px-6 py-12">
      <h1 className="text-3xl font-black">My Orders</h1>
      <p className="mt-2 text-slate-500">Track your purchases and request cancellation for eligible orders.</p>

      {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      {orders.length === 0 ? (
        <p className="mt-10 rounded-xl border border-slate-200 p-8 text-center text-slate-500">You have no orders yet.</p>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const request = order.order_cancellation_requests?.[0];
            const canRequest = order.sales_channel === "online" && ["paid", "processing", "ready"].includes(order.status) && !request;
            const paymentStatus = order.payments?.[0]?.status || "not available";

            return (
              <article key={order.id} className="rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold">Order #{String(order.id).slice(0, 8).toUpperCase()}</h2>
                    <p className="mt-1 text-sm text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-bold capitalize">{order.status.replaceAll("_", " ")}</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <p>Payment: <strong className="capitalize">{paymentStatus.replaceAll("_", " ")}</strong></p>
                  <p>Total: <strong>{formatPrice(order.total_centavos)}</strong></p>
                </div>

                <div className="mt-4 space-y-2 border-t pt-4">
                  {(order.order_items || []).map((item) => (
                    <div key={item.id} className="flex justify-between gap-3 text-sm">
                      <span>{item.product_name} × {item.quantity}</span>
                      <span>{formatPrice(Number(item.unit_price_centavos) * Number(item.quantity))}</span>
                    </div>
                  ))}
                </div>

                {request && (
                  <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    Cancellation request: <strong className="capitalize">{request.status}</strong>
                  </p>
                )}

                {canRequest && (
                  <div className="mt-5 border-t pt-4">
                    <label className="block text-sm font-bold text-slate-700" htmlFor={`cancel-reason-${order.id}`}>Reason for cancellation</label>
                    <textarea
                      id={`cancel-reason-${order.id}`}
                      value={reasons[order.id] || ""}
                      onChange={(event) => setReasons((current) => ({ ...current, [order.id]: event.target.value }))}
                      maxLength={500}
                      rows={2}
                      placeholder="Tell us why you want to cancel this order."
                      className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-green-600"
                    />
                    <button
                      onClick={() => submitCancellationRequest(order.id)}
                      disabled={submitting === order.id}
                      className="mt-3 rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                    >
                      {submitting === order.id ? "Sending..." : "Request Cancellation"}
                    </button>
                    <p className="mt-2 text-xs text-slate-500">Your order will not be cancelled immediately. An admin must review your request.</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

function StaffDashboard({ currentUser }) {
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [cancellationRequests, setCancellationRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  const formatMoney = (centavos) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format((Number(centavos) || 0) / 100);

  const formatDate = (date) =>
    date ? new Date(date).toLocaleString() : "Not available";

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const [orderResponse, bookingResponse, inventoryResponse] =
        await Promise.all([
          apiRequest("/operations/orders?limit=100"),
          apiRequest("/bookings?limit=100"),
          apiRequest("/operations/inventory"),
        ]);

      setOrders(orderResponse.data || []);
      setBookings(bookingResponse.data || []);
      setInventory(inventoryResponse.data || []);

      if (currentUser.role === "admin") {
        const requestResponse = await apiRequest("/operations/cancellation-requests");
        setCancellationRequests(requestResponse.data || []);
      } else {
        setCancellationRequests([]);
      }
    } catch (err) {
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function updateOrderStatus(orderId, status) {
    const labels = {
      processing: "start processing this order",
      ready: "mark this order as ready",
      completed: "complete this order",
    };

    if (!window.confirm(`Are you sure you want to ${labels[status]}?`)) {
      return;
    }

    try {
      setUpdating(orderId);

      await apiRequest(`/operations/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      window.alert("Order updated successfully.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to update order.");
      await loadDashboard();
    } finally {
      setUpdating("");
    }
  }

  async function reviewCancellationRequest(requestId, action) {
    const label = action === "approve" ? "approve this cancellation and cancel the order" : "reject this cancellation request";
    if (!window.confirm(`Are you sure you want to ${label}?`)) return;

    try {
      setUpdating(requestId);
      await apiRequest(`/operations/cancellation-requests/${requestId}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      window.alert(action === "approve"
        ? "Cancellation approved. Any required Maya refund is now pending manual processing."
        : "Cancellation request rejected.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to review cancellation request.");
      await loadDashboard();
    } finally {
      setUpdating("");
    }
  }

  async function updateBookingStatus(bookingId, status) {
    const action =
      status === "confirmed" ? "confirm this booking" : "cancel this booking";

    if (!window.confirm(`Are you sure you want to ${action}?`)) {
      return;
    }

    try {
      setUpdating(bookingId);

      await apiRequest(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      window.alert("Booking updated successfully.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to update booking.");
      await loadDashboard();
    } finally {
      setUpdating("");
    }
  }

  function getOrderActions(status) {
    switch (status) {
      case "paid":
        return [
          { status: "processing", label: "Start Processing", color: "bg-blue-700" },
        ];

      case "processing":
        return [
          { status: "ready", label: "Mark Ready", color: "bg-green-700" },
          { status: "cancelled", label: "Cancel Order", color: "bg-red-600" },
        ];

      case "ready":
        return [
          { status: "completed", label: "Complete Order", color: "bg-green-700" },
        ];

      case "pending_payment":
        return [];

      default:
        return [];
    }
  }

  const paidOrders = orders.filter((order) =>
    ["paid", "processing", "ready"].includes(order.status)
  ).length;

  const activeBookings = bookings.filter((booking) =>
    ["held", "confirmed"].includes(booking.status)
  ).length;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 md:px-6">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900">
              Staff Dashboard
            </h1>

            <p className="mt-2 text-slate-600">
              Welcome, {currentUser.full_name || currentUser.email}
            </p>

            <p className="font-bold capitalize text-green-700">
              {currentUser.role}
            </p>
          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="rounded-lg bg-green-700 px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Dashboard"}
          </button>
        </div>

        {loading ? (
          <p className="mt-10 text-slate-500">
            Loading dashboard...
          </p>
        ) : error ? (
          <div className="mt-8 rounded-xl bg-white p-6 text-red-600">
            {error}
            <button
              onClick={loadDashboard}
              className="ml-3 font-bold underline"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {/* DASHBOARD SUMMARY */}
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">Total Orders</p>
                <p className="mt-2 text-3xl font-black">
                  {orders.length}
                </p>
              </div>

              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">Orders to Process</p>
                <p className="mt-2 text-3xl font-black">
                  {paidOrders}
                </p>
              </div>

              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">Total Bookings</p>
                <p className="mt-2 text-3xl font-black">
                  {bookings.length}
                </p>
              </div>

              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">Active Bookings</p>
                <p className="mt-2 text-3xl font-black">
                  {activeBookings}
                </p>
              </div>
            </div>

            {/* CUSTOMER ORDERS */}
            <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Customer Orders
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    View customer purchases and process paid orders.
                  </p>
                </div>

                <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold">
                  {orders.length} orders
                </span>
              </div>

              {orders.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-semibold text-slate-700">
                    No customer orders yet.
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    New customer orders will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {orders.map((order) => {
                    const actions = getOrderActions(order.status);
                    const isUpdating = updating === order.id;

                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-slate-200 p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="text-lg font-bold">
                              Order #{String(order.id).slice(0, 8).toUpperCase()}
                            </p>

                            <p className="mt-1 font-semibold text-slate-800">
                              {order.users?.full_name || "Customer"}
                            </p>

                            <p className="text-sm text-slate-500">
                              {order.users?.email || "No email available"}
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                              Placed: {formatDate(order.created_at)}
                            </p>
                          </div>

                          <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold capitalize">
                            {order.status.replaceAll("_", " ")}
                          </span>
                        </div>

                        <div className="mt-5 rounded-lg bg-slate-50 p-4">
                          <p className="mb-3 font-bold text-slate-800">
                            Order Items
                          </p>

                          {order.order_items?.length > 0 ? (
                            <div className="space-y-2">
                              {order.order_items.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex justify-between gap-3 text-sm"
                                >
                                  <span className="text-slate-700">
                                    {item.product_name} × {item.quantity}
                                  </span>

                                  <span className="font-semibold">
                                    {formatMoney(
                                      Number(item.unit_price_centavos) *
                                        Number(item.quantity)
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500">
                              No item details available.
                            </p>
                          )}

                          <div className="mt-4 flex justify-between border-t pt-3">
                            <span className="font-bold">Order Total</span>
                            <span className="font-black">
                              {formatMoney(order.total_centavos)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4">
                          <p className="mb-3 text-sm font-bold text-slate-700">
                            Staff Actions
                          </p>

                          {actions.length > 0 ? (
                            <div className="flex flex-wrap gap-3">
                              {actions.map((action) => (
                                <button
                                  key={action.status}
                                  onClick={() =>
                                    updateOrderStatus(
                                      order.id,
                                      action.status
                                    )
                                  }
                                  disabled={isUpdating}
                                  className={`${action.color} rounded-lg px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50`}
                                >
                                  {isUpdating
                                    ? "Updating..."
                                    : action.label}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500">
                              {order.status === "pending_payment"
                                ? "Waiting for the customer's payment. Processing will become available after successful payment."
                                : "This order has no further staff actions."}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {currentUser.role === "admin" && (
              <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Cancellation Requests</h2>
                    <p className="mt-1 text-sm text-slate-500">Review customer requests. Only admins can approve cancellations.</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800">{cancellationRequests.length} pending</span>
                </div>

                {cancellationRequests.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">No pending cancellation requests.</p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {cancellationRequests.map((request) => (
                      <article key={request.id} className="rounded-xl border border-slate-200 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-bold">Order #{String(request.order_id).slice(0, 8).toUpperCase()}</p>
                            <p className="mt-1 text-sm text-slate-600">{request.users?.full_name || "Customer"} · {request.users?.email || "No email"}</p>
                            <p className="mt-1 text-xs text-slate-500">Requested: {formatDate(request.requested_at)}</p>
                          </div>
                          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">Pending review</span>
                        </div>
                        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{request.reason}</p>
                        <p className="mt-3 text-sm font-semibold">Order status: <span className="capitalize">{request.orders?.status || "Unknown"}</span> · Total: {formatMoney(request.orders?.total_centavos)}</p>
                        <div className="mt-4 flex flex-wrap gap-3">
                          <button onClick={() => reviewCancellationRequest(request.id, "approve")} disabled={updating === request.id} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Approve & Cancel Order</button>
                          <button onClick={() => reviewCancellationRequest(request.id, "reject")} disabled={updating === request.id} className="rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-700 disabled:opacity-50">Reject Request</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* REPAIR BOOKINGS */}
            <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Repair Bookings
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Review customer repair appointments and manage bookings.
                  </p>
                </div>

                <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold">
                  {bookings.length} bookings
                </span>
              </div>

              {bookings.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-semibold text-slate-700">
                    No repair bookings yet.
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Customer appointments will appear here after they book.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {bookings.map((booking) => {
                    const isHeld = booking.status === "held";
                    const isConfirmed = booking.status === "confirmed";

                    const holdExpired =
                      isHeld &&
                      (!booking.held_until ||
                        new Date(booking.held_until).getTime() <= Date.now());

                    const canConfirm = isHeld && !holdExpired;
                    const canCancel = isHeld || isConfirmed;
                    const isUpdating = updating === booking.id;

                    return (
                      <div
                        key={booking.id}
                        className="rounded-xl border border-slate-200 p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="text-lg font-bold">
                              {booking.service_slots?.service_types?.name ||
                                "Repair Service"}
                            </p>

                            <p className="mt-1 font-semibold text-slate-800">
                              {booking.users?.full_name || "Customer"}
                            </p>

                            <p className="text-sm text-slate-500">
                              {booking.users?.email || "No email available"}
                            </p>
                          </div>

                          <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold capitalize">
                            {holdExpired
                              ? "Hold expired"
                              : booking.status}
                          </span>
                        </div>

                        <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold uppercase text-slate-500">
                              Appointment
                            </p>
                            <p className="mt-1 font-semibold">
                              {formatDate(
                                booking.service_slots?.starts_at
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase text-slate-500">
                              Booking Created
                            </p>
                            <p className="mt-1 font-semibold">
                              {formatDate(booking.created_at)}
                            </p>
                          </div>

                          {booking.bikes && (
                            <div className="sm:col-span-2">
                              <p className="text-xs font-semibold uppercase text-slate-500">
                                Customer Bike
                              </p>
                              <p className="mt-1 font-semibold">
                                {booking.bikes.nickname || "Customer Bike"}
                                {booking.bikes.wheel_size
                                  ? ` • ${booking.bikes.wheel_size}`
                                  : ""}
                                {booking.bikes.frame_size
                                  ? ` • ${booking.bikes.frame_size}`
                                  : ""}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-4">
                          <p className="mb-3 text-sm font-bold text-slate-700">
                            Staff Actions
                          </p>

                          {canConfirm || canCancel ? (
                            <div className="flex flex-wrap gap-3">
                              {canConfirm && (
                                <button
                                  onClick={() =>
                                    updateBookingStatus(
                                      booking.id,
                                      "confirmed"
                                    )
                                  }
                                  disabled={isUpdating}
                                  className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                                >
                                  {isUpdating
                                    ? "Updating..."
                                    : "Confirm Booking"}
                                </button>
                              )}

                              {canCancel && (
                                <button
                                  onClick={() =>
                                    updateBookingStatus(
                                      booking.id,
                                      "cancelled"
                                    )
                                  }
                                  disabled={isUpdating}
                                  className="rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                                >
                                  {isUpdating
                                    ? "Updating..."
                                    : "Cancel Booking"}
                                </button>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500">
                              {holdExpired
                                ? "This hold has expired. The customer needs to book another appointment."
                                : "No further staff actions available."}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* INVENTORY */}
            <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900">
                Inventory
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View stock levels. Stock adjustments are reserved for Admin.
              </p>

              {inventory.length === 0 ? (
                <p className="py-6 text-slate-500">
                  No inventory found.
                </p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b text-sm text-slate-500">
                        <th className="p-3">Product</th>
                        <th className="p-3">SKU</th>
                        <th className="p-3">Stock</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {inventory.map((product) => (
                        <tr key={product.id} className="border-b">
                          <td className="p-3 font-semibold">
                            {product.name}
                          </td>

                          <td className="p-3">
                            {product.sku || "—"}
                          </td>

                          <td className="p-3">
                            {product.stock_qty}
                          </td>

                          <td className="p-3">
                            {product.stock_qty === 0
                              ? "Out of stock"
                              : product.stock_qty <= 5
                                ? "Low stock"
                                : "Available"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}







function LoginPage({ onLogin }) {
  const navigate = useNavigate();

  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


useEffect(() => {
  async function finishGoogleLogin() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session?.access_token) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await apiRequest("/auth/google", {
        method: "POST",
        body: JSON.stringify({
          access_token: data.session.access_token
        })
      });

      localStorage.setItem("bike_shop_token", result.data.token);
      localStorage.setItem(
        "bike_shop_user",
        JSON.stringify(result.data.user)
      );

      onLogin(result.data.user);
      navigate("/");
    } catch (err) {
      setError(err.message || "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  finishGoogleLogin();
}, [onLogin, navigate]);



async function handleGoogleLogin() {
  setLoading(true);
  setError("");
  setSuccess("");

  const { error } = await supabase.auth.signInWithOAuth({
  provider: "google",
  options: {
    redirectTo: `${window.location.origin}/login`,
    queryParams: {
      prompt: "select_account"
    }
  }
});

  if (error) {
    setError(error.message || "Google sign-in failed.");
    setLoading(false);
  }
}


  async function handleSubmit(e) {
  e.preventDefault();

  setLoading(true);
  setError("");
  setSuccess("");

  try {
    if (isRegistering) {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
        }),
      });

      setSuccess("Account created! Signing you in...");

      const loginResult = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem("bike_shop_token", loginResult.data.token);
      localStorage.setItem(
        "bike_shop_user",
        JSON.stringify(loginResult.data.user)
      );

      onLogin(loginResult.data.user);
      navigate("/");
    } else {
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem("bike_shop_token", result.data.token);
      localStorage.setItem(
        "bike_shop_user",
        JSON.stringify(result.data.user)
      );

      onLogin(result.data.user);

      navigate(
        ["admin", "employee", "mechanic"].includes(result.data.user.role)
          ? "/dashboard"
          : "/"
      );
    }
  } catch (err) {
    setError(err.message || "Authentication failed. Please try again.");
  } finally {
    setLoading(false);
  }
}
  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-slate-50 px-5 py-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 shadow-xl sm:p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-700 text-white">
            <Bike size={34} />
          </div>

          <h1 className="text-3xl font-black text-slate-900">
            {isRegistering ? "Create Account" : "Welcome Back"}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {isRegistering
              ? "Join Bike Shop and find your perfect ride."
              : "Sign in to continue to Bike Shop."}
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegistering && (
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-100"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-3.5 font-bold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : isRegistering
                ? "Create Account"
                : "Sign In"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

<div className="my-6 flex items-center gap-3">
  <div className="h-px flex-1 bg-slate-200"></div>
  <span className="text-xs font-semibold uppercase text-slate-400">
    Or continue with
  </span>
  <div className="h-px flex-1 bg-slate-200"></div>
</div>

<button
  type="button"
  onClick={handleGoogleLogin}
  disabled={loading}
  className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-3.5 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
>
  <img
    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
    alt="Google"
    className="h-5 w-5"
  />
  Continue with Google
</button>

        <div className="mt-7 text-center text-sm text-slate-500">
          {isRegistering
            ? "Already have an account?"
            : "Don't have an account?"}

          <button
            type="button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError("");
              setSuccess("");
            }}
            className="ml-2 font-bold text-green-700 hover:text-green-800"
          >
            {isRegistering ? "Sign In" : "Register"}
          </button>
        </div>

        <button
          onClick={() => navigate("/")}
          className="mt-5 flex w-full items-center justify-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-green-700"
        >
          <ArrowLeft size={16} />
          Back to Shop
        </button>
      </div>
    </main>
  );
}



function Header({ cartCount, currentUser, onLogout }) {
  const [mobileMenu, setMobileMenu] = useState(false);

const navLinks = [
  { name: "Home", path: "/" },
  { name: "Shop", path: "/shop" },
  { name: "Services", path: "/services" },
  ...(currentUser?.role === "customer" ? [{ name: "My Orders", path: "/my-orders" }] : []),
  ...(currentUser &&
  ["admin", "employee", "mechanic"].includes(currentUser.role)
    ? [{ name: "Dashboard", path: "/dashboard" }]
    : []),
];

  return (
    <>
      <div className="bg-green-700 px-4 py-2 text-center text-sm text-white">
        Your next ride starts here. Discover your perfect bike!
      </div>

      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-xl bg-green-700 p-2 text-white">
              <Bike size={25} />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight">
                BIKE<span className="text-green-700">SHOP</span>
              </span>
              <p className="text-[10px] font-medium tracking-[3px] text-slate-400">
                RIDE YOUR WAY
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="transition hover:text-green-700"
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {currentUser && (
              <Link
                to="/cart"
                className="relative rounded-full border border-slate-200 p-2.5 transition hover:bg-slate-50"
                aria-label="Shopping cart"
              >
                <ShoppingBag size={20} />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-green-700 text-xs text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {currentUser ? (
              <div className="hidden items-center gap-3 md:flex">
                <span className="text-sm font-bold text-slate-700">
                  {currentUser.full_name || currentUser.name || currentUser.email}
                </span>
                <button
                  onClick={onLogout}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden rounded-full bg-green-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-green-800 md:block"
              >
                Sign In
              </Link>
            )}

            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="rounded-lg border border-slate-200 p-2 md:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenu ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <nav className="flex flex-col gap-4 border-t border-slate-100 bg-white px-6 py-5 text-sm font-semibold md:hidden">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenu(false)}
              >
                {link.name}
              </Link>
            ))}

            {currentUser ? (
              <>
                <Link
                  to="/cart"
                  onClick={() => setMobileMenu(false)}
                  className="flex items-center gap-2 text-slate-700"
                >
                  <ShoppingBag size={18} />
                  Shopping Cart ({cartCount})
                </Link>

                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">
                    {currentUser.full_name || currentUser.name || currentUser.email}
                  </span>

                  <button
                    onClick={() => {
                      setMobileMenu(false);
                      onLogout();
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenu(false)}
                className="font-bold text-green-700"
              >
                Sign In / Create Account
              </Link>
            )}
          </nav>
        )}
      </header>
    </>
  );
}




function HomePage({ categories, products }) {
  return (
    <main>
      <section className="overflow-hidden bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-28 lg:px-8">
          <div>
            <span className="inline-block rounded-full border border-green-500/40 bg-green-500/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-green-400">
              Built for every adventure
            </span>

            <h1 className="mt-7 text-5xl font-black leading-tight md:text-6xl lg:text-7xl">
              FIND YOUR
              <br />
              <span className="text-green-500">NEXT RIDE.</span>
            </h1>

            <p className="mt-6 max-w-lg leading-7 text-slate-300">
              Quality bicycles, reliable parts, and professional bike
              services. Everything you need for your next journey.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-green-600 px-7 py-4 text-sm font-bold hover:bg-green-500"
              >
                Shop Now <ArrowRight size={18} />
              </Link>
              <Link
                to="/services"
                className="rounded-full border border-white/30 px-7 py-4 text-sm font-bold hover:bg-white/10"
              >
                Our Services
              </Link>
            </div>

            <div className="mt-12 flex gap-8">
              <div>
                <p className="text-2xl font-black">Quality</p>
                <p className="mt-1 text-xs text-slate-400">Products</p>
              </div>
              <div>
                <p className="text-2xl font-black">Reliable</p>
                <p className="mt-1 text-xs text-slate-400">Service</p>
              </div>
              <div>
                <p className="text-2xl font-black">Easy</p>
                <p className="mt-1 text-xs text-slate-400">Shopping</p>
              </div>
            </div>
          </div>

          <div className="flex min-h-72 items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-br from-green-900 to-slate-900 p-8">
            <div className="text-center">
              <div className="text-[150px] leading-none md:text-[200px]">
                🚵
              </div>
              <p className="mt-5 text-sm font-bold tracking-[4px] text-green-400">
                RIDE BEYOND LIMITS
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-green-700">
              Browse collection
            </p>
            <h2 className="mt-2 text-3xl font-black md:text-4xl">
              Shop by Category
            </h2>
          </div>
          <Link
  to="/shop"
  className="hidden items-center gap-2 text-sm font-bold text-green-700 sm:flex"
>
  View all <ArrowRight size={17} />
</Link>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/shop?category=${encodeURIComponent(category.name)}`}
              className="group rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:border-green-600 hover:shadow-lg"
            >
              <span className="text-5xl">
                {categoryIcons[category.name] || "🚲"}
              </span>
              <div className="mt-5 flex items-center justify-between">
                <span className="font-bold">{category.name}</span>
                <ChevronRight
                  size={18}
                  className="text-slate-400 group-hover:text-green-700"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-green-700">
                Handpicked for you
              </p>
              <h2 className="mt-2 text-3xl font-black md:text-4xl">
                Featured Products
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {products.length} products available
              </p>
            </div>
            <Link
              to="/shop"
              className="text-sm font-bold text-green-700"
            >
              View all products →
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function ShopPage({ products, categories, addToCart, currentUser }) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const category = params.get("category");
    if (category) setActiveCategory(category);
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All" ||
      product.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-[70vh] bg-slate-50 py-12">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <p className="text-sm font-bold uppercase tracking-widest text-green-700">
          Explore our collection
        </p>
        <h1 className="mt-2 text-4xl font-black">Shop All Products</h1>
        <p className="mt-2 text-slate-500">
          Find the right bike, parts, and accessories for your ride.
        </p>

        <div className="mt-8 flex items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 md:max-w-md">
          <Search size={19} className="text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        
<div className="mt-6 grid gap-8 md:grid-cols-[220px_1fr]">
  <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
    <h2 className="font-black">Categories</h2>

    <div className="mt-4 flex flex-wrap gap-2 md:flex-col">
      {["All", ...categories.map((category) => category.name)].map(
        (category) => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
              activeCategory === category
                ? "bg-green-700 text-white"
                : "bg-slate-50 text-slate-600 hover:bg-green-50 hover:text-green-700"
            }`}
          >
            {category}
          </button>
        )
      )}
    </div>
  </aside>

  <div>
    <p className="mb-5 text-sm text-slate-500">
      Showing {filteredProducts.length} products
    </p>

    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {filteredProducts.map((product) => (
        <ProductCard
  key={product.id}
  product={product}
  addToCart={addToCart}
  currentUser={currentUser}
/>
      ))}
    </div>

    {filteredProducts.length === 0 && (
      <p className="py-20 text-center text-slate-500">
        No products found. Try another search.
      </p>
    )}
  </div>
</div>

      </div>
    </main>
  );
}

function CategoriesPage({ categories }) {
  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-16 lg:px-8">
      <p className="text-sm font-bold uppercase tracking-widest text-green-700">
        Find what you need
      </p>
      <h1 className="mt-2 text-4xl font-black">Product Categories</h1>
      <p className="mt-3 text-slate-500">
        Browse our products by category.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            to={`/shop?category=${encodeURIComponent(category.name)}`}
            className="group rounded-2xl border border-slate-200 p-8 transition hover:-translate-y-1 hover:border-green-600 hover:shadow-lg"
          >
            <span className="text-6xl">
              {categoryIcons[category.name] || "🚲"}
            </span>
            <div className="mt-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">{category.name}</h2>
              <ChevronRight className="text-slate-400 group-hover:text-green-700" />
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Explore {category.name.toLowerCase()} products.
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}


function ProductCard({ product, addToCart, currentUser }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-green-200 hover:shadow-xl">
      <Link
        to={`/product/${product.id}`}
        className="relative flex h-60 items-center justify-center overflow-hidden bg-slate-50 p-5"
      >
        <span
          className={`absolute left-4 top-4 z-10 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase text-white ${
            product.stock_qty > 0 ? "bg-green-700" : "bg-red-600"
          }`}
        >
          {product.stock_qty > 0 ? "In Stock" : "Out of Stock"}
        </span>

        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="text-8xl">
            {product.kind === "bike" ? "🚵" : "⚙️"}
          </span>
        )}
      </Link>

      <div className="p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-green-700">
          {product.category}
        </p>

        <Link to={`/product/${product.id}`}>
          <h3 className="mt-2 min-h-14 text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-green-700">
            {product.name}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-500">
          {product.description || "Quality bike shop product."}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-400">Price</p>
            <span className="text-lg font-black text-green-700">
              {formatPrice(product.price_centavos)}
            </span>
          </div>

          {currentUser ? (
  <button
    disabled={product.stock_qty <= 0}
    onClick={() => addToCart?.(product)}
    className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
    aria-label={`Add ${product.name} to cart`}
  >
    <ShoppingBag size={17} />
    <span>Add</span>
  </button>
) : (
  <Link
    to="/login"
    className="flex items-center gap-2 rounded-full border border-green-700 bg-green-50 px-4 py-3 text-sm font-bold text-green-700 transition hover:bg-green-700 hover:text-white"
  >
    <ShoppingBag size={17} />
    <span>Log in to add</span>
  </Link>
)}
        </div>
      </div>
    </article>
  );
}


function ProductPage({ products, addToCart }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const product = products.find((item) => item.id === id);

  if (!product) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-24 text-center">
        <h1 className="text-3xl font-black">Product not found</h1>
        <Link to="/shop" className="mt-5 inline-block font-bold text-green-700">
          Back to Shop
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-12 lg:px-8">
      <button
        onClick={() => navigate(-1)}
        className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-green-700"
      >
        <ArrowLeft size={17} /> Back
      </button>

      <div className="grid gap-10 md:grid-cols-2">
        <div className="flex min-h-80 items-center justify-center overflow-hidden rounded-3xl bg-slate-100">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full max-h-[550px] w-full object-contain"
            />
          ) : (
            <span className="text-9xl">
              {product.kind === "bike" ? "🚵" : "⚙️"}
            </span>
          )}
        </div>

        <div className="py-4">
          <p className="text-sm font-bold uppercase tracking-widest text-green-700">
            {product.category}
          </p>
          <h1 className="mt-3 text-4xl font-black">{product.name}</h1>

          <p className="mt-5 text-3xl font-black text-green-700">
            {formatPrice(product.price_centavos)}
          </p>

          <p className="mt-6 leading-7 text-slate-600">
            {product.description || "Quality product from Bike Shop."}
          </p>

          <div className="mt-6 rounded-xl bg-slate-50 p-4">
            <p className="font-semibold">
              {product.stock_qty > 0 ? (
                <span className="text-green-700">In Stock</span>
              ) : (
                <span className="text-red-600">Out of Stock</span>
              )}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {product.stock_qty > 0
                ? `${product.stock_qty} available`
                : "This product is currently unavailable."}
            </p>
          </div>

          <button
            disabled={product.stock_qty <= 0}
            onClick={() => addToCart(product)}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-green-700 px-8 py-4 font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-300 md:w-auto"
          >
            <ShoppingBag size={20} />
            Add to Cart
          </button>
        </div>
      </div>
    </main>
  );
}

function CartPage({ cart, updateQuantity, removeFromCart }) {
  const subtotal = cart.reduce(
    (total, item) => total + item.price_centavos * item.quantity,
    0
  );

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-16 lg:px-8">
      <h1 className="text-4xl font-black">Your Shopping Cart</h1>
      <p className="mt-2 text-slate-500">
        Review the products you've selected.
      </p>

      {cart.length === 0 ? (
        <div className="py-24 text-center">
          <ShoppingBag size={55} className="mx-auto text-slate-300" />
          <h2 className="mt-5 text-2xl font-bold">Your cart is empty</h2>
          <p className="mt-2 text-slate-500">
            Find something for your next ride.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex rounded-full bg-green-700 px-7 py-3 font-bold text-white"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 p-5"
              >
                <div className="h-24 w-24 overflow-hidden rounded-xl bg-slate-100">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">{item.name}</h3>
                  <p className="mt-1 text-sm text-green-700">
                    {formatPrice(item.price_centavos)}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="rounded-lg border p-1.5"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="rounded-lg border p-1.5"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => removeFromCart(item.id)}
                  className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  aria-label="Remove item"
                >
                  <Trash2 size={19} />
                </button>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black">Order Summary</h2>
            <div className="mt-6 flex justify-between text-sm">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-bold">{formatPrice(subtotal)}</span>
            </div>
            <div className="mt-4 flex justify-between border-t pt-4">
              <span className="font-bold">Total</span>
              <span className="text-xl font-black text-green-700">
                {formatPrice(subtotal)}
              </span>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              Checkout and payment integration will be connected next.
            </p>
            <button
              disabled
              className="mt-6 w-full cursor-not-allowed rounded-full bg-slate-300 px-6 py-4 font-bold text-white"
            >
              Checkout (Coming Soon)
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function ServicesPage() {
  const services = [
    {
      icon: <Wrench size={28} />,
      title: "Bike Maintenance",
      description:
        "Professional repair and maintenance services for your bicycle.",
    },
    {
      icon: <ShieldCheck size={28} />,
      title: "Trusted Products",
      description:
        "Find the parts and accessories you need for your next ride.",
    },
    {
      icon: <Truck size={28} />,
      title: "Easy Pickup",
      description:
        "Convenient online ordering with store pickup options.",
    },
  ];

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-20 lg:px-8">
      <div className="text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-green-700">
          More than just a bike shop
        </p>
        <h1 className="mt-2 text-4xl font-black">
          Our Services
        </h1>
        <p className="mt-3 text-slate-500">
          Keep your bike ready for every journey.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {services.map((service) => (
          <div
            key={service.title}
            className="rounded-2xl border border-slate-200 p-8"
          >
            <div className="inline-flex rounded-xl bg-green-100 p-4 text-green-700">
              {service.icon}
            </div>
            <h2 className="mt-6 text-xl font-bold">{service.title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              {service.description}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main className="min-h-[60vh] px-6 py-24 text-center">
      <h1 className="text-5xl font-black">404</h1>
      <p className="mt-3 text-slate-500">Page not found.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-green-700 px-7 py-3 font-bold text-white"
      >
        Back to Home
      </Link>
    </main>
  );
}

function Footer() {
  return (
    <footer className="bg-slate-950 px-6 py-12 text-white">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row">
        <div>
          <div className="flex items-center gap-2 text-xl font-black">
            <Bike size={25} className="text-green-500" />
            BIKE<span className="text-green-500">SHOP</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-6 text-slate-400">
            Your trusted destination for bicycles, parts, accessories,
            and bike services.
          </p>
        </div>
        <div className="text-sm text-slate-400">
          <p>© {new Date().getFullYear()} Bike Shop. All rights reserved.</p>
          <p className="mt-2">Ride your way.</p>
        </div>
      </div>
    </footer>
  );
}

export default App;
