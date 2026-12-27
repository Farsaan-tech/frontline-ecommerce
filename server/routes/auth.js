
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Store = require("../models/Store");

const router = express.Router();

function generateToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      storeId: user.store
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d"
    }
  );
}

// REGISTER STORE OWNER
router.post("/register", async (req, res) => {
  const {
    name,
    email,
    password,
    storeName,
    country
  } = req.body;

  if (
    !name ||
    !email ||
    !password ||
    !storeName ||
    !country
  ) {
    return res.status(400).json({
      message: "All fields are required"
    });
  }

  if (typeof password !== "string" || password.length < 12) {
    return res.status(400).json({
      message: "Password must contain at least 12 characters"
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({
      message: "Enter a valid email address"
    });
  }

  const slug = storeName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!slug) {
    return res.status(400).json({
      message: "Enter a valid store name"
    });
  }

  const session = await User.startSession();

  try {
    let createdUser;

    await session.withTransaction(async () => {
      const existingUser = await User.findOne({
        email: normalizedEmail
      }).session(session);

      if (existingUser) {
        const error = new Error("Email already registered");
        error.statusCode = 409;
        throw error;
      }

      const existingStore = await Store.findOne({
        slug
      }).session(session);

      if (existingStore) {
        const error = new Error("Store name already taken");
        error.statusCode = 409;
        throw error;
      }

      const store = new Store({
        name: storeName.trim(),
        slug,
        ownerEmail: normalizedEmail,
        country
      });

      await store.save({ session });

      const hashedPassword = await bcrypt.hash(password, 12);

      const users = await User.create(
        [{
          name: name.trim(),
          email: normalizedEmail,
          password: hashedPassword,
          store: store._id,
          role: "owner"
        }],
        { session }
      );

      createdUser = users[0];
    });

    const token = generateToken(createdUser);

    res.status(201).json({
      message: "Store registered successfully",
      token,
      user: {
        id: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        store: createdUser.store
      }
    });

  } catch (error) {
    res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Registration failed"
    });

  } finally {
    await session.endSession();
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = generateToken(user);

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        store: user.store
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Login failed"
    });
  }
});

module.exports = router;
