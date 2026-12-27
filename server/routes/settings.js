
const express = require("express");
const mongoose = require("mongoose");

const Store = require("../models/Store");
const { protect } = require("../middleware/auth");

const router = express.Router();

// All settings routes require store owner authentication.
router.use(protect);

// GET STORE SETTINGS
router.get("/", async (req, res) => {
  try {
    const store = await Store.findById(req.user.store);

    if (!store) {
      return res.status(404).json({
        message: "Store not found"
      });
    }

    return res.json({ store });
  } catch (error) {
    console.error("Get settings error:", error.message);

    return res.status(500).json({
      message: "Could not retrieve store settings"
    });
  }
});

// UPDATE STORE SETTINGS
router.put("/", async (req, res) => {
  try {
    const store = await Store.findById(req.user.store);

    if (!store) {
      return res.status(404).json({
        message: "Store not found"
      });
    }

    const {
      name,
      description,
      logo,
      currency,
      country,
      contact,
      branding,
      shippingSettings,
      taxSettings,
      policies
    } = req.body;

    // Basic store information
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "Store name is required"
        });
      }

      store.name = name.trim();
    }

    if (description !== undefined) {
      store.description = String(description).trim();
    }

    if (logo !== undefined) {
      store.logo = String(logo).trim();
    }

    if (currency !== undefined) {
      if (!/^[A-Za-z]{3}$/.test(currency)) {
        return res.status(400).json({
          message: "Currency must be a valid three-letter code"
        });
      }

      store.currency = currency.toUpperCase();
    }

    if (country !== undefined) {
      if (typeof country !== "string" || !country.trim()) {
        return res.status(400).json({
          message: "Country is required"
        });
      }

      store.country = country.trim();
    }

    // Contact information
    if (contact !== undefined) {
      if (!contact || typeof contact !== "object" || Array.isArray(contact)) {
        return res.status(400).json({
          message: "Invalid contact settings"
        });
      }

      for (const field of ["email", "phone", "address"]) {
        if (contact[field] !== undefined) {
          store.contact[field] = String(contact[field]).trim();
        }
      }
    }

    // Branding
    if (branding !== undefined) {
      if (!branding || typeof branding !== "object" || Array.isArray(branding)) {
        return res.status(400).json({
          message: "Invalid branding settings"
        });
      }

      for (const field of ["primaryColor", "secondaryColor"]) {
        if (branding[field] !== undefined) {
          if (!/^#[0-9A-Fa-f]{6}$/.test(branding[field])) {
            return res.status(400).json({
              message: `Invalid ${field}`
            });
          }

          store.branding[field] = branding[field];
        }
      }
    }

    // Shipping settings
    if (shippingSettings !== undefined) {
      if (
        !shippingSettings ||
        typeof shippingSettings !== "object" ||
        Array.isArray(shippingSettings)
      ) {
        return res.status(400).json({
          message: "Invalid shipping settings"
        });
      }

      if (shippingSettings.enabled !== undefined) {
        if (typeof shippingSettings.enabled !== "boolean") {
          return res.status(400).json({
            message: "Invalid shipping enabled setting"
          });
        }

        store.shippingSettings.enabled = shippingSettings.enabled;
      }

      if (shippingSettings.freeShippingThreshold !== undefined) {
        const threshold = shippingSettings.freeShippingThreshold;

        if (
          threshold !== null &&
          (!Number.isFinite(Number(threshold)) || Number(threshold) < 0)
        ) {
          return res.status(400).json({
            message: "Invalid free shipping threshold"
          });
        }

        store.shippingSettings.freeShippingThreshold =
          threshold === null ? null : Number(threshold);
      }

      if (shippingSettings.methods !== undefined) {
        if (!Array.isArray(shippingSettings.methods)) {
          return res.status(400).json({
            message: "Shipping methods must be an array"
          });
        }

        const codes = new Set();

        for (const method of shippingSettings.methods) {
          if (
            !method ||
            typeof method.name !== "string" ||
            !method.name.trim() ||
            typeof method.code !== "string" ||
            !/^[a-z0-9-]+$/.test(method.code) ||
            !Number.isFinite(Number(method.fee)) ||
            Number(method.fee) < 0 ||
            !Number.isInteger(Number(method.estimatedDays)) ||
            Number(method.estimatedDays) < 0 ||
            typeof method.isActive !== "boolean" ||
            codes.has(method.code)
          ) {
            return res.status(400).json({
              message: "Invalid or duplicate shipping method"
            });
          }

          codes.add(method.code);
        }

        store.shippingSettings.methods = shippingSettings.methods;
      }
    }

    // Tax settings
    if (taxSettings !== undefined) {
      if (!taxSettings || typeof taxSettings !== "object" || Array.isArray(taxSettings)) {
        return res.status(400).json({
          message: "Invalid tax settings"
        });
      }

      if (taxSettings.enabled !== undefined) {
        if (typeof taxSettings.enabled !== "boolean") {
          return res.status(400).json({
            message: "Invalid tax enabled setting"
          });
        }

        store.taxSettings.enabled = taxSettings.enabled;
      }

      if (taxSettings.taxName !== undefined) {
        store.taxSettings.taxName = String(taxSettings.taxName).trim();
      }

      if (taxSettings.rate !== undefined) {
        const rate = Number(taxSettings.rate);

        if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
          return res.status(400).json({
            message: "Tax rate must be between 0 and 100"
          });
        }

        store.taxSettings.rate = rate;
      }

      if (taxSettings.taxInclusive !== undefined) {
        if (typeof taxSettings.taxInclusive !== "boolean") {
          return res.status(400).json({
            message: "Invalid tax inclusive setting"
          });
        }

        store.taxSettings.taxInclusive = taxSettings.taxInclusive;
      }
    }

    // Store policies
    if (policies !== undefined) {
      if (!policies || typeof policies !== "object" || Array.isArray(policies)) {
        return res.status(400).json({
          message: "Invalid store policies"
        });
      }

      for (const field of [
        "returnPolicy",
        "shippingPolicy",
        "privacyPolicy",
        "termsAndConditions"
      ]) {
        if (policies[field] !== undefined) {
          store.policies[field] = String(policies[field]);
        }
      }
    }

    await store.save();

    return res.json({
      message: "Store settings updated successfully",
      store
    });
  } catch (error) {
    console.error("Update settings error:", error.message);

    return res.status(500).json({
      message: "Could not update store settings"
    });
  }
});

module.exports = router;
