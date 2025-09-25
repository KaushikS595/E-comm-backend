const express = require("express");
const router = express.Router();
const orderCtrl = require("../controllers/orderController");
const { protect, authorize } = require("../middleware/auth");

router.post("/", protect, orderCtrl.createOrder);
router.get("/myorders", protect, orderCtrl.getMyOrders);
router.get("/:id", protect, orderCtrl.getOrderById);

// Admin-only
router.get("/", protect, authorize("admin"), orderCtrl.getOrders);
router.put("/:id/pay", protect, orderCtrl.updateOrderToPaid);
router.put(
  "/:id/deliver",
  protect,
  authorize("admin"),
  orderCtrl.updateOrderToDelivered
);

module.exports = router;
