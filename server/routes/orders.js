
const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");

const Store = require("../models/Store");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { protect } = require("../middleware/auth");
const { sendEmail } = require("../services/emailService");

const router = express.Router();

// Safely display customer and product information in HTML emails.
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// ORDER PLACED EMAIL
async function sendOrderPlacedEmail(order, store) {
  const currency = escapeHtml(order.currency);
  const taxName = escapeHtml(order.taxName || "Tax");
  const taxRate = Number(order.taxRate || 0);
  const taxAmount = Number(order.taxAmount || 0);
  const taxInclusive = order.taxInclusive === true;

  const productRows = order.items.map((item) => `
    <tr>
      <td style="padding:10px;border-bottom:1px solid #eee;">
        ${escapeHtml(item.name)}
      </td>
      <td style="padding:10px;border-bottom:1px solid #eee;">
        ${item.quantity}
      </td>
      <td style="padding:10px;border-bottom:1px solid #eee;">
        ${currency} ${(item.price * item.quantity).toFixed(2)}
      </td>
    </tr>
  `).join("");

  await sendEmail({
    to: order.customer.email,
    subject: `Order received - ${order.orderNumber}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222;">
        <h2>Thank you for your order!</h2>

        <p>Hello ${escapeHtml(order.customer.name)},</p>

        <p>Your order has been successfully received by
        ${escapeHtml(store.name)}.</p>

        <h3>Order details</h3>

        <p><strong>Order number:</strong>
        ${escapeHtml(order.orderNumber)}</p>

        <p><strong>Order status:</strong> Pending</p>
        <p><strong>Payment status:</strong> Pending</p>

        <table style="width:100%;border-collapse:collapse;text-align:left;">
          <thead>
            <tr>
              <th style="padding:10px;">Product</th>
              <th style="padding:10px;">Quantity</th>
              <th style="padding:10px;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${productRows}
          </tbody>
        </table>

        <table style="width:100%;border-collapse:collapse;margin-top:20px;">
  <tr>
    <td style="padding:8px;">Products subtotal</td>
    <td style="padding:8px;text-align:right;">
      ${currency} ${Number(order.subtotal || 0).toFixed(2)}
    </td>
  </tr>

  <tr>
    <td style="padding:8px;">Shipping</td>
    <td style="padding:8px;text-align:right;">
      ${currency} ${Number(order.shippingFee || 0).toFixed(2)}
    </td>
  </tr>

  ${taxRate > 0 ? `
    <tr>
      <td style="padding:8px;">
        ${taxName} (${taxRate}%)
        ${taxInclusive ? "(included)" : ""}
      </td>
      <td style="padding:8px;text-align:right;">
        ${currency} ${taxAmount.toFixed(2)}
      </td>
    </tr>
  ` : ""}

  <tr>
    <td style="padding:12px 8px;border-top:1px solid #ddd;">
      <strong>Order total</strong>
    </td>
    <td style="padding:12px 8px;text-align:right;border-top:1px solid #ddd;">
      <strong>${currency} ${Number(order.total).toFixed(2)}</strong>
    </td>
  </tr>
</table>
        <p>We will notify you when your order status changes.</p>

        <p>Thank you,<br/>
        ${escapeHtml(store.name)}</p>
      </div>
    `
  });
}


