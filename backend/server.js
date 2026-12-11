const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const { ensureStockList, refreshMarketData } = require("./services/marketDataService");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("StockWise API is running!"));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/stocks", require("./routes/stockRoutes"));

const PORT = process.env.PORT || 5000;

const getISTDate = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const getISTHour = () => Number(new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  hourCycle: "h23",
}).format(new Date()));

let lastScheduledRefreshDate = null;

const scheduleDailyRefresh = () => {
  setInterval(async () => {
    const today = getISTDate();
    if (getISTHour() >= 7 && lastScheduledRefreshDate !== today) {
      lastScheduledRefreshDate = today;
      console.log("Starting scheduled TejHQ EOD refresh...");
      await refreshMarketData();
    }
  }, 15 * 60 * 1000);
};

const startServer = async () => {
  await connectDB();
  await ensureStockList();

  console.log("Fetching latest available Indian EOD prices from TejHQ...");
  const result = await refreshMarketData();
  console.log(`Initial EOD sync: ${result.updated.length} updated, ${result.failed.length} failed.`);

  if (getISTHour() >= 7) lastScheduledRefreshDate = getISTDate();
  scheduleDailyRefresh();

  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

startServer().catch((error) => {
  console.error("Unable to start StockWise:", error.message);
  process.exit(1);
});
