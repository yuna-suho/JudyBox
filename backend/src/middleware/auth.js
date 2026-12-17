const jwt = require("jsonwebtoken");
const User = require("../models/User");
const keys = require("../config/keys");

async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    return res.status(401).json({ message: "Login required" });
  }

  try {
    const payload = jwt.verify(token, keys.secretOrKey);
    const user = await User.findById(payload.id);
    if (!user) {
      return res.status(401).json({ message: "Login required" });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: "Login required" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  return next();
}

module.exports = { authenticate, requireAdmin };
