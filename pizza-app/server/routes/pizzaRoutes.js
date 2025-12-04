// server/routes/pizzaRoutes.js
const express = require("express");
const router = express.Router();
const pizzaCtrl = require("../controllers/pizzaController");
const { requireAuth, requireAdmin } = require("../middleware/auth");

// Public
router.get("/", pizzaCtrl.getAll);
router.get("/:id", pizzaCtrl.getOne);

// Admin-only for modify
router.post("/", requireAuth, requireAdmin, pizzaCtrl.create);
router.put("/:id", requireAuth, requireAdmin, pizzaCtrl.update);
router.delete("/:id", requireAuth, requireAdmin, pizzaCtrl.remove);

module.exports = router;
