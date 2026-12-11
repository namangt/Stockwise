const Stock = require("../models/Stock");
const User = require("../models/User");
const { refreshMarketData } = require("../services/marketDataService");

// Get all stocks and their latest stored EOD prices.
const getStocks = async (req, res) => {
  try {
    const stocks = await Stock.find().sort({ symbol: 1 });
    res.json(stocks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Manually refresh the latest available EOD data from TejHQ.
const refreshStocks = async (req, res) => {
  try {
    const result = await refreshMarketData();
    const stocks = await Stock.find().sort({ symbol: 1 });

    res.json({
      message: `EOD refresh complete: ${result.updated.length} updated, ${result.failed.length} failed.`,
      ...result,
      stocks,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Buy stock at the latest stored EOD closing price.
const buyStock = async (req, res) => {
  try {
    const { symbol, quantity } = req.body;

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: "Enter a valid quantity" });
    }

    const stock = await Stock.findOne({ symbol: symbol?.toUpperCase() });
    if (!stock) return res.status(404).json({ message: "Stock not found" });
    if (!stock.marketDate || stock.price <= 0) {
      return res.status(503).json({ message: "EOD price is not available yet. Refresh market data first." });
    }

    const user = await User.findById(req.user._id);
    const totalCost = stock.price * quantity;

    if (user.walletBalance < totalCost) {
      return res.status(400).json({ message: "Insufficient wallet balance" });
    }

    let holding = user.holdings.find((item) => item.stockSymbol === stock.symbol);
    if (holding) {
      const oldInvestment = holding.averagePrice * holding.quantity;
      const newQuantity = holding.quantity + quantity;
      holding.averagePrice = (oldInvestment + totalCost) / newQuantity;
      holding.quantity = newQuantity;
    } else {
      user.holdings.push({
        stockSymbol: stock.symbol,
        quantity,
        averagePrice: stock.price,
      });
    }

    user.walletBalance -= totalCost;
    await user.save();

    res.json({
      message: `Bought ${quantity} ${stock.symbol} share(s) at EOD price ₹${stock.price}`,
      stock: stock.symbol,
      quantity,
      executionPrice: stock.price,
      marketDate: stock.marketDate,
      totalCost,
      walletBalance: user.walletBalance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Sell stock at the latest stored EOD closing price.
const sellStock = async (req, res) => {
  try {
    const { symbol, quantity } = req.body;

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: "Enter a valid quantity" });
    }

    const stock = await Stock.findOne({ symbol: symbol?.toUpperCase() });
    if (!stock) return res.status(404).json({ message: "Stock not found" });
    if (!stock.marketDate || stock.price <= 0) {
      return res.status(503).json({ message: "EOD price is not available yet. Refresh market data first." });
    }

    const user = await User.findById(req.user._id);
    const holding = user.holdings.find((item) => item.stockSymbol === stock.symbol);

    if (!holding || holding.quantity < quantity) {
      return res.status(400).json({ message: "You don't have enough shares to sell" });
    }

    const totalAmount = stock.price * quantity;
    holding.quantity -= quantity;
    user.walletBalance += totalAmount;

    if (holding.quantity === 0) {
      user.holdings = user.holdings.filter((item) => item.stockSymbol !== stock.symbol);
    }

    await user.save();
    res.json({
      message: `Sold ${quantity} ${stock.symbol} share(s) at EOD price ₹${stock.price}`,
      stock: stock.symbol,
      quantity,
      executionPrice: stock.price,
      marketDate: stock.marketDate,
      totalAmount,
      walletBalance: user.walletBalance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get user portfolio and profit/loss using latest stored EOD prices.
const getPortfolio = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const stocks = await Stock.find();

    const holdings = user.holdings.map((item) => {
      const stock = stocks.find((s) => s.symbol === item.stockSymbol);
      const currentPrice = stock?.marketDate ? stock.price : item.averagePrice;
      const currentValue = currentPrice * item.quantity;
      const investedValue = item.averagePrice * item.quantity;

      return {
        symbol: item.stockSymbol,
        quantity: item.quantity,
        averagePrice: item.averagePrice,
        currentPrice,
        currentValue,
        profitLoss: currentValue - investedValue,
        marketDate: stock?.marketDate || null,
      };
    });

    const currentHoldingsValue = holdings.reduce((sum, item) => sum + item.currentValue, 0);
    const totalInvested = holdings.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);

    res.json({
      walletBalance: user.walletBalance,
      holdings,
      totalInvested,
      currentHoldingsValue,
      totalPortfolioValue: user.walletBalance + currentHoldingsValue,
      totalProfitLoss: currentHoldingsValue - totalInvested,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getStocks, refreshStocks, buyStock, sellStock, getPortfolio };