async function sendOrderStatusEmail(order, store) {
  const statusMessages = {
    confirmed: "Your order has been confirmed.",
    processing: "Your order is now being prepared.",
    shipped: "Your order has been shipped.",
    delivered: "Your order has been delivered.",
    cancelled: "Your order has been cancelled."
  };

  const message = statusMessages[order.orderStatus];

  if (!message) return;

  await sendEmail({
    to: order.customer.email,
    subject: `Order ${order.orderStatus} - ${order.orderNumber}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222;">
        <h2>Order status update</h2>

        <p>Hello ${escapeHtml(order.customer.name)},</p>

        <p>${message}</p>

        <p><strong>Store:</strong> ${escapeHtml(store.name)}</p>

        <p><strong>Order number:</strong>
        ${escapeHtml(order.orderNumber)}</p>

        <p><strong>Current status:</strong>
        ${escapeHtml(order.orderStatus.toUpperCase())}</p>

${order.orderStatus === "shipped" ? `
  <h3>Shipping information</h3>

  <p><strong>Courier:</strong>
  ${escapeHtml(order.shipping?.courier || "Not specified")}</p>

  <p><strong>Tracking number:</strong>
  ${escapeHtml(order.shipping?.trackingNumber || "Not available")}</p>

  <p><strong>Estimated delivery:</strong>
  ${order.shipping?.estimatedDelivery
    ? new Date(order.shipping.estimatedDelivery).toLocaleDateString()
    : "Not available"}</p>

  ${order.shipping?.trackingUrl ? `
    <p>
      <a href="${escapeHtml(order.shipping.trackingUrl)}">
        Track your shipment
      </a>
    </p>
  ` : ""}
` : ""}

        <p><strong>Total:</strong>
        ${escapeHtml(order.currency)} ${order.total.toFixed(2)}</p>

        <p>Thank you for shopping with us.</p>
        <p>${escapeHtml(store.name)}</p>
      </div>
    `
  });
}


// PUBLIC CUSTOMER ORDER TRACKING
router.post("/track", async (req, res) => {
  try {
    const { orderNumber, email } = req.body;

    if (
      typeof orderNumber !== "string" ||
      !orderNumber.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: "Valid order number and email are required"
      });
    }

    const order = await Order.findOne({
      orderNumber: orderNumber.trim(),
      "customer.email": email.trim().toLowerCase()
    }).select(
  "orderNumber customer.name items subtotal shippingFee taxName taxRate taxAmount taxInclusive total currency paymentStatus orderStatus createdAt shipping"
);

    if (!order) {
      return res.status(404).json({
        message: "Order not found. Check your order number and email."
      });
    }

    return res.json({
      message: "Order found successfully",
      order
    });

  } catch (error) {
    console.error("Order tracking error:", error.message);

    return res.status(500).json({
      message: "Could not retrieve order details"
    });
  }
});

// CUSTOMER CHECKOUT
router.post("/:slug", async (req, res) => {
  let session;

  try {
    session = await mongoose.startSession();

const {
  customer,
  shippingAddress,
  items,
  shippingMethodCode
} = req.body;
    if (
      !customer ||
      typeof customer.name !== "string" ||
      !customer.name.trim() ||
      typeof customer.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())
    ) {
      return res.status(400).json({
        message: "Valid customer name and email are required"
      });
    }

    if (
      !shippingAddress ||
      typeof shippingAddress.address !== "string" ||
      !shippingAddress.address.trim() ||
      typeof shippingAddress.city !== "string" ||
      !shippingAddress.city.trim() ||
      typeof shippingAddress.country !== "string" ||
      !shippingAddress.country.trim()
    ) {
      return res.status(400).json({
        message: "Complete shipping address is required"
      });
    }

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 50
    ) {
      return res.status(400).json({
        message: "Your cart is empty or invalid"
      });
    }

    const productIds = new Set();

    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity in cart"
        });
      }

      const id = item.productId.toLowerCase();

      if (productIds.has(id)) {
        return res.status(400).json({
          message: "Duplicate products are not allowed in the cart"
        });
      }

      productIds.add(id);
    }

    const store = await Store.findOne({
      slug: req.params.slug.toLowerCase(),
      isActive: true
    });

    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    let createdOrder;

    await session.withTransaction(async () => {
      const orderItems = [];
      let subtotal = 0;

      for (const item of items) {
        const product = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            store: store._id,
            isActive: true,
            stock: { $gte: item.quantity }
          },
          { $inc: { stock: -item.quantity } },
          { new: true, session }
        );

        if (!product) {
          const error = new Error(
            "A product is unavailable or has insufficient stock"
          );
          error.statusCode = 409;
          throw error;
        }

        subtotal += product.price * item.quantity;

        orderItems.push({
          product: product._id,
          name: product.name,
          quantity: item.quantity,
          price: product.price
        });
      }

      let shippingFee = 0;
let selectedShippingMethod = null;

