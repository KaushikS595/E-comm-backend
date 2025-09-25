// routes/products.js
const express = require("express");
const router = express.Router();
const productCtrl = require("../controllers/productController");
const { protect, authorize } = require("../middleware/auth");

// Public
router.get("/", productCtrl.getProducts); // supports many query params
router.get("/search", productCtrl.searchProducts); // alias: /api/products/search?q=...
router.get("/categories", productCtrl.getCategories);
router.get("/category/:category", productCtrl.getProductsByCategory);
router.get("/:id", productCtrl.getProduct);

// Admin-only (protected)
router.post("/", protect, authorize("admin"), productCtrl.createProduct);
router.put("/:id", protect, authorize("admin"), productCtrl.updateProduct);
router.delete("/:id", protect, authorize("admin"), productCtrl.deleteProduct);

module.exports = router;
