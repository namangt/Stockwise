const Stock = require("../models/Stock");

const STOCKS = [
  { symbol: "RELIANCE", name: "Reliance Industries" },
  { symbol: "TCS", name: "Tata Consultancy Services" },
  { symbol: "INFY", name: "Infosys" },
  { symbol: "HDFCBANK", name: "HDFC Bank" },
  { symbol: "ICICIBANK", name: "ICICI Bank" },
  { symbol: "ITC", name: "ITC Limited" },
  { symbol: "SBIN", name: "State Bank of India" },
  { symbol: "WIPRO", name: "Wipro Limited" },
  { symbol: "BHARTIARTL", name: "Bharti Airtel" },
  { symbol: "TMPV", name: "Tata Motors Passenger Vehicles" },
];

const API_BASE = "https://api.tejhq.dev/v1/ohlcv/nse";

async function fetchLatestEOD(symbol) {
  const to = new Date().toISOString().slice(0, 10);
  const fromDate = new Date();
  fromDate.setUTCDate(fromDate.getUTCDate() - 14);
  const from = fromDate.toISOString().slice(0, 10);
  const url = `${API_BASE}/${encodeURIComponent(symbol)}?from=${from}&to=${to}`;

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`TejHQ returned HTTP ${response.status} for ${symbol}`);
  }

  const payload = await response.json();
  const rows = Array.isArray(payload) ? payload : payload.data;

  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error(`No EOD records returned for ${symbol}`);
  }

  const sortedRows = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sortedRows[sortedRows.length - 1];
  const previous = sortedRows.length > 1 ? sortedRows[sortedRows.length - 2] : null;
  const close = Number(latest.close);
  const previousClose = Number(
    latest.prev_close ?? latest.prevClose ?? previous?.close ?? 0
  );

  if (!Number.isFinite(close) || close <= 0) {
    throw new Error(`Invalid closing price returned for ${symbol}`);
  }

  const change = previousClose > 0
    ? Number((((close - previousClose) / previousClose) * 100).toFixed(2))
    : 0;

  return {
    price: close,
    previousClose,
    change,
    open: Number(latest.open || 0),
    high: Number(latest.high || 0),
    low: Number(latest.low || 0),
    volume: Number(latest.volume || 0),
    marketDate: latest.date,
    lastUpdated: new Date(),
    dataSource: "TejHQ EOD",
  };
}

async function ensureStockList() {
  // TATAMOTORS was renamed to TMPV on NSE in October 2025.
  // Remove the stale zero-price listing created by the previous app configuration.
  await Stock.deleteOne({ symbol: "TATAMOTORS" });

  for (const stock of STOCKS) {
    await Stock.updateOne(
      { symbol: stock.symbol },
      {
        $setOnInsert: {
          ...stock,
          price: 0,
          previousClose: 0,
          change: 0,
          marketDate: null,
          dataSource: "TejHQ EOD",
        },
      },
      { upsert: true }
    );
  }
}

async function refreshMarketData() {
  const settled = await Promise.allSettled(
    STOCKS.map(async (item) => {
      const marketData = await fetchLatestEOD(item.symbol);
      await Stock.findOneAndUpdate(
        { symbol: item.symbol },
        { $set: marketData },
        { returnDocument: "after" }
      );
      return { symbol: item.symbol, date: marketData.marketDate };
    })
  );

  const results = { updated: [], failed: [] };
  settled.forEach((result, index) => {
    if (result.status === "fulfilled") {
      results.updated.push(result.value);
    } else {
      const symbol = STOCKS[index].symbol;
      console.error(`EOD update failed for ${symbol}:`, result.reason.message);
      results.failed.push({ symbol, reason: result.reason.message });
    }
  });

  return results;
}

module.exports = { STOCKS, ensureStockList, refreshMarketData };
