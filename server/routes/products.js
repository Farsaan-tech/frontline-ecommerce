
const express = require("express");
const Product = require("../models/Product");
const Store = require("../models/Store");
const { protect } = require("../middleware/auth");
const router = express.Router();


// PUBLIC STOREFRONT: customers can browse active products without logging in.
router.get("/store/:slug", async (req, res) => {
  try {
    const store = await Store.findOne({
      slug: req.params.slug.toLowerCase(),
      isActive: true
}).select(
  "name slug description logo currency country shippingSettings taxSettings"
);
    if (!store) {
      return res.status(404).json({
        message: "Store not found"
      });
    }

    const products = await Product.find({
      store: store._id,
      isActive: true
    }).sort({ createdAt: -1 });

    res.json({
      store,
      count: products.length,
      products
    });

  } catch (error) {
    res.status(500).json({
      message: "Could not load storefront"
    });
  }
});

// All product management routes require login.
router.use(protect);

// Create a URL-friendly product slug.
function createSlug(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// GET all products belonging to the logged-in user's store.
router.get("/", async (req, res) => {
  try {
    if (!req.user.store) {
      return res.status(400).json({
        message: "User is not linked to a store"
      });
    }

    const products = await Product.find({
      store: req.user.store
    }).sort({ createdAt: -1 });

    res.json({
      count: products.length,
      products
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve products"
    });
  }
});

// CREATE a product.
router.post("/", async (req, res) => {
  try {
    const {
      name,
      description = "",
      price,
      compareAtPrice = null,
      images = [],
      category,
      stock = 0,
      sku
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return res.status(400).json({
        message: "Product name and category are required"
      });
    }

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return res.status(400).json({
        message: "Enter a valid price and stock quantity"
      });
    }

    if (
      compareAtPrice !== null &&
      (!Number.isFinite(compareAtPrice) || compareAtPrice < 0)
    ) {
      return res.status(400).json({
        message: "Enter a valid comparison price"
      });
    }

    if (
      !Array.isArray(images) ||
      !images.every(image => typeof image === "string")
    ) {
      return res.status(400).json({
        message: "Images must be an array of image URLs"
      });
    }

    if (!req.user.store) {
      return res.status(400).json({
        message: "User is not linked to a store"
      });
    }

    const product = await Product.create({
      store: req.user.store,
      name: name.trim(),
      slug: createSlug(name),
      description,
      price,
      compareAtPrice,
      images,
      category: category.trim(),
      stock,
      sku
    });

    res.status(201).json({
      message: "Product created successfully",
      product
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A product with this slug already exists in your store"
      });
    }

    res.status(500).json({
      message: "Could not create product"
    });
  }
});

// UPDATE a product belonging to the logged-in user's store.
router.put("/:id", async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "description",
      "price",
      "compareAtPrice",
      "images",
      "category",
      "stock",
      "isActive",
      "sku"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (updates.name !== undefined) {
      if (
        typeof updates.name !== "string" ||
        !updates.name.trim()
      ) {
        return res.status(400).json({
          message: "Product name is invalid"
        });
      }

      updates.name = updates.name.trim();
      updates.slug = createSlug(updates.name);
    }

    if (
      updates.category !== undefined &&
      (typeof updates.category !== "string" || !updates.category.trim())
    ) {
      return res.status(400).json({
        message: "Category is invalid"
      });
    }

    if (
      updates.price !== undefined &&
      (!Number.isFinite(updates.price) || updates.price < 0)
    ) {
      return res.status(400).json({
        message: "Price is invalid"
      });
    }

    if (
      updates.stock !== undefined &&
      (!Number.isInteger(updates.stock) || updates.stock < 0)
    ) {
      return res.status(400).json({
        message: "Stock quantity is invalid"
      });
    }

    if (
      updates.compareAtPrice !== undefined &&
      updates.compareAtPrice !== null &&
      (!Number.isFinite(updates.compareAtPrice) || updates.compareAtPrice < 0)
    ) {
      return res.status(400).json({
        message: "Comparison price is invalid"
      });
    }

    if (
      updates.images !== undefined &&
      (
        !Array.isArray(updates.images) ||
        !updates.images.every(image => typeof image === "string")
      )
    ) {
      return res.status(400).json({
        message: "Images must be an array of image URLs"
      });
    }

    if (
      updates.isActive !== undefined &&
      typeof updates.isActive !== "boolean"
    ) {
      return res.status(400).json({
        message: "Product status is invalid"
      });
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        store: req.user.store
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json({
      message: "Product updated successfully",
      product
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A product with this slug already exists in your store"
      });
    }

    res.status(500).json({
      message: "Could not update product"
    });
  }
});

// DELETE a product belonging to the logged-in user's store.
router.delete("/:id", async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      store: req.user.store
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json({
      message: "Product deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not delete product"
    });
  }
});

module.exports = router;
