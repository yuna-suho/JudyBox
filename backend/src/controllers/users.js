const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const keys = require("../config/keys");

function publicUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email || "",
    role: user.role || "user",
  };
}

function readEmail(body = {}) {
  return typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
}

function readRole(body = {}) {
  return body.role === "admin" || body.role === "user" ? body.role : "";
}

function isEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function duplicateMessage(err) {
  if (err.keyPattern?.email || err.keyValue?.email) {
    return "Email already exists";
  }
  return "Username already exists";
}

function signToken(user) {
  return jwt.sign(
    { id: user._id, username: user.username, role: user.role || "user" },
    keys.secretOrKey,
    { expiresIn: "3600s" },
  );
}

function readCredentials(body = {}) {
  const username =
    typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  return { username, password };
}

async function otherAdmins(userId) {
  return User.countDocuments({ role: "admin", _id: { $ne: userId } });
}

async function createAccount(body, role) {
  const { username, password } = readCredentials(body);
  const email = readEmail(body);
  if (!username || !password) {
    return { status: 400, message: "Username and password are required" };
  }
  if (email && !isEmail(email)) {
    return { status: 400, message: "Email is invalid" };
  }

  const existingName = await User.findOne({ username });
  if (existingName) {
    return { status: 409, message: "Username already exists" };
  }
  if (email) {
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return { status: 409, message: "Email already exists" };
    }
  }

  const user = await User.create(
    email ? { username, email, password, role } : { username, password, role },
  );
  return { user };
}

function sendAccountError(res, err) {
  if (err.code === 11000) {
    return res.status(409).json({ message: duplicateMessage(err) });
  }
  console.error(err);
  return res.status(500).json({ message: "Could not create account" });
}

exports.loginUser = async (req, res) => {
  try {
    const { username, password } = readCredentials(req.body);
    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Username and password are required" });
    }

    const user = await User.findOne({ username }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    let matches = false;
    try {
      matches = await bcrypt.compare(password, user.password);
    } catch {
      matches = false;
    }
    if (!matches) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    return res.status(200).json({
      message: "Login successful",
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Could not log in" });
  }
};

exports.registerUser = async (req, res) => {
  try {
    const count = await User.countDocuments();
    const result = await createAccount(req.body, count === 0 ? "admin" : "user");
    if (!result.user) {
      return res.status(result.status).json({ message: result.message });
    }
    return res.status(201).json({
      message: "Account created",
      token: signToken(result.user),
      user: publicUser(result.user),
    });
  } catch (err) {
    return sendAccountError(res, err);
  }
};

exports.getMe = (req, res) => {
  res.json(publicUser(req.user));
};

exports.getUsers = async (req, res) => {
  const users = await User.find();
  res.json(users);
};

exports.createUser = async (req, res) => {
  try {
    const role = readRole(req.body);
    if (req.body.role !== undefined && req.body.role !== "" && !role) {
      return res.status(400).json({ message: "Role is invalid" });
    }
    const result = await createAccount(req.body, role || "user");
    if (!result.user) {
      return res.status(result.status).json({ message: result.message });
    }
    return res.status(201).json(publicUser(result.user));
  } catch (err) {
    return sendAccountError(res, err);
  }
};

exports.updateUser = async (req, res) => {
  try {
    const username =
      typeof req.body.username === "string" ? req.body.username.trim() : "";
    const email = readEmail(req.body);
    const role = readRole(req.body);
    if (!username) {
      return res.status(400).json({ message: "Username is required" });
    }
    if (email && !isEmail(email)) {
      return res.status(400).json({ message: "Email is invalid" });
    }
    if (req.body.role !== undefined && req.body.role !== "" && !role) {
      return res.status(400).json({ message: "Role is invalid" });
    }

    const existing = await User.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }
    if (
      existing.role === "admin" &&
      role === "user" &&
      (await otherAdmins(existing._id)) === 0
    ) {
      return res.status(400).json({ message: "At least one admin is required" });
    }

    const fields = role ? { username, role } : { username };
    const update = email
      ? { $set: { ...fields, email } }
      : { $set: fields, $unset: { email: 1 } };
    const user = await User.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    return res.json(user);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: duplicateMessage(err) });
    }
    if (err.name === "CastError") {
      return res.status(404).json({ message: "User not found" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not update user" });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role === "admin" && (await otherAdmins(user._id)) === 0) {
      return res.status(400).json({ message: "At least one admin is required" });
    }

    await user.deleteOne();
    return res.json({ message: "User deleted" });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(404).json({ message: "User not found" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not delete user" });
  }
};
