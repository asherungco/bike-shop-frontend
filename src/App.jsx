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
  ChevronRight,
  ShoppingBag,
  Menu,
  ArrowRight,
  Wrench,
  ShieldCheck,
  Truck,
  X,
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  LogOut,
} from "lucide-react";
import { apiRequest } from "./services/api.js";
import { supabase } from "./supabase.js";

const categoryFallbackImages = {
  Bikes: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&auto=format&fit=crop&q=85",
  "Wheels & Tires": "https://images.unsplash.com/photo-1511994298241-608e28f14fde?w=900&auto=format&fit=crop&q=85",
  Brakes: "https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=900&auto=format&fit=crop&q=85",
  Drivetrain: "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&auto=format&fit=crop&q=85",
  Accessories: "https://images.unsplash.com/photo-1544191696-15693072a59b?w=900&auto=format&fit=crop&q=85",
};

function getCategoryImage(category, products) {
  return products.find((product) => product.category === category.name && product.image_url)?.image_url
    || categoryFallbackImages[category.name]
    || categoryFallbackImages.Bikes;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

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
  const [storeRefreshKey, setStoreRefreshKey] = useState(0);
  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState("");
  const [cartLocked, setCartLocked] = useState(false);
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
  }, [storeRefreshKey]);

  useEffect(() => {
    let active = true;

    if (!currentUser || currentUser.role !== "customer") {
      return () => {
        active = false;
      };
    }

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setCartLoading(true);
        setCartError("");
        return apiRequest("/cart");
      })
      .then((result) => {
        if (!active || !result) return;
        setCart(
          (result.data?.items || []).map((item) => ({
            ...(item.product || {}),
            id: item.product_id,
            cart_item_id: item.id,
            quantity: item.quantity,
          }))
        );
        setCartLocked(Boolean(result.data?.cart_locked));
      })
      .catch((err) => {
        if (active) setCartError(err.message || "Unable to load your shopping cart.");
      })
      .finally(() => {
        if (active) setCartLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentUser]);

  async function addToCart(product) {
    if (!currentUser || currentUser.role !== "customer") {
      window.alert("Please sign in with a customer account to add products to your cart.");
      return;
    }
    if (cartLocked) {
      window.alert("Your cart is locked while a payment is pending.");
      return;
    }

    if (Number(product.stock_qty) <= 0) {
      window.alert("This product is currently out of stock.");
      return;
    }

    const existing = cart.find((item) => item.id === product.id);
    if (existing && existing.quantity >= Number(product.stock_qty)) {
      window.alert("You already have all available stock of this product in your cart.");
      return;
    }

    try {
      const result = await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ product_id: product.id, quantity: 1 }),
      });
      setCart(
        (result.data?.items || []).map((item) => ({
          ...(item.product || {}),
          id: item.product_id,
          cart_item_id: item.id,
          quantity: item.quantity,
        }))
      );
      setCartLocked(Boolean(result.data?.cart_locked));
      setCartError("");
    } catch (err) {
      window.alert(err.message || "Unable to add this product to your cart.");
    }
  }

  async function updateQuantity(productId, amount) {
    const item = cart.find((cartItem) => cartItem.id === productId);
    if (!item) return;

    const nextQuantity = item.quantity + amount;

    try {
      if (nextQuantity <= 0) {
        const result = await apiRequest(`/cart/items/${item.cart_item_id}`, {
          method: "DELETE",
        });
        setCart(
          (result.data?.items || []).map((cartItem) => ({
            ...(cartItem.product || {}),
            id: cartItem.product_id,
            cart_item_id: cartItem.id,
            quantity: cartItem.quantity,
          }))
        );
        setCartLocked(Boolean(result.data?.cart_locked));
        return;
      }

      const availableStock = Number(item.available_stock_qty ?? item.stock_qty ?? 0);
      if (nextQuantity > availableStock) {
        window.alert(`Only ${availableStock} unit(s) are currently available.`);
        return;
      }

      const result = await apiRequest(`/cart/items/${item.cart_item_id}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity: nextQuantity }),
      });
      setCart(
        (result.data?.items || []).map((cartItem) => ({
          ...(cartItem.product || {}),
          id: cartItem.product_id,
          cart_item_id: cartItem.id,
          quantity: cartItem.quantity,
        }))
      );
      setCartLocked(Boolean(result.data?.cart_locked));
    } catch (err) {
      window.alert(err.message || "Unable to update your cart.");
    }
  }

  async function removeFromCart(productId) {
    const item = cart.find((cartItem) => cartItem.id === productId);
    if (!item) return;

    try {
      const result = await apiRequest(`/cart/items/${item.cart_item_id}`, {
        method: "DELETE",
      });
      setCart(
        (result.data?.items || []).map((cartItem) => ({
          ...(cartItem.product || {}),
          id: cartItem.product_id,
          cart_item_id: cartItem.id,
          quantity: cartItem.quantity,
        }))
      );
    } catch (err) {
      window.alert(err.message || "Unable to remove this product.");
    }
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
      setCart([]);
      setCartError("");
      setCartLocked(false);
      setCartLoading(false);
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
                  ? <StaffDashboard currentUser={currentUser} onProductChanged={() => setStoreRefreshKey((value) => value + 1)} />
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
                  currentUser={currentUser}
                />
              }
            />

            <Route
              path="/cart"
              element={
                currentUser?.role === "customer" ? (
                  <CartPage
                    cart={cart}
                    cartLoading={cartLoading}
                    cartError={cartError}
                    cartLocked={cartLocked}
                    updateQuantity={updateQuantity}
                    removeFromCart={removeFromCart}
                  />
                ) : (
                  <Navigate to={currentUser ? "/dashboard" : "/login"} replace />
                )
              }
            />

            <Route
              path="/my-repairs"
              element={
                currentUser?.role === "customer" ? (
                  <MyRepairsPage />
                ) : (
                  <Navigate to={currentUser ? "/dashboard" : "/login"} replace />
                )
              }
            />

            <Route
              path="/my-orders"
              element={
                currentUser?.role === "customer" ? (
                  <MyOrdersPage />
                ) : (
                  <Navigate to={currentUser ? "/dashboard" : "/login"} replace />
                )
              }
            />

            <Route
              path="/checkout"
              element={
                currentUser?.role === "customer" ? (
                  <CheckoutPage cart={cart} currentUser={currentUser} onCheckoutStarted={setCartLocked} />
                ) : (
                  <Navigate to={currentUser ? "/dashboard" : "/login"} replace />
                )
              }
            />

            <Route
              path="/payment/result"
              element={
                currentUser?.role === "customer" ? (
                  <PaymentResultPage onPaymentConfirmed={setCart} onPaymentUnlocked={setCartLocked} />
                ) : (
                  <Navigate to={currentUser ? "/dashboard" : "/login"} replace />
                )
              }
            />

            <Route path="/services" element={<ServicesPage currentUser={currentUser} />} />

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





function StaffDashboard({ currentUser, onProductChanged }) {
  const [activeSection, setActiveSection] = useState("overview");
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [newStaff, setNewStaff] = useState({ full_name: "", email: "", password: "", role: "employee" });
  const [adminCategories, setAdminCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newProduct, setNewProduct] = useState({
    sku: "", name: "", category_id: "", kind: "bike",
    price: "", stock_qty: "0", description: "", image_url: ""
  });
  const [productImageFile, setProductImageFile] = useState(null);
  const [productImagePreview, setProductImagePreview] = useState("");
  const [stockProductId, setStockProductId] = useState("");
  const [stockNewQty, setStockNewQty] = useState("");
  const [adminSaving, setAdminSaving] = useState(false);
  const [posItems, setPosItems] = useState([]);
  const [posCustomerId, setPosCustomerId] = useState("");
  const [posProductId, setPosProductId] = useState("");
  const [posQuantity, setPosQuantity] = useState(1);
  const [posSubmitting, setPosSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");
  const isMechanic = currentUser.role === "mechanic";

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

      const [orderResponse, bookingResponse, inventoryResponse, customerResponse, categoryResponse, staffResponse] =
        await Promise.all([
          isMechanic
            ? Promise.resolve({ data: [], pagination: { pages: 1 } })
            : apiRequest(`/operations/orders?limit=100&page=1&archived=false`),
          apiRequest(`/bookings?limit=100&page=1&archived=false`),
          apiRequest("/operations/inventory"),
          isMechanic ? Promise.resolve({ data: [] }) : apiRequest("/operations/customers"),
          currentUser.role === "admin" ? apiRequest("/categories") : Promise.resolve({ data: [] }),
          currentUser.role === "admin" ? apiRequest("/auth/staff") : Promise.resolve({ data: [] }),
        ]);

      // Load every page so dashboard counts and records are not silently capped at 100.
      const orderPages = orderResponse.pagination?.pages || 1;
      const bookingPages = bookingResponse.pagination?.pages || 1;
      const [remainingOrderPages, remainingBookingPages] = await Promise.all([
        Promise.all(Array.from({ length: Math.max(0, orderPages - 1) }, (_, index) =>
          apiRequest(`/operations/orders?limit=100&page=${index + 2}&archived=false`)
        )),
        Promise.all(Array.from({ length: Math.max(0, bookingPages - 1) }, (_, index) =>
          apiRequest(`/bookings?limit=100&page=${index + 2}&archived=false`)
        )),
      ]);
      const allOrders = [ ...(orderResponse.data || []), ...remainingOrderPages.flatMap((page) => page.data || []) ];
      const allBookings = [ ...(bookingResponse.data || []), ...remainingBookingPages.flatMap((page) => page.data || []) ];

      setOrders(allOrders);
      setBookings(allBookings);
      setInventory(inventoryResponse.data || []);
      setCustomers(customerResponse.data || []);
      setStaff(staffResponse.data || []);
      setAdminCategories(categoryResponse.data || []);
      setPosCustomerId((current) => current || customerResponse.data?.[0]?.id || "");
      setStockProductId((current) => current || inventoryResponse.data?.[0]?.id || "");
    } catch (err) {
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const requestId = window.setTimeout(() => {
      loadDashboard();
    }, 0);
    return () => window.clearTimeout(requestId);
  }, []);

  async function createStaffAccount(event) {
    event.preventDefault();
    if (newStaff.full_name.trim().length < 2 || newStaff.password.length < 8) { window.alert("Enter a name and a password with at least 8 characters."); return; }
    try {
      setAdminSaving(true);
      await apiRequest("/auth/staff", { method: "POST", body: JSON.stringify({ full_name: newStaff.full_name.trim(), email: newStaff.email.trim(), password: newStaff.password, role: newStaff.role }) });
      setNewStaff({ full_name: "", email: "", password: "", role: "employee" });
      window.alert("Staff account created successfully."); await loadDashboard();
    } catch (err) { window.alert(err.message || "Unable to create staff account."); }
    finally { setAdminSaving(false); }
  }

  async function updateStaffRole(userId, role) {
    if (!window.confirm("Change this account role? Its dashboard permissions will change immediately.")) { await loadDashboard(); return; }
    try { setUpdating(userId); await apiRequest("/auth/staff/" + userId + "/role", { method: "PATCH", body: JSON.stringify({ role }) }); await loadDashboard(); }
    catch (err) { window.alert(err.message || "Unable to update account role."); await loadDashboard(); }
    finally { setUpdating(""); }
  }

  async function createAdminCategory(event) {
    event.preventDefault();
    if (!newCategoryName.trim()) return;

    try {
      setAdminSaving(true);
      await apiRequest("/categories", {
        method: "POST",
        body: JSON.stringify({ name: newCategoryName.trim() }),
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

  async function createAdminProduct(event) {
    event.preventDefault();
    const price = Number(newProduct.price);
    const stock = Number(newProduct.stock_qty);

    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      window.alert("Enter a valid price and whole-number stock quantity.");
      return;
    }

    try {
      setAdminSaving(true);
      let imageUrl = newProduct.image_url.trim() || null;
      if (productImageFile) {
        const imageUpload = await apiRequest("/products/images", {
          method: "POST",
          body: JSON.stringify({
            image_data: await fileToBase64(productImageFile),
            content_type: productImageFile.type,
            file_name: productImageFile.name,
          }),
        });
        imageUrl = imageUpload.data?.public_url || null;
        if (!imageUrl) throw new Error("The image was uploaded but no public image URL was returned.");
      }
      await apiRequest("/products", {
        method: "POST",
        body: JSON.stringify({
          sku: newProduct.sku.trim(),
          name: newProduct.name.trim(),
          category_id: newProduct.category_id ? Number(newProduct.category_id) : null,
          kind: newProduct.kind,
          price_centavos: Math.round(price * 100),
          stock_qty: stock,
          description: newProduct.description.trim(),
          requires_assembly: false,
          is_active: true,
          image_url: imageUrl,
        }),
      });
      setNewProduct({
        sku: "", name: "", category_id: "", kind: "bike",
        price: "", stock_qty: "0", description: "", image_url: ""
      });
      setProductImageFile(null);
      setProductImagePreview("");
      window.alert("Product created. It is now published to the shop.");
      onProductChanged?.();
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to create product.");
    } finally {
      setAdminSaving(false);
    }
  }

  async function adjustAdminStock(event) {
    event.preventDefault();
    const quantityToAdd = Number(stockNewQty);
    const selectedProduct = inventory.find((product) => product.id === stockProductId);

    if (!selectedProduct || !Number.isInteger(quantityToAdd) || quantityToAdd < 1) {
      window.alert("Choose a product and enter a whole-number quantity greater than zero.");
      return;
    }

    const updatedQuantity = Number(selectedProduct.stock_qty || 0) + quantityToAdd;

    try {
      setAdminSaving(true);
      await apiRequest("/operations/inventory/adjust", {
        method: "PATCH",
        body: JSON.stringify({
          product_id: stockProductId,
          new_qty: updatedQuantity,
          reason: "Admin stock replenishment",
        }),
      });
      setStockNewQty("");
      window.alert("Stock replenished. " + selectedProduct.name + " now has " + updatedQuantity + " unit(s).");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to restock product.");
    } finally {
      setAdminSaving(false);
    }
  }

  async function editAdminProduct(product) {
    const name = window.prompt("Product name:", product.name);
    if (name === null) return;
    const priceInput = window.prompt("Price in PHP:", (Number(product.price_centavos || 0) / 100).toFixed(2));
    if (priceInput === null) return;
    const price = Number(priceInput);
    if (!name.trim() || !Number.isFinite(price) || price < 0) {
      window.alert("Enter a valid product name and price.");
      return;
    }
    const description = window.prompt("Product description:", product.description || "");
    if (description === null) return;

    try {
      setAdminSaving(true);
      await apiRequest(`/products/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          price_centavos: Math.round(price * 100),
          description,
        }),
      });
      window.alert("Product updated.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to update product.");
    } finally {
      setAdminSaving(false);
    }
  }

  async function deleteAdminProduct(product) {
    if (!window.confirm(`Delete ${product.name}? It will be removed from the customer shop. Items linked to order or inventory history will be retained for record keeping.`)) return;
    try {
      setAdminSaving(true);
      const result = await apiRequest(`/products/${product.id}`, { method: "DELETE" });
      window.alert(result.message || "Product deleted.");
      await loadDashboard();
      onProductChanged?.();
    } catch (err) {
      window.alert(err.message || "Unable to delete product.");
    } finally {
      setAdminSaving(false);
    }
  }

  function addPosItem() {
    const product = inventory.find((item) => item.id === posProductId);
    const quantity = Number(posQuantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1) {
      window.alert("Select a product and enter a valid quantity.");
      return;
    }

    const existing = posItems.find((item) => item.product_id === product.id);
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (nextQuantity > Number(product.stock_qty)) {
      window.alert(`Only ${product.stock_qty} unit(s) of this product are in stock.`);
      return;
    }

    setPosItems((current) => {
      const found = current.some((item) => item.product_id === product.id);
      return found
        ? current.map((item) => item.product_id === product.id ? { ...item, quantity: nextQuantity } : item)
        : [...current, { product_id: product.id, quantity }];
    });
    setPosQuantity(1);
  }

  function removePosItem(productId) {
    setPosItems((current) => current.filter((item) => item.product_id !== productId));
  }

  const posSubtotal = posItems.reduce((total, item) => {
    const product = inventory.find((entry) => entry.id === item.product_id);
    return total + Number(product?.price_centavos || 0) * item.quantity;
  }, 0);

  async function completePosSale() {
    if (!posCustomerId) {
      window.alert("Select a registered customer for this POS sale.");
      return;
    }
    if (!posItems.length) {
      window.alert("Add at least one product to the sale.");
      return;
    }
    if (!window.confirm(`Complete this cash sale for ${formatMoney(posSubtotal)}?`)) return;

    try {
      setPosSubmitting(true);
      const result = await apiRequest("/operations/pos/sales", {
        method: "POST",
        body: JSON.stringify({
          customer_id: posCustomerId,
          items: posItems,
          fulfillment_type: "store_pickup",
          notes: "Staff POS sale",
        }),
      });
      window.alert(`POS sale completed. Order: ${result.data?.order_id || "Created"}`);
      setPosItems([]);
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to complete POS sale.");
    } finally {
      setPosSubmitting(false);
    }
  }

  async function markOrderRefundCompleted(paymentId, orderId) {
    if (!window.confirm("Have you completed the refund in your Maya account?")) return;
    try {
      setUpdating(orderId);
      await apiRequest(`/operations/payments/${paymentId}/refund`, { method: "PATCH" });
      window.alert("Refund marked as completed.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to update refund status.");
      await loadDashboard();
    } finally {
      setUpdating("");
    }
  }

  async function updateOrderStatus(orderId, status) {
    const labels = {
      processing: "start processing this order",
      ready: "mark this order as ready",
      completed: "complete this order",
      cancelled: "cancel this order",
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

  async function updateBookingStatus(bookingId, status, finalCostCentavos = null) {
    const labels = {
      confirmed: "confirm this booking",
      in_repair: "start repairing this bike",
      ready_for_pickup: "mark this repair as ready for pickup",
      completed: "complete this repair",
      cancelled: "cancel this booking",
    };
    const action = labels[status] || "update this booking";

    if (!window.confirm(`Are you sure you want to ${action}?`)) return;

    try {
      setUpdating(bookingId);
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          ...(finalCostCentavos !== null ? { final_cost_centavos: finalCostCentavos } : {}),
        }),
      });
      window.alert("Repair booking updated successfully.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to update repair booking.");
      await loadDashboard();
    } finally {
      setUpdating("");
    }
  }

  async function markRepairPaymentReceived(bookingId) {
    if (!window.confirm("Confirm that the customer has paid the repair cost at the shop?")) return;
    try {
      setUpdating(bookingId);
      await apiRequest(`/bookings/${bookingId}/payment`, {
        method: "PATCH",
        body: JSON.stringify({ payment_status: "paid" }),
      });
      window.alert("Repair payment recorded.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to record repair payment.");
      await loadDashboard();
    } finally {
      setUpdating("");
    }
  }


  async function deleteOrder(order) {
    if (!window.confirm(`Delete order #${String(order.id).slice(0, 8).toUpperCase()} from the active orders list? Payment and order history will be retained for record keeping.`)) return;
    try {
      setUpdating(order.id);
      const result = await apiRequest(`/operations/orders/${order.id}`, { method: "DELETE" });
      window.alert(result.message || "Order deleted from the active list.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to delete order.");
    } finally {
      setUpdating("");
    }
  }

  async function deleteBooking(booking) {
    if (!window.confirm("Delete this repair booking from the active list? Its booking history will be retained. Any active appointment will be cancelled and its time slot released.")) return;
    try {
      setUpdating(booking.id);
      const result = await apiRequest(`/bookings/${booking.id}`, { method: "DELETE" });
      window.alert(result.message || "Repair booking deleted from the active list.");
      await loadDashboard();
    } catch (err) {
      window.alert(err.message || "Unable to delete repair booking.");
    } finally {
      setUpdating("");
    }
  }

  function getOrderActions(status) {
    switch (status) {
      case "paid":
        return [
          { status: "processing", label: "Start Processing", color: "bg-blue-700" },
          { status: "cancelled", label: "Cancel Order", color: "bg-red-600" },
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
    ["pending", "confirmed", "in_repair", "ready_for_pickup"].includes(booking.status)
  ).length;

  return (
    <div className="min-h-screen bg-[#f4f6f8] px-3 py-5 sm:px-5 sm:py-8 md:px-6">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="relative isolate flex flex-col gap-5 overflow-hidden rounded-[2rem] border border-slate-800 bg-[#101b1a] p-6 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-9">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Bike Shop Operations</p>
            <h1 className="text-2xl font-black text-white sm:text-3xl">
              {isMechanic ? "Mechanic Dashboard" : currentUser.role === "admin" ? "Admin Dashboard" : "Staff Dashboard"}
            </h1>

            <p className="mt-2 text-sm text-slate-300">
              Welcome back, {currentUser.full_name || currentUser.email}
            </p>

            <p className="mt-3 inline-flex rounded-full border border-green-400/30 bg-green-400/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-green-300">
              {currentUser.role}
            </p>
          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="w-full rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-50 sm:w-auto"
          >
            {loading ? "Refreshing..." : "Refresh Dashboard"}
          </button>
        </div>

        <nav className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:mt-7 sm:grid-cols-3 sm:p-3 lg:grid-cols-6" aria-label={currentUser.role === "admin" ? "Admin dashboard sections" : "Staff dashboard sections"}>
          {(isMechanic
            ? [
                { id: "overview", label: "Overview" },
                { id: "repairs", label: "Repair Queue" },
                { id: "inventory", label: "Parts & Inventory" },
              ]
            : [
                { id: "overview", label: "Overview" },
                { id: "orders", label: "Customer Orders" },
                ...(currentUser.role !== "admin" ? [{ id: "pos", label: "Point of Sale" }] : []),
                { id: "repairs", label: "Repair Bookings" },
                { id: "inventory", label: "Inventory" },
                { id: "customers", label: "Customers" },
                ...(currentUser.role === "admin" ? [{ id: "staff", label: "Staff Management" }] : []),
              ]
          ).map((item) => (
            <button key={item.id} type="button" onClick={() => setActiveSection(item.id)} className={`w-full rounded-xl px-3 py-3 text-left text-sm font-bold transition sm:px-4 ${activeSection === item.id ? "bg-[#14231f] text-white shadow-sm" : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"}`}>
              {item.label}
            </button>
          ))}
        </nav>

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
            {activeSection === "overview" && (
              isMechanic ? (
                <section className="mt-8 space-y-6">
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Workshop workspace</p>
                        <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">Repair Overview</h2>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Review confirmed jobs, inspect customer-reported bike issues, and keep each repair moving through the workshop.</p>
                      </div>
                      <button type="button" onClick={() => setActiveSection("repairs")} className="rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-800">Open Repair Queue</button>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm text-slate-500">Waiting to Start</p><p className="mt-2 text-3xl font-black text-slate-900">{bookings.filter((booking) => booking.status === "confirmed").length}</p><p className="mt-1 text-xs text-slate-400">Confirmed repair jobs</p></div>
                    <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-6 shadow-sm"><p className="text-sm text-blue-700">In Progress</p><p className="mt-2 text-3xl font-black text-blue-900">{bookings.filter((booking) => booking.status === "in_repair").length}</p><p className="mt-1 text-xs text-blue-600">Currently being repaired</p></div>
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-6 shadow-sm"><p className="text-sm text-emerald-700">Ready for Pickup</p><p className="mt-2 text-3xl font-black text-emerald-900">{bookings.filter((booking) => booking.status === "ready_for_pickup").length}</p><p className="mt-1 text-xs text-emerald-700">Awaiting customer collection</p></div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm text-slate-500">Today's Appointments</p><p className="mt-2 text-3xl font-black text-slate-900">{bookings.filter((booking) => booking.service_slots?.starts_at && new Date(booking.service_slots.starts_at).toDateString() === new Date().toDateString()).length}</p><p className="mt-1 text-xs text-slate-400">Scheduled for today</p></div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">Next workshop jobs</h3><p className="mt-1 text-sm text-slate-500">Upcoming confirmed and active repairs</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold">{activeBookings} active</span></div>
                    {bookings.filter((booking) => ["confirmed", "in_repair", "ready_for_pickup"].includes(booking.status)).sort((a, b) => new Date(a.service_slots?.starts_at || a.created_at) - new Date(b.service_slots?.starts_at || b.created_at)).slice(0, 4).length ? (
                      <div className="mt-4 divide-y divide-slate-100">
                        {bookings.filter((booking) => ["confirmed", "in_repair", "ready_for_pickup"].includes(booking.status)).sort((a, b) => new Date(a.service_slots?.starts_at || a.created_at) - new Date(b.service_slots?.starts_at || b.created_at)).slice(0, 4).map((booking) => (
                          <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                            <div><p className="font-semibold text-slate-900">{booking.service_slots?.service_types?.name || "Repair Service"}</p><p className="text-sm text-slate-500">{booking.users?.full_name || "Customer"} · {booking.bike_description || booking.bikes?.nickname || "Bike details unavailable"}</p></div>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${booking.status === "in_repair" ? "bg-blue-100 text-blue-800" : booking.status === "ready_for_pickup" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{booking.status.replaceAll("_", " ")}</span>
                          </div>
                        ))}
                      </div>
                    ) : <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No confirmed or active repair jobs right now.</p>}
                  </div>
                </section>
              ) : (
                <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition hover:-translate-y-1 hover:shadow-lg">
                    <p className="text-sm text-slate-500">Total Orders</p>
                    <p className="mt-2 text-3xl font-black">{orders.length}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition hover:-translate-y-1 hover:shadow-lg">
                    <p className="text-sm text-slate-500">Orders to Process</p>
                    <p className="mt-2 text-3xl font-black">{paidOrders}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition hover:-translate-y-1 hover:shadow-lg">
                    <p className="text-sm text-slate-500">Total Bookings</p>
                    <p className="mt-2 text-3xl font-black">{bookings.length}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition hover:-translate-y-1 hover:shadow-lg">
                    <p className="text-sm text-slate-500">Active Bookings</p>
                    <p className="mt-2 text-3xl font-black">{activeBookings}</p>
                  </div>
                </div>
              )
            )}


            {activeSection === "orders" && (
            <section className="mt-8 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Customer Orders
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    View customer purchases and process paid orders.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold">{orders.length} active orders</span>
                  
                </div>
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
                            <p className="mt-1 text-sm text-slate-500">
                              {order.sales_channel === "pos" ? "POS Sale" : "Online Order"} · {order.fulfillment_type === "delivery" ? "Delivery" : "Store Pickup"}
                            </p>
                            {order.fulfillment_type === "delivery" && (
                              <div className="mt-2 text-sm text-slate-600">
                                <p>{order.shipping_name || order.users?.full_name}</p>
                                <p>{order.shipping_phone}</p>
                                <p>{order.shipping_address}, {order.shipping_city}</p>
                              </div>
                            )}
                          </div>

                          <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold capitalize">
                            {order.status === "ready"
                              ? order.fulfillment_type === "delivery" ? "Out for Delivery" : "Ready for Pickup"
                              : order.status.replaceAll("_", " ")}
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
                                  className="flex items-center justify-between gap-3 rounded-xl bg-white p-2.5 text-sm"
                                >
                                  <span className="flex min-w-0 items-center gap-3 text-slate-700">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                                      {item.products?.image_url ? <img src={item.products.image_url} alt={item.product_name} className="h-full w-full object-contain" /> : <span>🚲</span>}
                                    </span>
                                    <span className="min-w-0"><span className="block break-words font-semibold">{item.product_name}</span><span className="text-xs text-slate-500">Quantity: {item.quantity}</span></span>
                                  </span>

                                  <span className="shrink-0 font-semibold">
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

                        <div className="mt-4 text-sm text-slate-500">
                          Payment: <span className="font-semibold capitalize text-slate-700">{order.payments?.[0]?.status || "Not started"}</span>
                          {order.payments?.some((payment) => payment.refund_status === "pending") && (
                            <span className="ml-2 font-bold text-amber-700">Refund pending</span>
                          )}
                          {order.payments?.some((payment) => payment.refund_status === "refunded") && (
                            <span className="ml-2 font-bold text-green-700">Refund completed</span>
                          )}
                        </div>

                        <div className="mt-4">
                          <p className="mb-3 text-sm font-bold text-slate-700">Order Actions</p>

                          {currentUser.role === "admin" && order.status === "cancelled" && order.payments?.filter((payment) => payment.provider === "maya" && payment.status === "paid" && payment.refund_status === "pending").map((payment) => (
                            <button
                              key={payment.id}
                              onClick={() => markOrderRefundCompleted(payment.id, order.id)}
                              disabled={isUpdating}
                              className="mb-3 rounded-lg bg-amber-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                            >
                              {isUpdating ? "Updating..." : "Mark Maya Refund Completed"}
                            </button>
                          ))}
                          <button type="button" onClick={() => deleteOrder(order)} disabled={isUpdating} className="mb-3 rounded-lg border border-red-200 px-5 py-3 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Delete Order</button>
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
            )}



            {activeSection === "pos" && currentUser.role !== "admin" && (
            <section className="mt-8 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-7">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Point of Sale</h2>
                <p className="mt-1 text-sm text-slate-500">Create an in-store cash sale for a registered customer.</p>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                <label className="text-sm font-semibold text-slate-700">
                  Customer
                  <select value={posCustomerId} onChange={(event) => setPosCustomerId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3">
                    <option value="">Select customer</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>{customer.full_name} — {customer.email}</option>
                    ))}
                  </select>
                </label>

                <label className="text-sm font-semibold text-slate-700">
                  Product
                  <select value={posProductId} onChange={(event) => setPosProductId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3">
                    <option value="">Select product</option>
                    {inventory.filter((product) => product.is_active && product.stock_qty > 0).map((product) => (
                      <option key={product.id} value={product.id}>{product.name} — {formatMoney(product.price_centavos)} ({product.stock_qty} in stock)</option>
                    ))}
                  </select>
                </label>

                <div className="flex items-end gap-2">
                  <label className="flex-1 text-sm font-semibold text-slate-700">
                    Quantity
                    <input type="number" min="1" max="100" value={posQuantity} onChange={(event) => setPosQuantity(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" />
                  </label>
                  <button onClick={addPosItem} type="button" className="rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-green-700">Add</button>
                </div>
              </div>

              {posItems.length ? (
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b text-slate-500"><th className="py-3">Product</th><th className="py-3">Qty</th><th className="py-3">Unit Price</th><th className="py-3">Total</th><th className="py-3"></th></tr></thead>
                    <tbody>
                      {posItems.map((item) => {
                        const product = inventory.find((entry) => entry.id === item.product_id);
                        return (
                          <tr key={item.product_id} className="border-b">
                            <td className="py-3 font-semibold">{product?.name || "Product"}</td>
                            <td className="py-3">{item.quantity}</td>
                            <td className="py-3">{formatMoney(product?.price_centavos)}</td>
                            <td className="py-3 font-bold">{formatMoney(Number(product?.price_centavos || 0) * item.quantity)}</td>
                            <td className="py-3 text-right"><button onClick={() => removePosItem(item.product_id)} className="font-bold text-red-600 hover:underline">Remove</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No products added to this sale yet.</p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5">
                <div>
                  <p className="text-sm text-slate-500">Cash Sale Total</p>
                  <p className="text-2xl font-black text-green-700">{formatMoney(posSubtotal)}</p>
                </div>
                <button onClick={completePosSale} disabled={posSubmitting || !posItems.length || !posCustomerId} className="rounded-full bg-green-700 px-7 py-3 font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50">
                  {posSubmitting ? "Completing Sale..." : "Complete POS Sale"}
                </button>
              </div>
              {!customers.length && <p className="mt-3 text-sm text-amber-700">No registered customer accounts are available for POS sales.</p>}
            </section>
            )}



            {activeSection === "repairs" && (
            <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    {isMechanic ? "Repair Queue" : "Repair Bookings"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {isMechanic ? "Inspect bike issues and update repair progress. Front-desk staff handle booking confirmation and payment." : "Review customer repair appointments and manage bookings."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold">{bookings.length} active bookings</span>
                  
                </div>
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
                    const isUpdating = updating === booking.id;
                    const canCancel = ["pending", "confirmed"].includes(booking.status);

                    async function requestReadyForPickup() {
                      const amount = window.prompt("Enter the final repair cost in PHP:", "0");
                      if (amount === null) return;
                      const numericAmount = Number(amount);
                      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
                        window.alert("Please enter a valid repair cost.");
                        return;
                      }
                      await updateBookingStatus(
                        booking.id,
                        "ready_for_pickup",
                        Math.round(numericAmount * 100)
                      );
                    }

                    return (
                      <div key={booking.id} className="rounded-xl border border-slate-200 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="text-lg font-bold">
                              {booking.service_slots?.service_types?.name || "Repair Service"}
                            </p>
                            <p className="mt-1 font-semibold text-slate-800">
                              {booking.users?.full_name || "Customer"}
                            </p>
                            <p className="text-sm text-slate-500">
                              {booking.users?.email || "No email available"}
                            </p>
                          </div>
                          <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold capitalize">
                            {String(booking.status).replaceAll("_", " ")}
                          </span>
                        </div>

                        <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold uppercase text-slate-500">Appointment</p>
                            <p className="mt-1 font-semibold">{formatDate(booking.service_slots?.starts_at)}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase text-slate-500">Booking Created</p>
                            <p className="mt-1 font-semibold">{formatDate(booking.created_at)}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase text-slate-500">Customer Bike</p>
                            <p className="mt-1 font-semibold">{booking.bike_description || booking.bikes?.nickname || "Not provided"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase text-slate-500">Reported Problem</p>
                            <p className="mt-1 font-semibold">{booking.problem_description || "Not provided"}</p>
                          </div>
                          {booking.final_cost_centavos !== null && booking.final_cost_centavos !== undefined && (
                            <div>
                              <p className="text-xs font-semibold uppercase text-slate-500">Final Repair Cost</p>
                              <p className="mt-1 font-bold text-green-700">{formatMoney(booking.final_cost_centavos)}</p>
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-semibold uppercase text-slate-500">Payment</p>
                            <p className="mt-1 font-semibold capitalize">{booking.payment_status || "unpaid"} · Pay at shop</p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <p className="mb-3 text-sm font-bold text-slate-700">{isMechanic ? "Repair Actions" : "Booking Actions"}</p>
                          <div className="flex flex-wrap gap-3">
                            {!isMechanic && booking.status === "pending" && (
                              <button onClick={() => updateBookingStatus(booking.id, "confirmed")} disabled={isUpdating} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                                {isUpdating ? "Updating..." : "Confirm Booking"}
                              </button>
                            )}
                            {isMechanic && booking.status === "confirmed" && (
                              <button onClick={() => updateBookingStatus(booking.id, "in_repair")} disabled={isUpdating} className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                                {isUpdating ? "Updating..." : "Start Repair"}
                              </button>
                            )}
                            {isMechanic && booking.status === "in_repair" && (
                              <button onClick={requestReadyForPickup} disabled={isUpdating} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                                {isUpdating ? "Updating..." : "Mark Ready & Set Cost"}
                              </button>
                            )}
                            {!isMechanic && booking.status === "ready_for_pickup" && booking.payment_status !== "paid" && (
                              <button onClick={() => markRepairPaymentReceived(booking.id)} disabled={isUpdating} className="rounded-lg bg-amber-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                                {isUpdating ? "Updating..." : "Record Payment Received"}
                              </button>
                            )}
                            {!isMechanic && booking.status === "ready_for_pickup" && booking.payment_status === "paid" && (
                              <button onClick={() => updateBookingStatus(booking.id, "completed")} disabled={isUpdating} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                                {isUpdating ? "Updating..." : "Complete Repair"}
                              </button>
                            )}
{!isMechanic && <button type="button" onClick={() => deleteBooking(booking)} disabled={isUpdating} className="rounded-lg border border-red-200 px-5 py-3 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Delete Booking</button>}
                            {!isMechanic && canCancel && (
                              <button onClick={() => updateBookingStatus(booking.id, "cancelled")} disabled={isUpdating} className="rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                                {isUpdating ? "Updating..." : "Cancel Booking"}
                              </button>
                            )}
                            {isMechanic && booking.status === "pending" && <p className="text-sm text-amber-700">Waiting for front-desk staff to confirm this appointment.</p>}
                            {isMechanic && booking.status === "ready_for_pickup" && <p className="text-sm text-emerald-700">Repair is ready. Front-desk staff will handle payment and customer collection.</p>}
                            {!isMechanic && !["pending", "confirmed", "in_repair", "ready_for_pickup"].includes(booking.status) && (
                              <p className="text-sm text-slate-500">No further staff actions available.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            )}



            {activeSection === "inventory" && (
            <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 className="text-2xl font-bold text-slate-900">
                Inventory
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View stock levels. Stock adjustments are reserved for Admin.
              </p>

              {currentUser.role === "admin" && (
                <div className="mt-6 space-y-6">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <form onSubmit={createAdminProduct} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="border-b border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-700">＋</div>
                          <div>
                            <h3 className="text-lg font-black text-slate-900">Add a new product</h3>
                            <p className="text-xs text-slate-500">Create a listing and publish it to your customer shop</p>
                          </div>
                        </div>
                      </div>
                      <div className="grid gap-5 p-5 sm:p-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Product name
                            <input value={newProduct.name} onChange={(event) => setNewProduct((current) => ({ ...current, name: event.target.value }))} required maxLength={160} placeholder="e.g. Trailblazer Mountain Bike 29" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                          </label>
                          <label className="text-sm font-semibold text-slate-700">SKU / Item code
                            <input value={newProduct.sku} onChange={(event) => setNewProduct((current) => ({ ...current, sku: event.target.value }))} required maxLength={80} placeholder="e.g. BIKE-MTB-001" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                          </label>
                          <label className="text-sm font-semibold text-slate-700">Product type
                            <select value={newProduct.kind} onChange={(event) => setNewProduct((current) => ({ ...current, kind: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100">
                              <option value="bike">Bicycle</option><option value="part">Bike part</option><option value="accessory">Accessory</option>
                            </select>
                          </label>
                          <label className="text-sm font-semibold text-slate-700">Category
                            <select value={newProduct.category_id} onChange={(event) => setNewProduct((current) => ({ ...current, category_id: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100">
                              <option value="">Choose a category</option>
                              {adminCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                            </select>
                          </label>
                          <label className="text-sm font-semibold text-slate-700">Selling price (PHP)
                            <input type="number" min="0" step="0.01" value={newProduct.price} onChange={(event) => setNewProduct((current) => ({ ...current, price: event.target.value }))} required placeholder="0.00" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                          </label>
                          <label className="text-sm font-semibold text-slate-700">Starting stock
                            <input type="number" min="0" step="1" value={newProduct.stock_qty} onChange={(event) => setNewProduct((current) => ({ ...current, stock_qty: event.target.value }))} required placeholder="0" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                          </label>
                        </div>
                        <div className="space-y-3">
                          <label className="block text-sm font-semibold text-slate-700">Product image URL <span className="font-normal text-slate-400">(optional)</span>
                            <input type="url" value={newProduct.image_url} onChange={(event) => { setNewProduct((current) => ({ ...current, image_url: event.target.value })); setProductImageFile(null); setProductImagePreview(""); }} placeholder="https://example.com/product-image.jpg" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                          </label>
                          <label className="block text-sm font-semibold text-slate-700">Or choose a picture from your device <span className="font-normal text-slate-400">(JPG, PNG, WEBP, GIF · up to 5 MB)</span>
                            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0] || null; if (file && file.size > 5 * 1024 * 1024) { window.alert("Choose an image that is 5 MB or smaller."); event.target.value = ""; return; } setProductImageFile(file); setProductImagePreview(file ? URL.createObjectURL(file) : ""); if (file) setNewProduct((current) => ({ ...current, image_url: "" })); }} className="mt-1.5 block w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-green-700 file:px-4 file:py-2 file:font-bold file:text-white hover:bg-slate-100" />
                          </label>
                          {(productImagePreview || newProduct.image_url.trim()) && (
                            <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3">
                              <img src={productImagePreview || newProduct.image_url} alt="Product preview" className="h-20 w-20 rounded-lg bg-white object-contain" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                              <div className="min-w-0"><p className="text-xs font-semibold text-slate-700">Image preview</p><p className="truncate text-xs text-slate-500">{productImageFile?.name || "Image URL"}</p></div>
                            </div>
                          )}
                        </div>
                        <label className="text-sm font-semibold text-slate-700">Product description
                          <textarea value={newProduct.description} onChange={(event) => setNewProduct((current) => ({ ...current, description: event.target.value }))} rows={3} maxLength={5000} placeholder="Describe the product, key features, size, compatibility, or materials..." className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                        </label>
                        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-xs leading-relaxed text-slate-500">Products are published to the Shop as soon as they are created.</p>
                          <button type="submit" disabled={adminSaving} className="rounded-xl bg-green-700 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50">{adminSaving ? "Publishing..." : "Create & Publish Product"}</button>
                        </div>
                      </div>
                    </form>

                    <div className="space-y-6">
                      <form onSubmit={adjustAdminStock} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">＋</div>
                          <div>
                            <h3 className="text-lg font-black text-slate-900">Restock a product</h3>
                            <p className="text-xs text-slate-500">Add units to the current stock count</p>
                          </div>
                        </div>
                        <label className="mt-5 block text-sm font-semibold text-slate-700">Choose product
                          <select value={stockProductId} onChange={(event) => setStockProductId(event.target.value)} required className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100">
                            <option value="">Select a product</option>
                            {inventory.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stock_qty} currently in stock</option>)}
                          </select>
                        </label>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current stock</p>
                            <p className="mt-1 text-2xl font-black text-slate-900">{inventory.find((product) => product.id === stockProductId)?.stock_qty ?? "—"}</p>
                          </div>
                          <label className="text-sm font-semibold text-slate-700">Units to add
                            <input type="number" min="1" step="1" value={stockNewQty} onChange={(event) => setStockNewQty(event.target.value)} required placeholder="e.g. 10" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
                          </label>
                        </div>
                        <p className="mt-3 text-xs text-slate-500">Stock will increase by the quantity you enter. No adjustment note is needed.</p>
                        <button type="submit" disabled={adminSaving || !stockProductId || !stockNewQty} className="mt-5 w-full rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">{adminSaving ? "Updating stock..." : "Add Stock"}</button>
                      </form>

                      <form onSubmit={createAdminCategory} className="rounded-xl border border-slate-200 p-5">
                        <h3 className="text-lg font-black">Add Category</h3>
                        <div className="mt-4 flex gap-2">
                          <input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} required minLength={2} maxLength={80} placeholder="New category name" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" />
                          <button type="submit" disabled={adminSaving} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Add</button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {inventory.length === 0 ? (
                <p className="py-6 text-slate-500">
                  No inventory found.
                </p>
              ) : (
                <>
                <div className="mt-5 space-y-3 md:hidden">
                  {inventory.map((product) => (
                    <article key={product.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex gap-3">
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50">
                          {product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-contain" /> : <span className="text-3xl">🚲</span>}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words font-bold text-slate-900">{product.name}</h3>
                          <p className="mt-1 text-xs text-slate-500">SKU: {product.sku || "—"}</p>
                          <p className="mt-2 text-sm font-bold text-slate-800">{product.stock_qty} in stock</p>
                          <span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${!product.is_active ? "bg-slate-100 text-slate-600" : product.stock_qty === 0 ? "bg-red-50 text-red-700" : product.stock_qty <= 5 ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700"}`}>
                            {!product.is_active ? "Inactive" : product.stock_qty === 0 ? "Out of stock" : product.stock_qty <= 5 ? "Low stock" : "Available"}
                          </span>
                        </div>
                      </div>
                      {currentUser.role === "admin" && <div className="mt-3 flex gap-4 border-t border-slate-100 pt-3">
                        <button onClick={() => editAdminProduct(product)} disabled={adminSaving} className="text-sm font-bold text-blue-700 disabled:opacity-50">Edit</button>
                        <button onClick={() => deleteAdminProduct(product)} disabled={adminSaving} className="text-sm font-bold text-red-600 disabled:opacity-50">Delete</button>
                      </div>}
                    </article>
                  ))}
                </div>
                <div className="mt-5 hidden overflow-x-auto md:block">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b text-sm text-slate-500">
                        <th className="p-3">Product</th>
                        <th className="p-3">SKU</th>
                        <th className="p-3">Stock</th>
                        <th className="p-3">Status</th>
                        {currentUser.role === "admin" && <th className="p-3">Action</th>}
                      </tr>
                    </thead>

                    <tbody>
                      {inventory.map((product) => (
                        <tr key={product.id} className="border-b">
                          <td className="p-3">
                            <div className="flex min-w-52 items-center gap-3">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-50">
                                {product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-contain" /> : <span>🚲</span>}
                              </div>
                              <span className="font-semibold">{product.name}</span>
                            </div>
                          </td>

                          <td className="p-3">
                            {product.sku || "—"}
                          </td>

                          <td className="p-3">
                            {product.stock_qty}
                          </td>

                          <td className="p-3">
                            <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${!product.is_active ? "bg-slate-100 text-slate-600" : Number(product.stock_qty) <= 0 ? "bg-red-100 text-red-700" : Number(product.stock_qty) <= 5 ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                              {!product.is_active
                                ? "Inactive"
                                : Number(product.stock_qty) <= 0
                                  ? "Out of stock"
                                  : Number(product.stock_qty) <= 5
                                    ? "Low stock"
                                    : "Available"}
                            </span>
                          </td>
                          {currentUser.role === "admin" && (
                            <td className="p-3">
                              <div className="flex gap-3">
                                <button onClick={() => editAdminProduct(product)} disabled={adminSaving} className="text-sm font-bold text-blue-700 hover:underline disabled:opacity-50">Edit</button>
<button onClick={() => deleteAdminProduct(product)} disabled={adminSaving} className="text-sm font-bold text-red-600 hover:underline disabled:opacity-50">Delete</button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
            </section>
            )}


            {activeSection === "staff" && currentUser.role === "admin" && (
              <section className="mt-8 space-y-6">
                <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <h2 className="text-2xl font-bold text-slate-900">Staff Management</h2>
                  <p className="mt-1 text-sm text-slate-500">Create employee and mechanic accounts and manage existing staff roles.</p>
                  <form onSubmit={createStaffAccount} className="mt-6 grid gap-3 md:grid-cols-2">
                    <input value={newStaff.full_name} onChange={(event) => setNewStaff((value) => ({ ...value, full_name: event.target.value }))} required minLength={2} maxLength={120} placeholder="Full name" className="rounded-lg border px-3 py-3 text-sm" />
                    <input type="email" value={newStaff.email} onChange={(event) => setNewStaff((value) => ({ ...value, email: event.target.value }))} required maxLength={254} placeholder="Email address" className="rounded-lg border px-3 py-3 text-sm" />
                    <input type="password" value={newStaff.password} onChange={(event) => setNewStaff((value) => ({ ...value, password: event.target.value }))} required minLength={8} maxLength={72} placeholder="Temporary password (8+ characters)" className="rounded-lg border px-3 py-3 text-sm" />
                    <select value={newStaff.role} onChange={(event) => setNewStaff((value) => ({ ...value, role: event.target.value }))} className="rounded-lg border bg-white px-3 py-3 text-sm"><option value="employee">Employee</option><option value="mechanic">Mechanic</option></select>
                    <button type="submit" disabled={adminSaving} className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50 md:col-span-2">{adminSaving ? "Creating..." : "Create Staff Account"}</button>
                  </form>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3"><h3 className="text-xl font-bold">Existing Staff</h3><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold">{staff.length} accounts</span></div>
                  {staff.length === 0 ? <p className="py-8 text-center text-slate-500">No staff accounts found.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full text-left"><thead><tr className="border-b text-sm text-slate-500"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Created</th></tr></thead><tbody>{staff.map((member) => <tr key={member.id} className="border-b last:border-0"><td className="p-3 font-semibold">{member.full_name || "—"}</td><td className="p-3 text-slate-600">{member.email}</td><td className="p-3">{member.role === "admin" ? <span className="font-bold text-green-700">Admin</span> : <select aria-label={"Role for " + member.email} value={member.role} disabled={updating === member.id} onChange={(event) => updateStaffRole(member.id, event.target.value)} className="rounded-lg border bg-white px-2 py-2 text-sm"><option value="employee">Employee</option><option value="mechanic">Mechanic</option><option value="customer">Customer</option></select>}</td><td className="p-3 text-sm text-slate-500">{formatDate(member.created_at)}</td></tr>)}</tbody></table></div>}
                </div>
              </section>
            )}

            {activeSection === "customers" && (
              <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="text-2xl font-bold text-slate-900">Customers</h2><p className="mt-1 text-sm text-slate-500">Customer accounts and contact information.</p></div>
                  <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold">{customers.length} customers</span>
                </div>
                {customers.length === 0 ? <p className="py-10 text-center text-slate-500">No customers found.</p> : (
                  <div className="mt-6 overflow-x-auto"><table className="w-full text-left"><thead><tr className="border-b text-sm text-slate-500"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Phone</th></tr></thead><tbody>
                    {customers.map((customer) => <tr key={customer.id} className="border-b last:border-0"><td className="p-3 font-semibold">{customer.full_name || customer.name || "—"}</td><td className="p-3 text-slate-600">{customer.email || "—"}</td><td className="p-3 text-slate-600">{customer.phone || customer.phone_number || "—"}</td></tr>)}
                  </tbody></table></div>
                )}
              </section>
            )}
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
  ...(currentUser?.role === "customer"
    ? [
        { name: "My Orders", path: "/my-orders" },
        { name: "My Repairs", path: "/my-repairs" },
      ]
    : []),
  ...(currentUser &&
  ["admin", "employee", "mechanic"].includes(currentUser.role)
    ? [{ name: "Dashboard", path: "/dashboard" }]
    : []),
];

  return (
    <>
      <div className="bg-[#14231f] px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-emerald-100 sm:text-xs">
        Your next ride starts here. Discover your perfect bike!
      </div>

      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/95 shadow-[0_2px_14px_rgba(15,23,42,0.035)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-xl bg-[#14231f] p-2.5 text-white shadow-lg shadow-emerald-950/15">
              <Bike size={25} />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-slate-950">
                BIKE<span className="text-green-700">SHOP</span>
              </span>
              <p className="text-[10px] font-medium tracking-[3px] text-slate-400">
                RIDE YOUR WAY
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-[13px] font-bold text-slate-600 md:flex">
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
            {currentUser?.role === "customer" && (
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
                {currentUser.role === "customer" && (
                  <Link
                    to="/cart"
                    onClick={() => setMobileMenu(false)}
                    className="flex items-center gap-2 text-slate-700"
                  >
                    <ShoppingBag size={18} />
                    Shopping Cart ({cartCount})
                  </Link>
                )}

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
      <section className="relative isolate overflow-hidden bg-[#101b1a] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 md:grid-cols-[1fr_0.95fr] md:py-24 lg:px-8">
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

          <div className="relative min-h-[320px] overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900 shadow-2xl shadow-black/30 md:min-h-[440px]">
            <img src="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=1400&auto=format&fit=crop&q=90" alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-slate-950/10" />
            <div className="absolute bottom-0 left-0 p-7 sm:p-9">
              <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur">Built for the ride</span>
              <p className="mt-4 max-w-sm text-2xl font-black leading-tight text-white sm:text-3xl">Gear up. Get out. Go further.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-20">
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

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/shop?category=${encodeURIComponent(category.name)}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-green-600 hover:shadow-lg"
            >
              <div className="h-36 overflow-hidden bg-slate-100 sm:h-44">
                <img
                  src={getCategoryImage(category, products)}
                  alt={category.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between gap-2 p-4 sm:p-5">
                <span className="font-bold">{category.name}</span>
                <ChevronRight
                  size={18}
                  className="shrink-0 text-slate-400 group-hover:text-green-700"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-100 bg-[#f5f7f6] py-16 lg:py-20">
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

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} showCartAction={false} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function ShopPage({ products, categories, addToCart, currentUser }) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(
    () => new URLSearchParams(window.location.search).get("category") || "All"
  );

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

function ProductCard({ product, addToCart, currentUser, showCartAction = true }) {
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

          {showCartAction && currentUser?.role === "customer" ? (
            <button
              disabled={product.stock_qty <= 0}
              onClick={() => addToCart?.(product)}
              className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              aria-label={`Add ${product.name} to cart`}
            >
              <ShoppingBag size={17} />
              <span>Add</span>
            </button>
          ) : showCartAction && !currentUser ? (
            <Link
              to="/login"
              className="flex items-center gap-2 rounded-full border border-green-700 bg-green-50 px-4 py-3 text-sm font-bold text-green-700 transition hover:bg-green-700 hover:text-white"
            >
              <ShoppingBag size={17} />
              <span>Log in to add</span>
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}


function ProductPage({ products, addToCart, currentUser }) {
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

          {currentUser?.role === "customer" ? (
            <button
              disabled={product.stock_qty <= 0}
              onClick={() => addToCart(product)}
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-green-700 px-8 py-4 font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-300 md:w-auto"
            >
              <ShoppingBag size={20} />
              Add to Cart
            </button>
          ) : currentUser ? (
            <p className="mt-8 text-sm font-semibold text-slate-500">Shopping cart is available to customer accounts.</p>
          ) : (
            <Link to="/login" className="mt-8 inline-flex items-center gap-3 rounded-full bg-green-700 px-8 py-4 font-bold text-white hover:bg-green-800">
              <ShoppingBag size={20} />
              Sign in to Add to Cart
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

function CartPage({ cart, cartLoading, cartError, cartLocked, updateQuantity, removeFromCart }) {
  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price_centavos || 0) * item.quantity,
    0
  );

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-16 lg:px-8">
      <h1 className="text-4xl font-black">Your Shopping Cart</h1>
      <p className="mt-2 text-slate-500">
        Your cart is saved to your customer account.
      </p>

      {cartLoading ? (
        <div className="py-24 text-center text-slate-500">Loading your cart...</div>
      ) : cartError ? (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {cartError}
          <p className="mt-2 text-sm">Please refresh the page and try again.</p>
        </div>
      ) : cart.length === 0 ? (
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
            {cartLocked && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Your cart is temporarily locked because you have a pending Maya payment. Continue to checkout or wait for the payment to expire.
              </div>
            )}
            {cart.map((item) => (
              <div
                key={item.cart_item_id || item.id}
                className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 p-5"
              >
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-4xl">🚲</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">{item.name}</h3>
                  <p className="mt-1 text-sm text-green-700">
                    {formatPrice(item.price_centavos)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {(item.available_stock_qty ?? item.stock_qty) > 0
                      ? `${item.available_stock_qty ?? item.stock_qty} currently available`
                      : "Currently unavailable"}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      disabled={cartLocked}
                      className="rounded-lg border p-1.5 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Decrease ${item.name} quantity`}
                    >
                      <Minus size={15} />
                    </button>
                    <span className="min-w-5 text-center font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      disabled={cartLocked || item.quantity >= Number(item.available_stock_qty ?? item.stock_qty ?? 0)}
                      className="rounded-lg border p-1.5 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Increase ${item.name} quantity`}
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <p className="font-bold">
                    {formatPrice(Number(item.price_centavos || 0) * item.quantity)}
                  </p>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    disabled={cartLocked}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black">Order Summary</h2>
            <div className="mt-6 flex justify-between text-sm">
              <span className="text-slate-500">Items ({cart.reduce((sum, item) => sum + item.quantity, 0)})</span>
              <span className="font-bold">{formatPrice(subtotal)}</span>
            </div>
            <div className="mt-4 flex justify-between border-t pt-4">
              <span className="font-bold">Subtotal</span>
              <span className="text-xl font-black text-green-700">
                {formatPrice(subtotal)}
              </span>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              Delivery fees, if applicable, will be calculated during checkout.
            </p>
            <Link
              to="/checkout"
              className="mt-6 block w-full rounded-full bg-green-700 px-6 py-4 text-center font-bold text-white transition hover:bg-green-800"
            >
              {cartLocked ? "Continue Payment" : "Proceed to Checkout"}
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}

function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState("");

  async function loadOrders() {
    try {
      setLoading(true);
      setError("");
      const result = await apiRequest("/orders?limit=100");
      setOrders(result.data || []);
    } catch (err) {
      setError(err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const requestId = window.setTimeout(() => {
      loadOrders();
    }, 0);
    return () => window.clearTimeout(requestId);
  }, []);

  async function cancelOrder(order) {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;

    try {
      setUpdatingOrder(order.id);
      await apiRequest(`/orders/${order.id}/cancel`, { method: "POST" });
      window.alert("Your order has been cancelled.");
      await loadOrders();
    } catch (err) {
      window.alert(err.message || "Unable to cancel this order.");
      await loadOrders();
    } finally {
      setUpdatingOrder("");
    }
  }

  function getStatusLabel(order) {
    if (order.status === "ready") {
      return order.fulfillment_type === "delivery" ? "Out for Delivery" : "Ready for Pickup";
    }
    if (order.status === "pending_payment") return "Pending Payment";
    if (order.status === "expired") return "Payment Expired";
    if (order.status === "cancelled" && order.payments?.some((payment) => payment.status === "failed")) {
      return "Payment Failed";
    }
    return String(order.status || "unknown").replaceAll("_", " ");
  }

  function getStatusColor(status) {
    if (status === "paid" || status === "completed") return "bg-green-100 text-green-800";
    if (status === "processing" || status === "ready") return "bg-blue-100 text-blue-800";
    if (status === "cancelled" || status === "expired") return "bg-red-100 text-red-700";
    return "bg-amber-100 text-amber-800";
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-12 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-green-700">Your account</p>
          <h1 className="mt-2 text-4xl font-black">My Orders</h1>
          <p className="mt-2 text-slate-500">Track your purchases and manage eligible cancellations.</p>
        </div>
        <button
          onClick={loadOrders}
          disabled={loading}
          className="rounded-full border border-slate-200 px-5 py-3 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh Orders"}
        </button>
      </div>

      {loading ? (
        <p className="py-20 text-center text-slate-500">Loading your orders...</p>
      ) : error ? (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {error}
          <button onClick={loadOrders} className="ml-3 font-bold underline">Try again</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="py-24 text-center">
          <ShoppingBag size={55} className="mx-auto text-slate-300" />
          <h2 className="mt-5 text-2xl font-bold">No orders yet</h2>
          <p className="mt-2 text-slate-500">Your purchases will appear here.</p>
          <Link to="/shop" className="mt-6 inline-flex rounded-full bg-green-700 px-7 py-3 font-bold text-white">Start Shopping</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Order</p>
                  <h2 className="mt-1 break-all text-lg font-black">{order.order_number || order.id}</h2>
                  <p className="mt-1 text-sm text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
                </div>
                <span className={`rounded-full px-4 py-2 text-sm font-bold capitalize ${getStatusColor(order.status)}`}>
                  {getStatusLabel(order)}
                </span>
              </div>

              <div className="mt-5 divide-y divide-slate-100 border-y border-slate-100">
                {(order.order_items || []).map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                    <div>
                      <p className="font-semibold">{item.product_name}</p>
                      <p className="text-slate-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-bold">{formatPrice(Number(item.unit_price_centavos || 0) * Number(item.quantity || 0))}</p>
                  </div>
                ))}
              </div>

              {(order.order_status_history || []).length > 0 && (
                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Order Updates</p>
                  <div className="space-y-2">
                    {[...(order.order_status_history || [])]
                      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
                      .map((entry) => (
                        <div key={entry.id} className="flex flex-wrap justify-between gap-2 text-sm">
                          <span className="font-semibold capitalize">{String(entry.to_status).replaceAll("_", " ")}</span>
                          <span className="text-slate-500">{new Date(entry.created_at).toLocaleString()}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 text-sm text-slate-500">
                  <p>Method: <span className="font-semibold capitalize text-slate-700">{String(order.fulfillment_type || "").replaceAll("_", " ")}</span></p>
                  {order.fulfillment_type === "delivery" && order.shipping_address && (
                    <p>Delivery to: <span className="font-semibold text-slate-700">{order.shipping_address}, {order.shipping_city}</span></p>
                  )}
                  <p>
                    Payment: <span className="font-semibold capitalize text-slate-700">{order.payments?.[0]?.status || "Not started"}</span>
                    {order.payments?.some((payment) => payment.refund_status === "pending") && <span className="ml-2 font-bold text-amber-700">Refund pending</span>}
                    {order.payments?.some((payment) => payment.refund_status === "refunded") && <span className="ml-2 font-bold text-green-700">Refund completed</span>}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Order Total</p>
                  <p className="text-2xl font-black text-green-700">{formatPrice(order.total_centavos)}</p>
                  {order.status === "paid" && order.sales_channel === "online" && (
                    <button
                      onClick={() => cancelOrder(order)}
                      disabled={updatingOrder === order.id}
                      className="mt-3 rounded-full border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {updatingOrder === order.id ? "Cancelling..." : "Cancel Order"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function CheckoutPage({ cart, currentUser, onCheckoutStarted }) {
  const navigate = useNavigate();
  const [fulfillmentType, setFulfillmentType] = useState("store_pickup");
  const [shippingName, setShippingName] = useState(currentUser?.full_name || "");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => {
    const savedKey = localStorage.getItem("bike_shop_checkout_key");
    if (savedKey) return savedKey;
    const newKey = `bike-shop-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem("bike_shop_checkout_key", newKey);
    return newKey;
  });

  useEffect(() => {
    let active = true;
    apiRequest("/orders?status=pending_payment&limit=10")
      .then((result) => {
        if (!active) return;
        const pendingOrder = (result.data || []).find(
          (order) => order.expires_at && new Date(order.expires_at).getTime() > Date.now()
        );
        if (!pendingOrder) return;
        setOrderId(pendingOrder.id);
        setFulfillmentType(pendingOrder.fulfillment_type || "store_pickup");
        setShippingName(pendingOrder.shipping_name || currentUser?.full_name || "");
        setShippingPhone(pendingOrder.shipping_phone || "");
        setShippingAddress(pendingOrder.shipping_address || "");
        setShippingCity(pendingOrder.shipping_city || "");
        onCheckoutStarted(true);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [currentUser?.full_name, onCheckoutStarted]);

  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price_centavos || 0) * item.quantity,
    0
  );

  async function handleCheckout(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      let activeOrderId = orderId;

      if (!activeOrderId) {
        const orderResponse = await apiRequest("/orders/checkout", {
          method: "POST",
          body: JSON.stringify({
            fulfillment_type: fulfillmentType,
            shipping_fee_centavos: 0,
            idempotency_key: idempotencyKey,
            ...(fulfillmentType === "delivery"
              ? {
                  shipping_name: shippingName.trim(),
                  shipping_phone: shippingPhone.trim(),
                  shipping_address: shippingAddress.trim(),
                  shipping_city: shippingCity.trim(),
                }
              : {}),
          }),
        });

        activeOrderId = orderResponse.data?.order_id;
        if (!activeOrderId) {
          throw new Error("The order was created, but no order number was returned.");
        }
        setOrderId(activeOrderId);
      }

      onCheckoutStarted(true);
      const paymentResponse = await apiRequest(
        `/payments/orders/${activeOrderId}/checkout`,
        { method: "POST" }
      );

      const checkoutUrl = paymentResponse.data?.checkout_url;
      if (!checkoutUrl) {
        throw new Error("Maya did not return a checkout link. Please try again.");
      }

      window.location.assign(checkoutUrl);
    } catch (err) {
      const message = err.message || "Unable to start checkout. Please try again.";
      if (message.toLowerCase().includes("expired")) {
        const newKey = `bike-shop-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        localStorage.setItem("bike_shop_checkout_key", newKey);
        setIdempotencyKey(newKey);
        setOrderId("");
        onCheckoutStarted(false);
        setError("Your previous checkout expired. Your cart is still saved. Click Proceed to Maya Checkout to create a new order.");
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  if (cart.length === 0 && !orderId) {
    return (
      <main className="mx-auto min-h-[60vh] max-w-3xl px-6 py-20 text-center">
        <h1 className="text-3xl font-black">Your cart is empty</h1>
        <p className="mt-3 text-slate-500">Add products before checking out.</p>
        <Link to="/shop" className="mt-6 inline-flex rounded-full bg-green-700 px-7 py-3 font-bold text-white">
          Browse Products
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-12 lg:px-8">
      <button
        type="button"
        onClick={() => navigate("/cart")}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-green-700"
      >
        <ArrowLeft size={17} /> Back to Cart
      </button>

      <h1 className="text-4xl font-black">Checkout</h1>
      <p className="mt-2 text-slate-500">Choose how you want to receive your order.</p>

      <form onSubmit={handleCheckout} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black">Fulfillment Method</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className={`cursor-pointer rounded-xl border p-4 ${fulfillmentType === "store_pickup" ? "border-green-700 bg-green-50" : "border-slate-200"}`}>
                <input
                  type="radio"
                  name="fulfillment"
                  value="store_pickup"
                  checked={fulfillmentType === "store_pickup"}
                  disabled={Boolean(orderId)}
                  onChange={() => setFulfillmentType("store_pickup")}
                  className="mr-2 accent-green-700"
                />
                <span className="font-bold">Store Pickup</span>
                <p className="mt-2 text-sm text-slate-500">Pick up your order at the shop.</p>
              </label>
              <label className={`cursor-pointer rounded-xl border p-4 ${fulfillmentType === "delivery" ? "border-green-700 bg-green-50" : "border-slate-200"}`}>
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={fulfillmentType === "delivery"}
                  disabled={Boolean(orderId)}
                  onChange={() => setFulfillmentType("delivery")}
                  className="mr-2 accent-green-700"
                />
                <span className="font-bold">Delivery</span>
                <p className="mt-2 text-sm text-slate-500">Have your order delivered to your address.</p>
              </label>
            </div>
          </section>

          {fulfillmentType === "delivery" && (
            <section className="rounded-2xl border border-slate-200 p-6">
              <h2 className="text-xl font-black">Delivery Details</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">
                  Full Name
                  <input
                    value={shippingName}
                    disabled={Boolean(orderId)}
                    onChange={(event) => setShippingName(event.target.value)}
                    required
                    minLength={2}
                    maxLength={120}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-700"
                    placeholder="Your full name"
                  />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  Contact Number
                  <input
                    value={shippingPhone}
                    disabled={Boolean(orderId)}
                    onChange={(event) => setShippingPhone(event.target.value)}
                    required
                    minLength={7}
                    maxLength={30}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-700"
                    placeholder="09XX XXX XXXX"
                  />
                </label>
                <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                  Complete Address
                  <textarea
                    value={shippingAddress}
                    disabled={Boolean(orderId)}
                    onChange={(event) => setShippingAddress(event.target.value)}
                    required
                    minLength={5}
                    maxLength={300}
                    rows={3}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-700"
                    placeholder="House number, street, barangay"
                  />
                </label>
                <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                  City / Municipality
                  <input
                    value={shippingCity}
                    disabled={Boolean(orderId)}
                    onChange={(event) => setShippingCity(event.target.value)}
                    required
                    minLength={2}
                    maxLength={100}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-700"
                    placeholder="City or municipality"
                  />
                </label>
              </div>
            </section>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-black">Order Summary</h2>
          <div className="mt-5 space-y-4">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between gap-4 text-sm">
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-slate-500">Qty: {item.quantity}</p>
                </div>
                <p className="font-bold">{formatPrice(Number(item.price_centavos || 0) * item.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-3 border-t pt-5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-bold">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery Fee</span>
              <span className="font-bold">{formatPrice(0)}</span>
            </div>
            <div className="flex justify-between border-t pt-4">
              <span className="font-bold">Total</span>
              <span className="text-xl font-black text-green-700">{formatPrice(subtotal)}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading || (!orderId && cart.length === 0)}
            className="mt-6 w-full rounded-full bg-green-700 px-6 py-4 font-bold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Connecting to Maya..." : orderId ? "Retry Maya Checkout" : "Proceed to Maya Checkout"}
          </button>
          <p className="mt-3 text-center text-xs text-slate-400">
            Your order is reserved for 30 minutes while payment is pending.
          </p>
        </aside>
      </form>
    </main>
  );
}

function PaymentResultPage({ onPaymentConfirmed, onPaymentUnlocked }) {
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("orderId");
  const mayaStatus = params.get("status") || "";
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState(
    orderId ? "" : "The payment return link is missing its order number."
  );
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    let active = true;

    if (!orderId) {
      return () => {
        active = false;
      };
    }

    const requestId = window.setTimeout(() => {
      setLoading(true);
      setError("");
      apiRequest(`/orders/${orderId}`)
      .then((result) => {
        if (!active) return;
        setOrder(result.data);
        if (result.data?.status === "paid") {
          localStorage.removeItem("bike_shop_checkout_key");
          onPaymentConfirmed([]);
          onPaymentUnlocked(false);
        } else if (["cancelled", "expired"].includes(result.data?.status)) {
          localStorage.removeItem("bike_shop_checkout_key");
          onPaymentUnlocked(false);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to retrieve your order.");
      })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(requestId);
    };
  }, [orderId, refreshCount, onPaymentConfirmed, onPaymentUnlocked]);

  const paid = order?.status === "paid";
  const failed = ["cancelled", "expired"].includes(order?.status);

  return (
    <main className="mx-auto min-h-[70vh] max-w-3xl px-6 py-20 text-center">
      {loading ? (
        <div className="py-16">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-green-700" />
          <p className="mt-5 font-semibold text-slate-600">Checking your payment...</p>
        </div>
      ) : error ? (
        <>
          <h1 className="text-3xl font-black text-red-700">Unable to verify payment</h1>
          <p className="mt-3 text-slate-500">{error}</p>
          <button onClick={() => setRefreshCount((value) => value + 1)} className="mt-6 rounded-full bg-green-700 px-7 py-3 font-bold text-white">Try Again</button>
        </>
      ) : paid ? (
        <>
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-700">✓</div>
          <h1 className="mt-6 text-3xl font-black">Payment Successful!</h1>
          <p className="mt-3 text-slate-500">Your payment has been confirmed by Maya.</p>
          <div className="mt-8 rounded-2xl border border-slate-200 p-6 text-left">
            <p className="text-sm text-slate-500">Order Number</p>
            <p className="mt-1 break-all font-bold">{order.order_number || order.id}</p>
            <p className="mt-4 text-sm text-slate-500">Total Paid</p>
            <p className="mt-1 text-2xl font-black text-green-700">{formatPrice(order.total_centavos)}</p>
          </div>
          <button onClick={() => navigate("/shop")} className="mt-7 rounded-full bg-green-700 px-8 py-3 font-bold text-white">Continue Shopping</button>
        </>
      ) : failed ? (
        <>
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-4xl text-red-700">×</div>
          <h1 className="mt-6 text-3xl font-black">Payment Not Completed</h1>
          <p className="mt-3 text-slate-500">Your order was not paid. Your cart items are still available.</p>
          <button onClick={() => navigate("/checkout")} className="mt-7 rounded-full bg-green-700 px-8 py-3 font-bold text-white">Try Checkout Again</button>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-black">Payment Is Being Verified</h1>
          <p className="mt-3 text-slate-500">
            {mayaStatus === "success"
              ? "Maya returned a successful payment response. We're waiting for the verified webhook confirmation."
              : "We're waiting for Maya to confirm the final payment result. Please do not pay again yet."}
          </p>
          <p className="mt-3 text-sm text-slate-400">Order: {order?.order_number || order?.id || orderId}</p>
          <button onClick={() => setRefreshCount((value) => value + 1)} className="mt-7 rounded-full bg-green-700 px-8 py-3 font-bold text-white">Refresh Payment Status</button>
        </>
      )}
    </main>
  );
}

function MyRepairsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  async function loadRepairs() {
    try {
      setLoading(true);
      setError("");
      const result = await apiRequest("/bookings?limit=100");
      setBookings(result.data || []);
    } catch (err) {
      setError(err.message || "Unable to load your repair bookings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const requestId = window.setTimeout(() => {
      loadRepairs();
    }, 0);
    return () => window.clearTimeout(requestId);
  }, []);

  async function cancelRepair(booking) {
    if (!window.confirm("Are you sure you want to cancel this repair booking?")) return;

    try {
      setUpdating(booking.id);
      await apiRequest(`/bookings/${booking.id}/cancel`, { method: "PATCH" });
      window.alert("Repair booking cancelled.");
      await loadRepairs();
    } catch (err) {
      window.alert(err.message || "Unable to cancel this repair booking.");
      await loadRepairs();
    } finally {
      setUpdating("");
    }
  }

  function repairStatusLabel(status) {
    return String(status || "unknown").replaceAll("_", " ");
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-12 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-green-700">Service tracking</p>
          <h1 className="mt-2 text-4xl font-black">My Repairs</h1>
          <p className="mt-2 text-slate-500">Follow your bike repair from booking to pickup.</p>
        </div>
        <button onClick={loadRepairs} disabled={loading} className="rounded-full border border-slate-200 px-5 py-3 text-sm font-bold hover:bg-slate-50 disabled:opacity-50">
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading ? (
        <p className="py-20 text-center text-slate-500">Loading repair bookings...</p>
      ) : error ? (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">{error}</div>
      ) : bookings.length === 0 ? (
        <div className="py-24 text-center">
          <Wrench size={55} className="mx-auto text-slate-300" />
          <h2 className="mt-5 text-2xl font-bold">No repair bookings yet</h2>
          <p className="mt-2 text-slate-500">Book a repair appointment when your bike needs attention.</p>
          <Link to="/services" className="mt-6 inline-flex rounded-full bg-green-700 px-7 py-3 font-bold text-white">Book a Repair</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {bookings.map((booking) => (
            <article key={booking.id} className="rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black">{booking.service_slots?.service_types?.name || "Bike Repair"}</h2>
                  <p className="mt-1 text-sm text-slate-500">Appointment: {booking.service_slots?.starts_at ? new Date(booking.service_slots.starts_at).toLocaleString() : "Not available"}</p>
                </div>
                <span className={`rounded-full px-4 py-2 text-sm font-bold capitalize ${["completed"].includes(booking.status) ? "bg-green-100 text-green-800" : ["cancelled","expired"].includes(booking.status) ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                  {repairStatusLabel(booking.status)}
                </span>
              </div>

              <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Bike Details</p>
                  <p className="mt-1 font-semibold">{booking.bike_description || booking.bikes?.nickname || "Not provided"}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Repair Problem</p>
                  <p className="mt-1 font-semibold">{booking.problem_description || "Not provided"}</p>
                </div>
              </div>

              {booking.final_cost_centavos !== null && booking.final_cost_centavos !== undefined && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Final Repair Cost</p>
                    <p className="mt-1 text-2xl font-black text-green-700">{formatPrice(booking.final_cost_centavos)}</p>
                  </div>
                  <span className={`rounded-full px-4 py-2 text-sm font-bold ${booking.payment_status === "paid" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                    {booking.payment_status === "paid" ? "Paid" : "Pay at Shop"}
                  </span>
                </div>
              )}

              {(booking.booking_status_history || []).length > 0 && (
                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Repair Updates</p>
                  <div className="space-y-2">
                    {[...(booking.booking_status_history || [])]
                      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
                      .map((entry) => (
                        <div key={entry.id} className="flex flex-wrap justify-between gap-2 text-sm">
                          <span className="font-semibold capitalize">{String(entry.to_status).replaceAll("_", " ")}</span>
                          <span className="text-slate-500">{new Date(entry.created_at).toLocaleString()}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {["pending", "confirmed"].includes(booking.status) && (
                <button
                  onClick={() => cancelRepair(booking)}
                  disabled={updating === booking.id}
                  className="mt-5 rounded-full border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  {updating === booking.id ? "Cancelling..." : "Cancel Booking"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function ServicesPage({ currentUser }) {
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [serviceId, setServiceId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [bikeDescription, setBikeDescription] = useState("");
  const [problemDescription, setProblemDescription] = useState("");
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/bookings/services")
      .then((result) => {
        if (!active) return;
        const availableServices = result.data || [];
        setServices(availableServices);
        if (availableServices.length) setServiceId(String(availableServices[0].id));
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load repair services.");
      })
      .finally(() => {
        if (active) setLoadingServices(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!serviceId || !appointmentDate) {
      return () => { active = false; };
    }

    const dayStart = new Date(`${appointmentDate}T00:00:00`);
    const now = new Date();
    const from = dayStart > now ? dayStart : now;
    const to = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const requestId = window.setTimeout(() => {
      setLoadingSlots(true);
      setSelectedSlotId("");
      apiRequest(`/bookings/slots?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}&service_type_id=${encodeURIComponent(serviceId)}`)
      .then((result) => {
        if (!active) return;
        const availableSlots = result.data || [];
        setSlots(availableSlots);
        if (availableSlots.length) setSelectedSlotId(availableSlots[0].id);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load appointment times.");
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(requestId);
    };
  }, [serviceId, appointmentDate]);

  async function submitBooking(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!currentUser || currentUser.role !== "customer") {
      setError("Please sign in with a customer account to book a repair.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/bookings", {
        method: "POST",
        body: JSON.stringify({
          slot_id: selectedSlotId,
          bike_description: bikeDescription.trim(),
          problem_description: problemDescription.trim(),
          bike_id: null,
        }),
      });
      setSuccess("Your repair request was submitted. You can track it in My Repairs.");
      setBikeDescription("");
      setProblemDescription("");
      setSelectedSlotId("");
      window.location.assign("/my-repairs");
    } catch (err) {
      setError(err.message || "Unable to submit your repair booking.");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedService = services.find((service) => String(service.id) === serviceId);

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-14 lg:px-8">
      <div className="text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-green-700">More than just a bike shop</p>
        <h1 className="mt-2 text-4xl font-black">Bike Repair Services</h1>
        <p className="mt-3 text-slate-500">Tell us what your bike needs and choose an available appointment.</p>
      </div>

      <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-2xl font-black">Book a Repair</h2>
        {!currentUser ? (
          <div className="mt-5 rounded-xl bg-green-50 p-5 text-center">
            <p className="font-semibold text-slate-700">Sign in or create a customer account to book a repair.</p>
            <Link to="/login" className="mt-4 inline-flex rounded-full bg-green-700 px-6 py-3 font-bold text-white">Sign In / Register</Link>
          </div>
        ) : currentUser.role !== "customer" ? (
          <p className="mt-5 rounded-xl bg-slate-50 p-5 text-slate-600">Repair appointments can only be submitted by customer accounts.</p>
        ) : (
          <form onSubmit={submitBooking} className="mt-6 space-y-5">
            <label className="block text-sm font-semibold text-slate-700">
              Repair Service
              <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} required disabled={loadingServices || !services.length} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-green-700">
                {services.map((service) => <option key={service.id} value={service.id}>{service.name} — {formatPrice(service.price_centavos)} estimated</option>)}
              </select>
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Preferred Date
              <input type="date" value={appointmentDate} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setAppointmentDate(event.target.value)} required className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-green-700" />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Available Appointment Time
              <select value={selectedSlotId} onChange={(event) => setSelectedSlotId(event.target.value)} required disabled={loadingSlots || !slots.length} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-green-700">
                <option value="">{loadingSlots ? "Loading times..." : slots.length ? "Select a time" : "No available times for this date"}</option>
                {slots.map((slot) => <option key={slot.id} value={slot.id}>{new Date(slot.starts_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</option>)}
              </select>
              {!loadingSlots && !slots.length && <p className="mt-2 text-xs text-slate-500">Choose another date to see available appointments.</p>}
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Bike Details
              <input value={bikeDescription} onChange={(event) => setBikeDescription(event.target.value)} required minLength={3} maxLength={180} placeholder="Example: Mountain bike, 29-inch, Shimano hydraulic brakes" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-700" />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Describe the Problem
              <textarea value={problemDescription} onChange={(event) => setProblemDescription(event.target.value)} required minLength={10} maxLength={1000} rows={4} placeholder="Tell us what is wrong with your bike..." className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-green-700" />
            </label>

            {selectedService && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Estimated service price: <strong>{formatPrice(selectedService.price_centavos)}</strong>. The mechanic will confirm the final repair cost after inspection.</p>}
            {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
            {success && <p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">{success}</p>}

            <button type="submit" disabled={submitting || loadingSlots || !selectedSlotId || !bikeDescription.trim() || problemDescription.trim().length < 10} className="w-full rounded-full bg-green-700 px-6 py-4 font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50">
              {submitting ? "Submitting Booking..." : "Submit Repair Booking"}
            </button>
            <p className="text-center text-xs text-slate-400">Your booking starts as Pending. You can track updates in My Repairs. Payment is collected at the shop when the repair is ready.</p>
          </form>
        )}
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 p-7">
          <div className="inline-flex rounded-xl bg-green-100 p-4 text-green-700"><Wrench size={28} /></div>
          <h2 className="mt-5 text-xl font-bold">Bike Maintenance</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Professional repair and maintenance services for your bicycle.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-7">
          <div className="inline-flex rounded-xl bg-green-100 p-4 text-green-700"><ShieldCheck size={28} /></div>
          <h2 className="mt-5 text-xl font-bold">Trusted Products</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Find the parts and accessories you need for your next ride.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-7">
          <div className="inline-flex rounded-xl bg-green-100 p-4 text-green-700"><Truck size={28} /></div>
          <h2 className="mt-5 text-xl font-bold">Easy Pickup</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Book a repair and pick up your bike when the work is complete.</p>
        </div>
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