if (store.shippingSettings?.enabled) {
  selectedShippingMethod = (
    store.shippingSettings.methods || []
  ).find(
    method =>
      method.code === shippingMethodCode &&
      method.isActive
  );

  if (!selectedShippingMethod) {
    const error = new Error("Please select a valid shipping method");
    error.statusCode = 400;
    throw error;
  }

  const freeShippingThreshold =
    store.shippingSettings.freeShippingThreshold;

  const qualifiesForFreeShipping =
    freeShippingThreshold !== null &&
    freeShippingThreshold !== undefined &&
    subtotal >= freeShippingThreshold;

  shippingFee = qualifiesForFreeShipping
    ? 0
    : selectedShippingMethod.fee;
}

// Calculate tax using the store's saved tax settings.
const taxEnabled = store.taxSettings?.enabled === true;

const taxName = taxEnabled
  ? store.taxSettings.taxName || "VAT"
  : "VAT";

const taxRate = taxEnabled
  ? Number(store.taxSettings.rate || 0)
  : 0;

const taxInclusive = taxEnabled
  ? store.taxSettings.taxInclusive === true
  : false;

let taxAmount = 0;

if (taxEnabled && taxRate > 0) {
  if (taxInclusive) {
    // Extract the tax already included in product prices.
    taxAmount = subtotal - subtotal / (1 + taxRate / 100);
  } else {
    // Add tax on top of product prices.
    taxAmount = subtotal * taxRate / 100;
  }
}

taxAmount = Math.round((taxAmount + Number.EPSILON) * 100) / 100;

const finalTotal = Math.round(
  (
    subtotal +
    shippingFee +
    (taxInclusive ? 0 : taxAmount) +
    Number.EPSILON
  ) * 100
) / 100;

