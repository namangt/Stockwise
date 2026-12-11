const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");

const {
  getStocks,
  refreshStocks,
  buyStock,
  sellStock,
  getPortfolio,
} = require("../controllers/stockController");

router.get("/", getStocks);
router.post("/refresh", protect, refreshStocks);
router.post("/buy", protect, buyStock);
router.post("/sell", protect, sellStock);
router.get("/portfolio", protect, getPortfolio);

module.exports = router;
