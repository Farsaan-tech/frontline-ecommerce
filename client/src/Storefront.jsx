
import "./Storefront.css";
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api";
const STORE_SLUG = "frontline-demo-store-2026";

function Storefront() {
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [orderResult, setOrderResult] = useState(null);

  const [customer, setCustomer] = useState({
    name: "",
    email: "",
    phone: ""
  });

  const [address, setAddress] = useState({
    address: "",
    city: "",
    country: "",
    postalCode: ""
  });

  const [selectedShippingCode, setSelectedShippingCode] = useState("");

  useEffect(() => {
    async function loadStore() {
      try {
        const response = await fetch(
          `${API_URL}/products/store/${STORE_SLUG}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load store");
        }

        setStore(data.store);
       
        const availableMethods = (data.store.shippingSettings?.methods || [])
  .filter(method => method.isActive);

if (availableMethods.length > 0) {
  setSelectedShippingCode(availableMethods[0].code);
}
        setProducts(data.products);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadStore();
  }, []);

  function addToCart(product) {
    setMessage("");
    setOrderResult(null);

    if (product.stock < 1) {
      setMessage("This product is out of stock.");
      return;
    }

    const existingItem = cart.find(
      item => item.product._id === product._id
    );

    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        setMessage("You have reached the available stock.");
        return;
      }

      setCart(current =>
        current.map(item =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart(current => [...current, { product, quantity: 1 }]);
    }

    setMessage(`${product.name} added to cart.`);
  }

  function changeQuantity(productId, change) {
    setCart(current =>
      current
        .map(item => {
          if (item.product._id !== productId) return item;

          const quantity = item.quantity + change;

          if (quantity > item.product.stock) return item;

          return { ...item, quantity };
        })
        .filter(item => item.quantity > 0)
    );
  }

  function removeFromCart(productId) {
    setCart(current =>
      current.filter(item => item.product._id !== productId)
    );
  }

  function updateCustomer(event) {
    const { name, value } = event.target;
    setCustomer(current => ({ ...current, [name]: value }));
  }

  function updateAddress(event) {
    const { name, value } = event.target;
    setAddress(current => ({ ...current, [name]: value }));
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0
  );

  const shippingMethods = (store?.shippingSettings?.methods || [])
  .filter(method => method.isActive);

const selectedShippingMethod = shippingMethods.find(
  method => method.code === selectedShippingCode
);

const freeShippingThreshold =
  store?.shippingSettings?.freeShippingThreshold;

const qualifiesForFreeShipping =
  freeShippingThreshold !== null &&
  freeShippingThreshold !== undefined &&
  cartTotal >= freeShippingThreshold;

const shippingFee =
  !store?.shippingSettings?.enabled ||
  qualifiesForFreeShipping
    ? 0
    : Number(selectedShippingMethod?.fee || 0);

const taxEnabled = store?.taxSettings?.enabled === true;

const taxRate = taxEnabled
  ? Number(store.taxSettings.rate || 0)
  : 0;

const taxInclusive = taxEnabled &&
  store.taxSettings.taxInclusive === true;

let taxAmount = 0;

if (taxEnabled && taxRate > 0) {
  taxAmount = taxInclusive
    ? cartTotal - cartTotal / (1 + taxRate / 100)
    : cartTotal * taxRate / 100;
}

taxAmount = Math.round((taxAmount + Number.EPSILON) * 100) / 100;

const orderTotal = Math.round(
  (
    cartTotal +
    shippingFee +
    (taxInclusive ? 0 : taxAmount) +
    Number.EPSILON
  ) * 100
) / 100;

  async function placeOrder(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setOrderResult(null);

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/orders/${STORE_SLUG}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
  customer,
  shippingAddress: address,
  shippingMethodCode: selectedShippingCode,
  items: cart.map(item => ({
    productId: item.product._id,
    quantity: item.quantity
  }))
})
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not place order");
      }

      setOrderResult(data.order);
      setCart([]);
      setMessage("Your order was created successfully.");

      // Refresh product stock from the server.
      const productResponse = await fetch(
        `${API_URL}/products/store/${STORE_SLUG}`
      );

      if (productResponse.ok) {
        const productData = await productResponse.json();
        setProducts(productData.products);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <main className="shop-message">Loading store...</main>;
  }

  if (error && !store) {
    return <main className="shop-message">{error}</main>;
  }

  if (!store) {
    return <main className="shop-message">Store not found.</main>;
  }

if (orderResult) {
  return (
    <main className="shop order-confirmation-page">
      <section className="order-confirmation-card">
        <div className="order-confirmation-icon">✓</div>

        <p className="confirmation-eyebrow">
          ORDER RECEIVED
        </p>

        <h1>Thank you for your order!</h1>

        <p className="confirmation-description">
          Your order has been successfully submitted.
          We have received your details and will process
          your order shortly.
        </p>

        <div className="confirmation-order-number">
          <span>Order number</span>
          <strong>{orderResult.orderNumber}</strong>
        </div>

        <div className="confirmation-details">
          <div>
            <span>Order total</span>
            <strong>
              {orderResult.currency}{" "}
              {Number(orderResult.total).toFixed(2)}
            </strong>
          </div>

          <div>
            <span>Order status</span>
            <strong>{orderResult.orderStatus}</strong>
          </div>

          <div>
            <span>Payment status</span>
            <strong>{orderResult.paymentStatus}</strong>
          </div>
        </div>

        <p className="confirmation-payment-note">
          Payment has not been collected. Your payment status
          will remain pending until a payment method is integrated.
        </p>

        <button
          className="shop-add-button"
          onClick={() => {
            setOrderResult(null);
            setMessage("");
            setError("");
          }}
        >
          Continue shopping
        </button>
      </section>
    </main>
  );
}

  return (
    <main className="shop">
      <header className="shop-header">
        <h1>{store.name}</h1>
        <p>{store.description || "Welcome to our online store."}</p>
        <div className="cart-indicator">
          Shopping cart: {cartCount} items
        </div>
      </header>

      <section className="shop-products">
        <h2>Our Products</h2>

        {message && <p className="shop-notice">{message}</p>}
        {error && <p className="shop-error">{error}</p>}

        {products.length === 0 ? (
          <p>No products available yet.</p>
        ) : (
          <div className="shop-grid">
            {products.map(product => (
              <article className="shop-card" key={product._id}>
                {product.images?.[0] && (
                  <img src={product.images[0]} alt={product.name} />
                )}

                <div className="shop-card-content">
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>

                  <strong>
                    {store.currency} {product.price.toFixed(2)}
                  </strong>

                  <p className="shop-stock">
                    {product.stock > 0
                      ? `${product.stock} available`
                      : "Out of stock"}
                  </p>

                  <button
                    className="shop-add-button"
                    onClick={() => addToCart(product)}
                    disabled={product.stock < 1}
                  >
                    Add to cart
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="shop-cart">
        <h2>Your Shopping Cart ({cartCount})</h2>

        {cart.length === 0 ? (
          <p>Your cart is empty.</p>
        ) : (
          <>
            {cart.map(item => (
              <div className="shop-cart-item" key={item.product._id}>
                <div>
                  <strong>{item.product.name}</strong>
                  <p>
                    {store.currency} {item.product.price.toFixed(2)} each
                  </p>
                </div>

                <div className="shop-quantity">
                  <button
                    type="button"
                    onClick={() => changeQuantity(item.product._id, -1)}
                  >
                    −
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    type="button"
                    onClick={() => changeQuantity(item.product._id, 1)}
                    disabled={item.quantity >= item.product.stock}
                  >
                    +
                  </button>
                </div>

                <strong>
                  {store.currency}{" "}
                  {(item.product.price * item.quantity).toFixed(2)}
                </strong>

                <button
                  type="button"
                  className="shop-remove-button"
                  onClick={() => removeFromCart(item.product._id)}
                >
                  Remove
                </button>
              </div>
            ))}

           <h3>Shipping method</h3>

{!store.shippingSettings?.enabled ? (
  <p>Shipping is disabled for this store.</p>
) : shippingMethods.length === 0 ? (
  <p>No shipping methods are currently available.</p>
) : (
  <div className="checkout-shipping-options">
    {shippingMethods.map(method => (
      <label
        className="checkout-shipping-option"
        key={method.code}
      >
        <input
          type="radio"
          name="shippingMethod"
          value={method.code}
          checked={selectedShippingCode === method.code}
          onChange={() => setSelectedShippingCode(method.code)}
        />

        <span>
          <strong>{method.name}</strong>
          <small>
            Estimated delivery: {method.estimatedDays} days
          </small>
        </span>

        <strong>
          {store.currency} {Number(method.fee).toFixed(2)}
        </strong>
      </label>
    ))}
  </div>
)}

{qualifiesForFreeShipping && (
  <p className="shop-notice">You qualify for free shipping!</p>
)}


<div className="shop-cart-total">
  <p>
    Products subtotal: {store.currency} {cartTotal.toFixed(2)}
  </p>

  <p>
    Shipping: {store.currency} {shippingFee.toFixed(2)}
  </p>

  {taxEnabled && taxRate > 0 && (
    <p>
      {store.taxSettings.taxName || "VAT"} ({taxRate}%)
      {taxInclusive ? " (included)" : ""}:{" "}
      {store.currency} {taxAmount.toFixed(2)}
    </p>
  )}

  <h3>
    Order total: {store.currency} {orderTotal.toFixed(2)}
  </h3>
</div>
          </>
        )}
      </section>

      {cart.length > 0 && (
        <section className="shop-checkout">
          <h2>Checkout</h2>
          <p>Enter your details to submit your order.</p>

          <form onSubmit={placeOrder}>
            <h3>Customer information</h3>

            <label>Full name *</label>
            <input
              name="name"
              value={customer.name}
              onChange={updateCustomer}
              required
            />

            <label>Email address *</label>
            <input
              name="email"
              type="email"
              value={customer.email}
              onChange={updateCustomer}
              required
            />

            <label>Phone number</label>
            <input
              name="phone"
              type="tel"
              value={customer.phone}
              onChange={updateCustomer}
            />

            <h3>Delivery address</h3>

            <label>Street address *</label>
            <input
              name="address"
              value={address.address}
              onChange={updateAddress}
              required
            />

            <label>City *</label>
            <input
              name="city"
              value={address.city}
              onChange={updateAddress}
              required
            />

            <label>Country *</label>
            <input
              name="country"
              value={address.country}
              onChange={updateAddress}
              required
            />

            <label>Postal code</label>
            <input
              name="postalCode"
              value={address.postalCode}
              onChange={updateAddress}
            />

            <div className="shop-cart-total">
              Order total: {store.currency} {cartTotal.toFixed(2)}
            </div>

            <button
              type="submit"
              className="shop-add-button"
              disabled={submitting}
            >
              {submitting ? "Submitting order..." : "Place order"}
            </button>

            <p className="shop-checkout-note">
              Payment is not collected yet. Payment integration will be
              added separately.
            </p>
          </form>
        </section>
      )}

      
    </main>
  );
}

export default Storefront;
