
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },

    description: {
      type: String,
      default: ""
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    compareAtPrice: {
      type: Number,
      default: null,
      min: 0
    },

    images: {
      type: [String],
      default: []
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    stock: {
      type: Number,
      default: 0,
      min: 0
    },

    isActive: {
      type: Boolean,
      default: true
    },

    sku: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

// A product slug must be unique within its own store.
productSchema.index(
  { store: 1, slug: 1 },
  { unique: true }
);

module.exports = mongoose.model("Product", productSchema);