const order = new Order({
        store: store._id,
        orderNumber:
          "FL-" +
          Date.now() +
          "-" +
          crypto.randomBytes(3).toString("hex").toUpperCase(),
        customer: {
          name: customer.name.trim(),
          email: customer.email.trim().toLowerCase(),
          phone:
            typeof customer.phone === "string"
              ? customer.phone.trim()
              : ""
        },
        items: orderItems,
        shippingAddress: {
          address: shippingAddress.address.trim(),
          city: shippingAddress.city.trim(),
          country: shippingAddress.country.trim(),
          postalCode:
            typeof shippingAddress.postalCode === "string"
              ? shippingAddress.postalCode.trim()
              : ""
        },
        subtotal,
shippingFee,
taxName,
taxRate,
taxAmount,
taxInclusive,
total: finalTotal,
shipping: {
  method: selectedShippingMethod?.code || "standard"
},
        currency: store.currency,
        paymentStatus: "pending",
        orderStatus: "pending"
      });

      await order.save({ session });
      createdOrder = order;
    });

    // Send confirmation email after the database transaction commits.
    // An email failure must not undo a successfully placed order.
    try {
      await sendOrderPlacedEmail(createdOrder, store);
      console.log(
        `Order confirmation email sent: ${createdOrder.orderNumber}`
      );
    } catch (emailError) {
      console.error(
        `Order email failed for ${createdOrder.orderNumber}:`,
        emailError.message
      );
    }

    return res.status(201).json({
      message: "Order created successfully",
      order: {
        id: createdOrder._id,
        orderNumber: createdOrder.orderNumber,
        items: createdOrder.items,
        subtotal: createdOrder.subtotal,
shippingFee: createdOrder.shippingFee,
taxName: createdOrder.taxName,
taxRate: createdOrder.taxRate,
taxAmount: createdOrder.taxAmount,
taxInclusive: createdOrder.taxInclusive,
total: createdOrder.total,
        currency: createdOrder.currency,
        paymentStatus: createdOrder.paymentStatus,
        orderStatus: createdOrder.orderStatus
      }
    });

  } catch (error) {
    console.error("Checkout error:", error.message);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Could not place your order"
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// ALL ROUTES BELOW REQUIRE STORE OWNER AUTHENTICATION
router.use(protect);

// GET ALL ORDERS FOR THE LOGGED-IN OWNER'S STORE
router.get("/", async (req, res) => {
  try {
    const orders = await Order.find({
      store: req.user.store
    }).sort({ createdAt: -1 });

    return res.json({
      count: orders.length,
      orders
    });

  } catch (error) {
    console.error("Get orders error:", error.message);

    return res.status(500).json({
      message: "Could not retrieve orders"
    });
  }
});


// UPDATE ORDER STATUS
router.patch("/:id/status", async (req, res) => {
  let session;

  try {
    const { orderStatus } = req.body;

    const allowedStatuses = [
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled"
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: "Invalid order status"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    session = await mongoose.startSession();

    let updatedOrder;

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: req.params.id,
        store: req.user.store
      }).session(session);

      if (!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        throw error;
      }

      if (
        order.orderStatus === "cancelled" ||
        order.orderStatus === "delivered"
      ) {
        const error = new Error(
          "This order can no longer be changed"
        );
        error.statusCode = 409;
        throw error;
      }

      if (orderStatus === "cancelled") {
        if (!["pending", "confirmed"].includes(order.orderStatus)) {
          const error = new Error(
            "Only pending or confirmed orders can be cancelled"
          );
          error.statusCode = 409;
          throw error;
        }

        for (const item of order.items) {
          await Product.updateOne(
            {
              _id: item.product,
              store: req.user.store
            },
            {
              $inc: { stock: item.quantity }
            },
            { session }
          );
        }
      }

      order.orderStatus = orderStatus;

// Automatically record shipping and delivery dates.
if (orderStatus === "shipped" && !order.shipping.shippedAt) {
  order.shipping.shippedAt = new Date();
}

if (orderStatus === "delivered" && !order.shipping.deliveredAt) {
  order.shipping.deliveredAt = new Date();
}
      await order.save({ session });

      updatedOrder = order;
    });

    // Send customer status notification after database update.
    try {
      const store = await Store.findById(updatedOrder.store);

      if (store) {
        await sendOrderStatusEmail(updatedOrder, store);

        console.log(
          `Order status email sent: ${updatedOrder.orderNumber}`
        );
      } else {
        console.error("Store not found for order email.");
      }
    } catch (emailError) {
      console.error(
        `Order status email failed for ${updatedOrder.orderNumber}:`,
        emailError.message
      );
    }

    return res.json({
      message: "Order status updated successfully",
      order: updatedOrder
    });

  } catch (error) {
    console.error("Update order error:", error.message);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Could not update order"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

module.exports = router;

// UPDATE SHIPPING INFORMATION
router.patch("/:id/shipping", async (req, res) => {
  try {
    const {
      method,
      courier,
      trackingNumber,
      trackingUrl,
      estimatedDelivery
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    if (
      trackingUrl &&
      !/^https?:\/\/.+/i.test(trackingUrl)
    ) {
      return res.status(400).json({
        message: "Invalid tracking URL"
      });
    }

    if (
      estimatedDelivery &&
      Number.isNaN(Date.parse(estimatedDelivery))
    ) {
      return res.status(400).json({
        message: "Invalid estimated delivery date"
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      store: req.user.store
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    if (order.orderStatus === "cancelled") {
      return res.status(409).json({
        message: "Cannot update shipping for a cancelled order"
      });
    }

    if (method !== undefined) {
      if (typeof method !== "string" || !method.trim()) {
        return res.status(400).json({
          message: "Invalid shipping method"
        });
      }

      order.shipping.method = method.trim();
    }

    if (courier !== undefined) {
      order.shipping.courier = String(courier).trim();
    }

    if (trackingNumber !== undefined) {
      order.shipping.trackingNumber = String(trackingNumber).trim();
    }

    if (trackingUrl !== undefined) {
      order.shipping.trackingUrl = trackingUrl.trim();
    }

    if (estimatedDelivery !== undefined) {
      order.shipping.estimatedDelivery = estimatedDelivery
        ? new Date(estimatedDelivery)
        : null;
    }

    await order.save();

    return res.json({
      message: "Shipping information updated successfully",
      order
    });

  } catch (error) {
    console.error("Update shipping error:", error.message);

    return res.status(500).json({
      message: "Could not update shipping information"
    });
  }
});
