
const mongoose = require("mongoose");

const shippingMethodSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    code: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    fee: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    estimatedDays: {
      type: Number,
      min: 0,
      default: 3
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { _id: false }
);

const storeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    ownerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    description: {
      type: String,
      default: ""
    },

    logo: {
      type: String,
      default: ""
    },

    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true
    },

    country: {
      type: String,
      required: true
    },

    // Store contact information
    contact: {
      email: {
        type: String,
        default: ""
      },
      phone: {
        type: String,
        default: ""
      },
      address: {
        type: String,
        default: ""
      }
    },

    // Storefront appearance
    branding: {
      primaryColor: {
        type: String,
        default: "#1e4678"
      },
      secondaryColor: {
        type: String,
        default: "#f8fafc"
      }
    },

    // Shipping configuration
    shippingSettings: {
      enabled: {
        type: Boolean,
        default: true
      },
      methods: {
        type: [shippingMethodSchema],
        default: [
          {
            name: "Standard",
            code: "standard",
            fee: 0,
            estimatedDays: 3,
            isActive: true
          },
          {
            name: "Express",
            code: "express",
            fee: 0,
            estimatedDays: 1,
            isActive: true
          }
        ]
      },
      freeShippingThreshold: {
        type: Number,
        default: null,
        min: 0
      }
    },

    // Tax configuration
    taxSettings: {
      enabled: {
        type: Boolean,
        default: false
      },
      taxName: {
        type: String,
        default: "VAT"
      },
      rate: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
      },
      taxInclusive: {
        type: Boolean,
        default: false
      }
    },

    // Store policies
    policies: {
      returnPolicy: {
        type: String,
        default: ""
      },
      shippingPolicy: {
        type: String,
        default: ""
      },
      privacyPolicy: {
        type: String,
        default: ""
      },
      termsAndConditions: {
        type: String,
        default: ""
      }
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Store", storeSchema);
