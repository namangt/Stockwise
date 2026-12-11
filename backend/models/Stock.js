const mongoose = require("mongoose");

const stockSchema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, default: 0 },
    previousClose: { type: Number, default: 0 },
    change: { type: Number, default: 0 },
    open: { type: Number, default: 0 },
    high: { type: Number, default: 0 },
    low: { type: Number, default: 0 },
    volume: { type: Number, default: 0 },
    marketDate: { type: String, default: null },
    lastUpdated: { type: Date, default: null },
    dataSource: { type: String, default: "TejHQ EOD" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Stock", stockSchema);
