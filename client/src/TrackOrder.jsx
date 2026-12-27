
import { useState } from "react";
import "./TrackOrder.css";

const API = "http://localhost:5000/api";

function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function trackOrder(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setOrder(null);

    try {
      const response = await fetch(`${API}/orders/track`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          email: email.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not find order");
      }

      setOrder(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="tracking-page">
      <section className="tracking-card">
        <p className="tracking-eyebrow">
          FRONTLINE E-COMMERCE
        </p>

        <h1>Track your order</h1>

        <p className="tracking-description">
          Enter your order number and email address to
          check the latest status of your order.
        </p>

        <form onSubmit={trackOrder}>
          <label>Order number</label>

          <input
            type="text"
            placeholder="FL-XXXXXXXX"
            value={orderNumber}
            onChange={event =>
              setOrderNumber(event.target.value)
            }
            required
          />

          <label>Email address</label>

          <input
            type="email"
            placeholder="Your checkout email"
            value={email}
            onChange={event =>
              setEmail(event.target.value)
            }
            required
          />

          {error && (
            <div className="tracking-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
          >
            {loading ? "Searching..." : "Track order"}
          </button>
        </form>

        {order && (
          <div className="tracking-result">
            <div className="tracking-success-icon">✓</div>

            <h2>Order found</h2>

            <p className="tracking-order-number">
              {order.orderNumber}
            </p>


{order.orderStatus === "cancelled" ? (
  <div className="tracking-cancelled">
    <strong>Order cancelled</strong>
    <p>This order is no longer being processed.</p>
  </div>
) : (
  <div className="tracking-timeline">
    {[
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered"
    ].map((status, index) => {
      const stages = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered"
      ];

      const currentIndex = stages.indexOf(order.orderStatus);
      const completed = index <= currentIndex;

      return (
        <div
          className={`tracking-stage ${
            completed ? "completed" : ""
          }`}
          key={status}
        >
          <div className="tracking-stage-circle">
            {completed ? "✓" : index + 1}
          </div>

          <span>
            {status === "pending"
              ? "Order placed"
              : status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        </div>
      );
    })}
  </div>
)}{order.shipping && (
  <div className="customer-shipping">
    <h3>Shipping information</h3>

    <div className="customer-shipping-grid">
      <div>
        <span>Shipping method</span>
        <strong>{order.shipping.method || "Standard"}</strong>
      </div>

      <div>
        <span>Courier company</span>
        <strong>{order.shipping.courier || "Not assigned yet"}</strong>
      </div>

      <div>
        <span>Tracking number</span>
        <strong>{order.shipping.trackingNumber || "Not available yet"}</strong>
      </div>

      <div>
        <span>Estimated delivery</span>
        <strong>
          {order.shipping.estimatedDelivery
            ? new Date(order.shipping.estimatedDelivery).toLocaleDateString()
            : "Not available yet"}
        </strong>
      </div>
    </div>

    {order.shipping.trackingUrl && (
      <a
        className="shipment-track-button"
        href={order.shipping.trackingUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Track shipment
      </a>
    )}
  </div>
)}


            <div className="tracking-info">
              <div>
                <span>Customer</span>
                <strong>{order.customer.name}</strong>
              </div>

              <div>
                <span>Order date</span>
                <strong>
                  {new Date(
                    order.createdAt
                  ).toLocaleDateString()}
                </strong>
              </div>

              <div>
                <span>Order status</span>
                <strong className="tracking-capitalize">
                  {order.orderStatus}
                </strong>
              </div>

              <div>
                <span>Payment status</span>
                <strong className="tracking-capitalize">
                  {order.paymentStatus}
                </strong>
              </div>

              <div>
                <span>Total amount</span>
                <strong>
                  {order.currency}{" "}
                  {Number(order.total).toFixed(2)}
                </strong>
              </div>
            </div>

            <h3>Ordered products</h3>

            <h3>Order summary</h3>

<div className="tracking-price-breakdown">
  <div className="tracking-price-row">
    <span>Products subtotal</span>
    <strong>
      {order.currency} {Number(order.subtotal).toFixed(2)}
    </strong>
  </div>

  <div className="tracking-price-row">
    <span>
      Shipping ({order.shipping?.method || "Standard"})
    </span>
    <strong>
      {order.currency} {Number(order.shippingFee || 0).toFixed(2)}
    </strong>
  </div>

  {Number(order.taxRate || 0) > 0 && (
  <div className="tracking-price-row">
    <span>
      {order.taxName || "Tax"} ({order.taxRate}%)
      {order.taxInclusive ? " (included)" : ""}
    </span>
    <span>${Number(order.taxAmount || 0).toFixed(2)}</span>
  </div>
)}

  <div className="tracking-price-row tracking-price-total">
    <span>Total</span>
    <strong>
      {order.currency} {Number(order.total).toFixed(2)}
    </strong>
  </div>
</div>

<h3>Ordered products</h3>

{order.items.map((item, index) => (
  <div
    className="tracking-product"
    key={`${item.product}-${index}`}
  >
    <span>
      {item.name} × {item.quantity}
    </span>

    <strong>
      {order.currency}{" "}
      {(item.price * item.quantity).toFixed(2)}
    </strong>
  </div>
))}
          </div>
        )}
      </section>
    </main>
  );
}

export default TrackOrder;
