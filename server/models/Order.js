
const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    name: {
      type: String,
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    price: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },

    orderNumber: {
      type: String,
      required: true
    },

    customer: {
      name: {
        type: String,
        required: true
      },

      email: {
        type: String,
        required: true,
        lowercase: true
      },

      phone: {
        type: String,
        default: ""
      }
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: items => items.length > 0,
        message: "An order must contain at least one item"
      }
    },

    shippingAddress: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      country: { type: String, required: true },
      postalCode: { type: String, default: "" }
    },

    shipping: {
      method: {
        type: String,
        default: "standard"
      },

      courier: {
        type: String,
        default: ""
      },

      trackingNumber: {
        type: String,
        default: ""
      },

      trackingUrl: {
        type: String,
        default: ""
      },

      estimatedDelivery: {
        type: Date,
        default: null
      },

      shippedAt: {
        type: Date,
        default: null
      },

      deliveredAt: {
        type: Date,
        default: null
      }
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0
    },

    shippingFee: {
      type: Number,
      default: 0,
      min: 0
    },

    taxName: {
  type: String,
  default: "VAT"
},

taxRate: {
  type: Number,
  default: 0,
  min: 0,
  max: 100
},

taxAmount: {
  type: Number,
  default: 0,
  min: 0
},

taxInclusive: {
  type: Boolean,
  default: false
},

    total: {
      type: Number,
      required: true,
      min: 0
    },

    currency: {
      type: String,
      default: "USD"
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending"
    },

    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
      ],
      default: "pending"
    }
  },
  {
    timestamps: true
  }
);

orderSchema.index(
  { store: 1, orderNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model("Order", orderSchema);
