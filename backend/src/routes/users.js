const express = require("express");
const router = express.Router();

const usersController = require("../controllers/users");
const { authenticate, requireAdmin } = require("../middleware/auth");

router.get("/me", authenticate, usersController.getMe);
router.get("/", authenticate, requireAdmin, usersController.getUsers);
router.post("/register", usersController.registerUser);
router.post("/login", usersController.loginUser);
router.post("/", authenticate, requireAdmin, usersController.createUser);
router.put("/:id", authenticate, requireAdmin, usersController.updateUser);
router.delete("/:id", authenticate, requireAdmin, usersController.deleteUser);

module.exports = router;
