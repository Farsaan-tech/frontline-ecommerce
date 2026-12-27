
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

function App() {
  const [token, setToken] = useState(
    sessionStorage.getItem("frontline_token") || ""
  );

  const [email, setEmail] = useState("test-owner-2026@example.com");
  const [password, setPassword] = useState("");

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [storeSettings, setStoreSettings] = useState(null);
const [settingsLoading, setSettingsLoading] = useState(false);
const [settingsSaving, setSettingsSaving] = useState(false);
  const [shippingForms, setShippingForms] = useState({});
  const [activeTab, setActiveTab] = useState("products");
  const [loading, setLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    name: "",
    description: "",
    price: "",
    compareAtPrice: "",
    category: "",
    stock: "",
    sku: "",
    image: ""
  };

  const [form, setForm] = useState(emptyForm);

  // LOGIN
  async function login(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      sessionStorage.setItem("frontline_token", data.token);
      setToken(data.token);
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // LOAD PRODUCTS
  async function loadProducts() {
    if (!token) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/products`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load products");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // LOAD ORDERS
  async function loadOrders() {
    if (!token) return;

    setOrdersLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/orders`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load orders");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setOrdersLoading(false);
    }
  }
  // LOAD STORE SETTINGS
async function loadStoreSettings() {
  if (!token) return;

  setSettingsLoading(true);
  setError("");
  setMessage("");

  try {
    const response = await fetch(`${API}/settings`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not load store settings");
    }

    setStoreSettings(data.store);
  } catch (err) {
    setError(err.message);
  } finally {
    setSettingsLoading(false);
  }
}

  // LOAD INITIAL DASHBOARD DATA
  useEffect(() => {
    if (token) {
      loadProducts();
    }
  }, [token]);

  // FORM INPUT HANDLING
  function updateField(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  // SAVE PRODUCT
  async function saveProduct(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const price = Number(form.price);
    const stock = Number(form.stock);

    const compareAtPrice =
      form.compareAtPrice === ""
        ? null
        : Number(form.compareAtPrice);

    if (
      !form.name.trim() ||
      !form.category.trim() ||
      form.price === "" ||
      form.stock === "" ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      (compareAtPrice !== null &&
        (!Number.isFinite(compareAtPrice) || compareAtPrice < 0))
    ) {
      setError(
        "Enter a valid name, category, price and stock quantity."
      );
      return;
    }

    const body = {
      name: form.name.trim(),
      description: form.description,
      price,
      compareAtPrice,
      category: form.category.trim(),
      stock,
      sku: form.sku.trim(),
      images: form.image.trim() ? [form.image.trim()] : []
    };

    setLoading(true);

    try {
      const response = await fetch(
        editingId
          ? `${API}/products/${editingId}`
          : `${API}/products`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(body)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save product");
      }

      setMessage(
        editingId ? "Product updated." : "Product created."
      );

      setForm(emptyForm);
      setEditingId(null);

      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // EDIT PRODUCT
  function startEditing(product) {
    setEditingId(product._id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      compareAtPrice:
        product.compareAtPrice == null
          ? ""
          : String(product.compareAtPrice),
      category: product.category || "",
      stock: String(product.stock ?? 0),
      sku: product.sku || "",
      image: product.images?.[0] || ""
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // DELETE PRODUCT
  async function deleteProduct(id) {
    if (
      !window.confirm(
        "Are you sure you want to delete this product?"
      )
    ) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/products/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete product");
      }

      setMessage("Product deleted.");
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  // CANCEL PRODUCT EDITING
  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
  }

  // UPDATE ORDER STATUS
  async function updateOrderStatus(orderId, orderStatus) {
    const confirmed = window.confirm(
      `Change this order status to ${orderStatus}?`
    );

    if (!confirmed) {
      await loadOrders();
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ orderStatus })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not update order"
        );
      }

      setMessage("Order status updated successfully.");

      await loadOrders();
      await loadProducts();
    } catch (err) {
      setError(err.message);
      await loadOrders();
    }
  }



  // UPDATE SHIPPING FORM
  function updateShippingField(orderId, field, value) {
    setShippingForms(previous => ({
      ...previous,
      [orderId]: {
        ...previous[orderId],
        [field]: value
      }
    }));
  }

  // SAVE SHIPPING INFORMATION
  async function saveShipping(order) {
    const form = shippingForms[order._id] || {};

    const body = {
      method: form.method ?? order.shipping?.method ?? "standard",
      courier: form.courier ?? order.shipping?.courier ?? "",
      trackingNumber: form.trackingNumber ?? order.shipping?.trackingNumber ?? "",
      trackingUrl: form.trackingUrl ?? order.shipping?.trackingUrl ?? "",
      estimatedDelivery:
        form.estimatedDelivery ??
        (order.shipping?.estimatedDelivery
          ? new Date(order.shipping.estimatedDelivery)
              .toISOString()
              .slice(0, 10)
          : "")
    };

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/orders/${order._id}/shipping`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(body)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not save shipping information"
        );
      }

      setMessage("Shipping information saved successfully.");
      await loadOrders();

    } catch (err) {
      setError(err.message);
    }
  }

   
// SAVE STORE SETTINGS
async function saveStoreSettings(event) {
  event.preventDefault();

  if (!storeSettings) return;

  setSettingsSaving(true);
  setError("");
  setMessage("");

  try {
    const response = await fetch(`${API}/settings`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(storeSettings)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not save store settings");
    }

    setStoreSettings(data.store);
    setMessage("Store settings saved successfully.");
  } catch (err) {
    setError(err.message);
  } finally {
    setSettingsSaving(false);
  }
}

// UPDATE STORE SETTINGS FIELD
function updateStoreSetting(section, field, value) {
  setStoreSettings(previous => ({
    ...previous,
    [section]: {
      ...previous[section],
      [field]: value
    }
  }));
}


  // LOGOUT
  function logout() {
    sessionStorage.removeItem("frontline_token");

    setToken("");
    setProducts([]);
    setOrders([]);
    setForm(emptyForm);
    setEditingId(null);
    setActiveTab("products");
    setError("");
    setMessage("");
  }

  // LOGIN SCREEN
  if (!token) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="brand-mark">F</div>

          <p className="eyebrow">
            FRONTLINE E-COMMERCE
          </p>

          <h1>Welcome back</h1>

          <p className="muted">
            Sign in to manage your online store.
          </p>

          {error && (
            <div className="alert error">{error}</div>
          )}

          <label>Email address</label>

          <input
            type="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            required
          />

          <label>Password</label>

          <input
            type="password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            required
          />

          <button
            className="primary-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </main>
    );
  }

  // DASHBOARD
  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">F</div>

          <div>
            <strong>Frontline</strong>
            <small>E-commerce</small>
          </div>
        </div>

        <p className="nav-heading">
          STORE MANAGEMENT
        </p>

        <button
          className={`nav-item ${
            activeTab === "products" ? "active" : ""
          }`}
          onClick={() => {
            setActiveTab("products");
            setError("");
            setMessage("");
          }}
        >
          ▦ Products
        </button>

        <button
          className={`nav-item ${
            activeTab === "orders" ? "active" : ""
          }`}
          onClick={() => {
            setActiveTab("orders");
            setError("");
            setMessage("");
            loadOrders();
          }}
        >
          ◷ Orders
        </button>

        <div className="nav-item">
          ♙ Customers
        </div>

        <button
  className={`nav-item ${
    activeTab === "settings" ? "active" : ""
  }`}
  onClick={() => {
    setActiveTab("settings");
    setError("");
    setMessage("");
    loadStoreSettings();
  }}
>
  ⚙ Settings
</button>

        <div className="sidebar-bottom">
          <span>Store administration</span>

          <button
            className="logout-button"
            onClick={logout}
          >
            Log out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <p className="eyebrow">
              STORE ADMINISTRATION
            </p>

            <h1>
  {activeTab === "products"
    ? "Products"
    : activeTab === "orders"
      ? "Orders"
      : "Store Settings"}
</h1>
          </div>

          <span className="status-pill">
            ● Connected
          </span>
        </header>

        {error && (
          <div className="alert error">{error}</div>
        )}

        {message && (
          <div className="alert success">{message}</div>
        )}

        {/* PRODUCTS SCREEN */}
        {activeTab === "products" && (
          <>
            <section className="stats-grid">

              <div className="stat-card">
                <span>Total products</span>
                <strong>{products.length}</strong>
              </div>

              <div className="stat-card">
                <span>Total stock units</span>

                <strong>
                  {products.reduce(
                    (total, product) =>
                      total + (product.stock || 0),
                    0
                  )}
                </strong>
              </div>

              <div className="stat-card">
                <span>Active products</span>

                <strong>
                  {
                    products.filter(
                      product => product.isActive
                    ).length
                  }
                </strong>
              </div>

            </section>

            {/* ADD OR EDIT PRODUCT */}
            <section className="panel">

              <div className="panel-heading">
                <div>
                  <h2>
                    {editingId
                      ? "Edit product"
                      : "Add a product"}
                  </h2>

                  <p>
                    Manage product information, pricing and inventory.
                  </p>
                </div>
              </div>

              <form
                className="product-form"
                onSubmit={saveProduct}
              >
                <div className="form-grid">

                  <div>
                    <label>Product name *</label>

                    <input
                      name="name"
                      value={form.name}
                      onChange={updateField}
                      placeholder="e.g. Samsung Galaxy S26"
                      required
                    />
                  </div>

                  <div>
                    <label>Category *</label>

                    <input
                      name="category"
                      value={form.category}
                      onChange={updateField}
                      placeholder="Electronics"
                      required
                    />
                  </div>

                  <div>
                    <label>Selling price *</label>

                    <input
                      name="price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={updateField}
                      placeholder="3499"
                      required
                    />
                  </div>

                  <div>
                    <label>Original price</label>

                    <input
                      name="compareAtPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.compareAtPrice}
                      onChange={updateField}
                      placeholder="3799"
                    />
                  </div>

                  <div>
                    <label>Stock quantity *</label>

                    <input
                      name="stock"
                      type="number"
                      min="0"
                      step="1"
                      value={form.stock}
                      onChange={updateField}
                      placeholder="15"
                      required
                    />
                  </div>

                  <div>
                    <label>SKU</label>

                    <input
                      name="sku"
                      value={form.sku}
                      onChange={updateField}
                      placeholder="SAMSUNG-S26"
                    />
                  </div>

                  <div className="full-width">
                    <label>Product image URL</label>

                    <input
                      name="image"
                      type="url"
                      value={form.image}
                      onChange={updateField}
                      placeholder="https://example.com/product-image.jpg"
                    />
                  </div>

                  <div className="full-width">
                    <label>Description</label>

                    <textarea
                      name="description"
                      value={form.description}
                      onChange={updateField}
                      placeholder="Describe your product..."
                      rows="3"
                    />
                  </div>

                </div>

                <div className="form-actions">

                  {editingId && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={cancelEditing}
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    className="primary-button"
                    disabled={loading}
                  >
                    {loading
                      ? "Saving..."
                      : editingId
                        ? "Save changes"
                        : "Add product"}
                  </button>

                </div>
              </form>
            </section>

            {/* PRODUCT INVENTORY */}
            <section className="panel">

              <div className="panel-heading">
                <div>
                  <h2>Product inventory</h2>
                  <p>Your store's saved products.</p>
                </div>

                <button
                  className="secondary-button"
                  onClick={loadProducts}
                  disabled={loading}
                >
                  Refresh
                </button>
              </div>

              {loading && (
                <p className="muted">
                  Loading products...
                </p>
              )}

              {!loading && products.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">▦</div>
                  <h3>No products yet</h3>
                  <p>
                    Add your first product using the form above.
                  </p>
                </div>
              )}

              {products.length > 0 && (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {products.map(product => (
                        <tr key={product._id}>
                          <td>
                            <strong>{product.name}</strong>
                            <small>
                              {product.sku || "No SKU"}
                            </small>
                          </td>

                          <td>{product.category}</td>

                          <td>
                            {Number(product.price).toFixed(2)}
                          </td>

                          <td>{product.stock}</td>

                          <td>
                            <div className="table-actions">

                              <button
                                className="text-button"
                                onClick={() =>
                                  startEditing(product)
                                }
                              >
                                Edit
                              </button>

                              <button
                                className="delete-button"
                                onClick={() =>
                                  deleteProduct(product._id)
                                }
                              >
                                Delete
                              </button>

                            </div>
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
        

{/* STORE SETTINGS SCREEN */}
{activeTab === "settings" && (
  <section className="panel settings-page">
    {settingsLoading && (
      <p className="muted">Loading store settings...</p>
    )}

    {!settingsLoading && storeSettings && (
      <form onSubmit={saveStoreSettings}>
        <div className="panel-heading">
          <div>
            <h2>Store configuration</h2>
            <p>Manage your store's identity and business settings.</p>
          </div>
        </div>

        <h3>Basic information</h3>

        <div className="form-grid">
          <div>
            <label>Store name</label>
            <input
              value={storeSettings.name || ""}
              onChange={e =>
                setStoreSettings(p => ({ ...p, name: e.target.value }))
              }
              required
            />
          </div>

          <div>
            <label>Store URL slug</label>
            <input value={storeSettings.slug || ""} disabled />
          </div>

          <div>
            <label>Currency</label>
            <select
              value={storeSettings.currency || "USD"}
              onChange={e =>
                setStoreSettings(p => ({ ...p, currency: e.target.value }))
              }
            >
              <option value="AED">AED - UAE Dirham</option>
              <option value="USD">USD - US Dollar</option>
              <option value="INR">INR - Indian Rupee</option>
              <option value="GBP">GBP - British Pound</option>
              <option value="EUR">EUR - Euro</option>
              <option value="SAR">SAR - Saudi Riyal</option>
            </select>
          </div>

          <div>
            <label>Country</label>
            <input
              value={storeSettings.country || ""}
              onChange={e =>
                setStoreSettings(p => ({ ...p, country: e.target.value }))
              }
              required
            />
          </div>

          <div className="full-width">
            <label>Store description</label>
            <textarea
              rows="3"
              value={storeSettings.description || ""}
              onChange={e =>
                setStoreSettings(p => ({ ...p, description: e.target.value }))
              }
            />
          </div>

          <div className="full-width">
            <label>Store logo URL</label>
            <input
              type="url"
              value={storeSettings.logo || ""}
              onChange={e =>
                setStoreSettings(p => ({ ...p, logo: e.target.value }))
              }
              placeholder="https://example.com/logo.png"
            />
          </div>
        </div>

        <h3>Contact information</h3>

        <div className="form-grid">
          <div>
            <label>Contact email</label>
            <input
              type="email"
              value={storeSettings.contact?.email || ""}
              onChange={e =>
                updateStoreSetting("contact", "email", e.target.value)
              }
            />
          </div>

          <div>
            <label>Contact phone</label>
            <input
              value={storeSettings.contact?.phone || ""}
              onChange={e =>
                updateStoreSetting("contact", "phone", e.target.value)
              }
            />
          </div>

          <div className="full-width">
            <label>Business address</label>
            <textarea
              rows="2"
              value={storeSettings.contact?.address || ""}
              onChange={e =>
                updateStoreSetting("contact", "address", e.target.value)
              }
            />
          </div>
        </div>

        <h3>Store branding</h3>

        <div className="form-grid">
          <div>
            <label>Primary colour</label>
            <input
              type="color"
              value={storeSettings.branding?.primaryColor || "#1e4678"}
              onChange={e =>
                updateStoreSetting("branding", "primaryColor", e.target.value)
              }
            />
          </div>

          <div>
            <label>Secondary colour</label>
            <input
              type="color"
              value={storeSettings.branding?.secondaryColor || "#f8fafc"}
              onChange={e =>
                updateStoreSetting("branding", "secondaryColor", e.target.value)
              }
            />
          </div>
        </div>

       
<h3>Shipping configuration</h3>

<label className="settings-checkbox">
  <input
    type="checkbox"
    checked={storeSettings.shippingSettings?.enabled ?? true}
    onChange={e =>
      updateStoreSetting("shippingSettings", "enabled", e.target.checked)
    }
  />
  Enable shipping
</label>

<div className="form-grid">
  <div>
    <label>Free shipping threshold</label>
    <input
      type="number"
      min="0"
      step="0.01"
      value={storeSettings.shippingSettings?.freeShippingThreshold ?? ""}
      onChange={e =>
        updateStoreSetting(
          "shippingSettings",
          "freeShippingThreshold",
          e.target.value === "" ? null : Number(e.target.value)
        )
      }
      placeholder="Leave empty for no threshold"
    />
  </div>
</div>

<h3>Shipping methods</h3>

{(storeSettings.shippingSettings?.methods || []).map((method, index) => (
  <div className="shipping-method-editor" key={index}>
    <div className="form-grid">
      <div>
        <label>Method name</label>
        <input
          value={method.name}
          onChange={e => {
            const methods = [...storeSettings.shippingSettings.methods];
            methods[index] = { ...methods[index], name: e.target.value };
            updateStoreSetting("shippingSettings", "methods", methods);
          }}
        />
      </div>

      <div>
        <label>Method code</label>
        <input
          value={method.code}
          onChange={e => {
            const methods = [...storeSettings.shippingSettings.methods];
            methods[index] = {
              ...methods[index],
              code: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
            };
            updateStoreSetting("shippingSettings", "methods", methods);
          }}
        />
      </div>

      <div>
        <label>Shipping fee</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={method.fee}
          onChange={e => {
            const methods = [...storeSettings.shippingSettings.methods];
            methods[index] = { ...methods[index], fee: Number(e.target.value) };
            updateStoreSetting("shippingSettings", "methods", methods);
          }}
        />
      </div>

      <div>
        <label>Estimated delivery (days)</label>
        <input
          type="number"
          min="0"
          step="1"
          value={method.estimatedDays}
          onChange={e => {
            const methods = [...storeSettings.shippingSettings.methods];
            methods[index] = {
              ...methods[index],
              estimatedDays: Number(e.target.value)
            };
            updateStoreSetting("shippingSettings", "methods", methods);
          }}
        />
      </div>
    </div>

    <label className="settings-checkbox">
      <input
        type="checkbox"
        checked={method.isActive}
        onChange={e => {
          const methods = [...storeSettings.shippingSettings.methods];
          methods[index] = { ...methods[index], isActive: e.target.checked };
          updateStoreSetting("shippingSettings", "methods", methods);
        }}
      />
      Method active
    </label>

    <button
      type="button"
      className="secondary-button"
      onClick={() => {
        const methods = storeSettings.shippingSettings.methods.filter(
          (_, i) => i !== index
        );
        updateStoreSetting("shippingSettings", "methods", methods);
      }}
    >
      Remove method
    </button>
  </div>
))}

<button
  type="button"
  className="secondary-button"
  onClick={() => {
    const methods = [...(storeSettings.shippingSettings?.methods || [])];

    methods.push({
      name: "New shipping method",
      code: `method-${Date.now()}`,
      fee: 0,
      estimatedDays: 3,
      isActive: true
    });

    updateStoreSetting("shippingSettings", "methods", methods);
  }}
>
  + Add shipping method
</button>


        <h3>Tax configuration</h3>

        <label className="settings-checkbox">
          <input
            type="checkbox"
            checked={storeSettings.taxSettings?.enabled ?? false}
            onChange={e =>
              updateStoreSetting("taxSettings", "enabled", e.target.checked)
            }
          />
          Enable tax
        </label>

        <div className="form-grid">
          <div>
            <label>Tax name</label>
            <input
              value={storeSettings.taxSettings?.taxName || "VAT"}
              onChange={e =>
                updateStoreSetting("taxSettings", "taxName", e.target.value)
              }
            />
          </div>

          <div>
            <label>Tax rate (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={storeSettings.taxSettings?.rate ?? 0}
              onChange={e =>
                updateStoreSetting("taxSettings", "rate", Number(e.target.value))
              }
            />
          </div>
        </div>

        <label className="settings-checkbox">
          <input
            type="checkbox"
            checked={storeSettings.taxSettings?.taxInclusive ?? false}
            onChange={e =>
              updateStoreSetting("taxSettings", "taxInclusive", e.target.checked)
            }
          />
          Prices already include tax
        </label>

        <h3>Store policies</h3>

        {[
          ["returnPolicy", "Return policy"],
          ["shippingPolicy", "Shipping policy"],
          ["privacyPolicy", "Privacy policy"],
          ["termsAndConditions", "Terms and conditions"]
        ].map(([field, label]) => (
          <div className="settings-policy-field" key={field}>
            <label>{label}</label>
            <textarea
              rows="3"
              value={storeSettings.policies?.[field] || ""}
              onChange={e =>
                updateStoreSetting("policies", field, e.target.value)
              }
            />
          </div>
        ))}

        <div className="form-actions">
          <button
            type="submit"
            className="primary-button"
            disabled={settingsSaving}
          >
            {settingsSaving ? "Saving settings..." : "Save store settings"}
          </button>
        </div>
      </form>
    )}

    {!settingsLoading && !storeSettings && (
      <div className="empty-state">
        <h3>Store settings unavailable</h3>
        <p>Open Settings again to retry loading.</p>
        <button
          className="secondary-button"
          type="button"
          onClick={loadStoreSettings}
        >
          Retry
        </button>
      </div>
    )}
  </section>
)}

        {/* ORDERS SCREEN */}
        {activeTab === "orders" && (
          <section className="panel">

            <div className="panel-heading">
              <div>
                <h2>Customer orders</h2>

                <p>
                  View and manage orders received by your store.
                </p>
              </div>

              <button
                className="secondary-button"
                onClick={loadOrders}
                disabled={ordersLoading}
              >
                {ordersLoading
                  ? "Refreshing..."
                  : "Refresh orders"}
              </button>
            </div>

            {!ordersLoading && orders.length > 0 && (
              <div className="stats-grid">
                <div className="stat-card">
                  <span>Total orders</span>
                  <strong>{orders.length}</strong>
                </div>

                <div className="stat-card">
                  <span>Pending orders</span>
                  <strong>
                    {
                      orders.filter(
                        order => order.orderStatus === "pending"
                      ).length
                    }
                  </strong>
                </div>

                <div className="stat-card">
                  <span>Confirmed orders</span>
                  <strong>
                    {
                      orders.filter(
                        order => order.orderStatus === "confirmed"
                      ).length
                    }
                  </strong>
                </div>
              </div>
            )}

            {ordersLoading && (
              <p className="muted">
                Loading orders...
              </p>
            )}

            {!ordersLoading && orders.length === 0 && (
              <div className="empty-state">
                <h3>No orders found</h3>
                <p>
                  New customer orders will appear here.
                </p>
              </div>
            )}

            {!ordersLoading && orders.length > 0 && (
              <div className="orders-list">

                {orders.map(order => (
                  <article
                    className="order-card"
                    key={order._id}
                  >

                    <div className="order-card-header">
                      <div>
                        <strong>{order.orderNumber}</strong>

                        <small>
                          {new Date(
                            order.createdAt
                          ).toLocaleString()}
                        </small>
                      </div>

                      <span
                        className={`order-status status-${order.orderStatus}`}
                      >
                        {order.orderStatus}
                      </span>
                    </div>

                    <div className="order-details-grid">

                      <div>
                        <h4>Customer</h4>

                        <p>{order.customer.name}</p>
                        <p>{order.customer.email}</p>

                        <p>
                          {order.customer.phone ||
                            "No phone provided"}
                        </p>
                      </div>

                      <div>
                        <h4>Delivery address</h4>

                        <p>{order.shippingAddress.address}</p>

                        <p>
                          {order.shippingAddress.city},{" "}
                          {order.shippingAddress.country}
                        </p>

                        <p>
                          {order.shippingAddress.postalCode}
                        </p>
                      </div>

                    </div>
                       
<div className="shipping-management">
  <h4>Shipping management</h4>

  <div className="shipping-form-grid">
    <div>
      <label>Shipping method</label>
      <select
        value={
          shippingForms[order._id]?.method ??
          order.shipping?.method ??
          "standard"
        }
        onChange={event =>
          updateShippingField(
            order._id,
            "method",
            event.target.value
          )
        }
      >
        <option value="standard">Standard</option>
        <option value="express">Express</option>
        <option value="same-day">Same day</option>
        <option value="pickup">Store pickup</option>
      </select>
    </div>

    <div>
      <label>Courier company</label>
      <input
        value={
          shippingForms[order._id]?.courier ??
          order.shipping?.courier ??
          ""
        }
        onChange={event =>
          updateShippingField(
            order._id,
            "courier",
            event.target.value
          )
        }
        placeholder="e.g. Aramex, DHL"
      />
    </div>

    <div>
      <label>Tracking number</label>
      <input
        value={
          shippingForms[order._id]?.trackingNumber ??
          order.shipping?.trackingNumber ??
          ""
        }
        onChange={event =>
          updateShippingField(
            order._id,
            "trackingNumber",
            event.target.value
          )
        }
        placeholder="Enter tracking number"
      />
    </div>

    <div>
      <label>Tracking URL</label>
      <input
        type="url"
        value={
          shippingForms[order._id]?.trackingUrl ??
          order.shipping?.trackingUrl ??
          ""
        }
        onChange={event =>
          updateShippingField(
            order._id,
            "trackingUrl",
            event.target.value
          )
        }
        placeholder="https://courier.com/track/..."
      />
    </div>

    <div>
      <label>Estimated delivery</label>
      <input
        type="date"
        value={
          shippingForms[order._id]?.estimatedDelivery ??
          (order.shipping?.estimatedDelivery
            ? new Date(order.shipping.estimatedDelivery)
                .toISOString()
                .slice(0, 10)
            : "")
        }
        onChange={event =>
          updateShippingField(
            order._id,
            "estimatedDelivery",
            event.target.value
          )
        }
      />
    </div>
  </div>

  <button
    type="button"
    className="primary-button"
    onClick={() => saveShipping(order)}
  >
    Save shipping details
  </button>

  {order.shipping?.trackingNumber && (
    <p className="muted">
      Saved tracking number: {order.shipping.trackingNumber}
    </p>
  )}
</div>
 
                    <h4>Products</h4>

                    <div className="order-products">

                      {order.items.map((item, index) => (
                        <div
                          key={`${order._id}-${index}`}
                        >
                          <span>
                            {item.name} × {item.quantity}
                          </span>

                          <strong>
                            {order.currency}{" "}
                            {(
                              item.price * item.quantity
                            ).toFixed(2)}
                          </strong>
                        </div>
                      ))}

                    </div>
                    
                    <div className="order-products">
  <div>
    <span>Products subtotal</span>
    <strong>
      {order.currency}{" "}
      {Number(order.subtotal || 0).toFixed(2)}
    </strong>
  </div>

  <div>
    <span>Shipping</span>
    <strong>
      {order.currency}{" "}
      {Number(order.shippingFee || 0).toFixed(2)}
    </strong>
  </div>

  {Number(order.taxRate || 0) > 0 && (
    <div>
      <span>
        {order.taxName || "Tax"} ({order.taxRate}%)
        {order.taxInclusive ? " (included)" : ""}
      </span>

      <strong>
        {order.currency}{" "}
        {Number(order.taxAmount || 0).toFixed(2)}
      </strong>
    </div>
  )}
</div>

                    <div className="order-total">
                      <span>Order total</span>

                      <strong>
                        {order.currency}{" "}
                        {Number(order.total).toFixed(2)}
                      </strong>
                    </div>

                    <div className="order-footer">

                      <div>
                        <strong>Payment: </strong>
                        {order.paymentStatus}
                      </div>

                      <div>
                        <label>Update order status</label>

                        <select
                          value={order.orderStatus}
                          disabled={
                            order.orderStatus === "cancelled" ||
                            order.orderStatus === "delivered"
                          }
                          onChange={event =>
                            updateOrderStatus(
                              order._id,
                              event.target.value
                            )
                          }
                        >
                          <option value="pending">
                            Pending
                          </option>

                          <option value="confirmed">
                            Confirmed
                          </option>

                          <option value="processing">
                            Processing
                          </option>

                          <option value="shipped">
                            Shipped
                          </option>

                          <option value="delivered">
                            Delivered
                          </option>

                          <option value="cancelled">
                            Cancelled
                          </option>
                        </select>
                      </div>

                    </div>

                  </article>
                ))}

              </div>
            )}

          </section>
        )}

      </main>
    </div>
  );
}

export default App;
