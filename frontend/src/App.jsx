
import { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import "./App.css";

const API = "http://localhost:5000/api";

const money = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [email, setEmail] = useState("test@stockwise.com");
  const [password, setPassword] = useState("test123456");
  const [name, setName] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [quantity, setQuantity] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [performanceHistory, setPerformanceHistory] = useState([]);

  const authConfig = {
    headers: { Authorization: `Bearer ${token}` },
  };

  // Rank stocks using their latest EOD percentage change.
  const rankedStocks = [...stocks].filter((stock) => stock.marketDate && Number.isFinite(Number(stock.change)));
  const topGainers = [...rankedStocks].sort((a, b) => b.change - a.change).slice(0, 3);
  const topLosers = [...rankedStocks].sort((a, b) => a.change - b.change).slice(0, 3);
  const advancingStocks = rankedStocks.filter((stock) => stock.change > 0).length;
  const decliningStocks = rankedStocks.filter((stock) => stock.change < 0).length;

  const loadData = async () => {
    try {
      const [stockResponse, portfolioResponse, userResponse] =
        await Promise.all([
          axios.get(`${API}/stocks`),
          axios.get(`${API}/stocks/portfolio`, authConfig),
          axios.get(`${API}/auth/me`, authConfig),
        ]);

      setStocks(stockResponse.data);
      setPortfolio(portfolioResponse.data);
      setUser(userResponse.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard");
    }
  };

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  useEffect(() => {
    if (!portfolio || portfolio.totalPortfolioValue == null) return;

    const value = Number(portfolio.totalPortfolioValue);

    setPerformanceHistory((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].value === value) {
        return prev;
      }

      return [
        ...prev,
        {
          time: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          value,
        },
      ];
    });
  }, [portfolio]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      const endpoint = isRegister ? "register" : "login";
      const body = isRegister ? { name, email, password } : { email, password };

      const response = await axios.post(`${API}/auth/${endpoint}`, body);

      localStorage.setItem("token", response.data.token);
      setToken(response.data.token);
      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    }
  };

  const trade = async (symbol, action) => {
    setError("");
    setMessage("");

    const qty = Number(quantity[symbol] || 1);

    if (!Number.isInteger(qty) || qty <= 0) {
      setError("Enter a valid quantity");
      return;
    }

    try {
      const response = await axios.post(
        `${API}/stocks/${action}`,
        { symbol, quantity: qty },
        authConfig
      );

      setMessage(response.data.message);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Trade failed");
    }
  };

  const handleRefreshMarket = async () => {
    setError("");
    setMessage("");
    setRefreshing(true);

    try {
      const response = await axios.post(`${API}/stocks/refresh`, {}, authConfig);
      await loadData();
      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to refresh EOD market data");
    } finally {
      setRefreshing(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    setPortfolio(null);
    setPerformanceHistory([]);
    setMessage("");
    setError("");
  };

  if (!token) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="brand login-brand">
            <span className="brand-icon">S</span>
            <span>StockWise</span>
          </div>

          <div className="login-tag">PAPER TRADING PLATFORM</div>

          <h1>{isRegister ? "Create your account" : "Welcome back."}</h1>

          <p className="login-description">
            {isRegister
              ? "Create an account and start your virtual trading journey."
              : "Sign in to explore the market and manage your portfolio."}
          </p>

          <form onSubmit={handleAuth}>
            {isRegister && (
              <label className="input-label">
                Full name
                <input
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
            )}

            <label className="input-label">
              Email address
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="input-label">
              Password
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            <button className="primary-btn auth-submit" type="submit">
              {isRegister ? "Create account" : "Sign in to StockWise"}
              <span>→</span>
            </button>
          </form>

          {error && <div className="error-message">{error}</div>}

          <p className="switch-text">
            {isRegister ? "Already have an account?" : "New to StockWise?"}
            <button
              className="text-btn"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
            >
              {isRegister ? "Sign in" : "Create account"}
            </button>
          </p>

          <div className="login-footer">
            <span>●</span> Practice trading. Learn without financial risk.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">S</span>
          <span>StockWise</span>
        </div>

        <div className="side-label">WORKSPACE</div>

        <a className="side-link active" href="#dashboard">
          <span className="nav-icon">▦</span> Overview
        </a>

        <a className="side-link" href="#market">
          <span className="nav-icon">↗</span> Stock Market
        </a>

        <a className="side-link" href="#portfolio">
          <span className="nav-icon">◫</span> My Portfolio
        </a>

        <div className="sidebar-note">
          <div className="sidebar-note-icon">✦</div>
          <strong>Learn by trading</strong>
          <p>Build your investment skills with virtual money.</p>
        </div>

        <div className="sidebar-bottom">
          <div className="user-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="user-details">
            <strong>{user?.name || "User"}</strong>
            <span>Paper Trader</span>
          </div>

          <button className="logout-btn" onClick={logout} title="Logout">
            ↪
          </button>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div>
            <p className="eyebrow">YOUR FINANCIAL OVERVIEW</p>
            <h1>Trading Dashboard</h1>
            <p className="topbar-subtitle">
              Monitor your virtual investments and market activity.
            </p>
          </div>

          <div className="topbar-right">
            <span className="market-status">
              <span className="status-dot"></span>
              EOD Market Data
            </span>

            <button className="secondary-btn" onClick={loadData}>
              ↻ Refresh
            </button>

            <button
              className="primary-btn simulate-btn"
              onClick={handleRefreshMarket}
              disabled={refreshing}
            >
              {refreshing ? "Fetching prices..." : "↻ Refresh EOD Prices"}
            </button>
          </div>
        </header>

        {message && <div className="success-message">✓ {message}</div>}
        {error && <div className="error-message">! {error}</div>}

        <section className="section-block">
          <div className="section-heading">
            <div>
              <h2>Portfolio Overview</h2>
              <p>Your account at a glance</p>
            </div>
            <span className="live-label">
              <span className="status-dot"></span> NSE · END OF DAY
            </span>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span>Available Balance</span>
                <span className="stat-icon">₹</span>
              </div>
              <h2>₹{money(portfolio?.walletBalance)}</h2>
              <small>Virtual cash available</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Holdings Value</span>
                <span className="stat-icon">◈</span>
              </div>
              <h2>₹{money(portfolio?.currentHoldingsValue)}</h2>
              <small>Current value of owned stocks</small>
            </div>

            <div className="stat-card highlight-card">
              <div className="stat-top">
                <span>Total Portfolio</span>
                <span className="stat-icon">▥</span>
              </div>
              <h2>₹{money(portfolio?.totalPortfolioValue)}</h2>
              <small>Cash + holdings value</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Total Profit / Loss</span>
                <span className="stat-icon">↗</span>
              </div>
              <h2
                className={
                  (portfolio?.totalProfitLoss || 0) >= 0
                    ? "positive"
                    : "negative"
                }
              >
                {(portfolio?.totalProfitLoss || 0) >= 0 ? "+" : ""}
                ₹{money(portfolio?.totalProfitLoss)}
              </h2>
              <small>Based on current holdings</small>
            </div>
          </div>
        </section>

        <section className="market-movers-grid" aria-label="Market movers">
          <div className="panel movers-panel">
            <div className="panel-heading movers-heading">
              <div>
                <p className="eyebrow">TODAY'S MARKET</p>
                <h2>Top Gainers</h2>
              </div>
              <span className="mover-icon gain-icon">↗</span>
            </div>
            {topGainers.length ? (
              <div className="mover-list">
                {topGainers.map((stock) => (
                  <div className="mover-row" key={`gainer-${stock.symbol}`}>
                    <div className="mover-company">
                      <strong>{stock.symbol}</strong>
                      <small>{stock.name}</small>
                    </div>
                    <div className="mover-value">
                      <strong>₹{money(stock.price)}</strong>
                      <span className="positive">+{Number(stock.change).toFixed(2)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="muted movers-empty">EOD data will appear after market sync.</p>}
          </div>

          <div className="panel movers-panel">
            <div className="panel-heading movers-heading">
              <div>
                <p className="eyebrow">TODAY'S MARKET</p>
                <h2>Top Losers</h2>
              </div>
              <span className="mover-icon loss-icon">↘</span>
            </div>
            {topLosers.length ? (
              <div className="mover-list">
                {topLosers.map((stock) => (
                  <div className="mover-row" key={`loser-${stock.symbol}`}>
                    <div className="mover-company">
                      <strong>{stock.symbol}</strong>
                      <small>{stock.name}</small>
                    </div>
                    <div className="mover-value">
                      <strong>₹{money(stock.price)}</strong>
                      <span className="negative">{Number(stock.change).toFixed(2)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="muted movers-empty">EOD data will appear after market sync.</p>}
          </div>

          <div className="panel breadth-panel">
            <p className="eyebrow">NSE WATCHLIST</p>
            <h2>Market Breadth</h2>
            <div className="breadth-total">{rankedStocks.length}<span> / {stocks.length} stocks</span></div>
            <div className="breadth-bar">
              <span className="breadth-up" style={{ width: `${rankedStocks.length ? advancingStocks / rankedStocks.length * 100 : 0}%` }} />
              <span className="breadth-down" style={{ width: `${rankedStocks.length ? decliningStocks / rankedStocks.length * 100 : 0}%` }} />
            </div>
            <div className="breadth-legend">
              <span><i className="legend-dot up-dot" /> {advancingStocks} Advancing</span>
              <span><i className="legend-dot down-dot" /> {decliningStocks} Declining</span>
            </div>
            <small className="muted breadth-note">Based on latest available EOD change</small>
          </div>
        </section>

        <section className="panel" id="market">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">EXPLORE & TRADE</p>
              <h2>Stock Market</h2>
              <p className="muted">NSE end-of-day prices. Orders execute at the latest available closing price.</p>
            </div>
            <span className="count">{stocks.length} Stocks</span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Symbol</th>
                  <th>Market Price</th>
                  <th>Change</th>
                  <th>Quantity</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {stocks.map((stock) => (
                  <tr key={stock._id}>
                    <td>
                      <div className="company-name">{stock.name}</div>
                      <small className="muted">{stock.marketDate ? `EOD: ${stock.marketDate}` : "Waiting for first EOD sync"}</small>
                    </td>
                    <td><span className="symbol">{stock.symbol}</span></td>
                    <td className="price-cell">
                      ₹{money(stock.price)}
                      <small className="muted market-range">O ₹{money(stock.open)} · H ₹{money(stock.high)} · L ₹{money(stock.low)}</small>
                    </td>
                    <td>
                      <span className={`change-pill ${stock.change >= 0 ? "up" : "down"}`}>
                        {stock.change > 0 ? "+" : ""}{stock.change}%
                      </span>
                    </td>
                    <td>
                      <input
                        className="qty-input"
                        type="number"
                        min="1"
                        value={quantity[stock.symbol] || 1}
                        onChange={(e) =>
                          setQuantity({
                            ...quantity,
                            [stock.symbol]: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="actions">
                      <button
                        className="buy-btn"
                        onClick={() => trade(stock.symbol, "buy")}
                      >
                        Buy
                      </button>
                      <button
                        className="sell-btn"
                        onClick={() => trade(stock.symbol, "sell")}
                      >
                        Sell
                      </button>
                    </td>
                  </tr>
                ))}

                {stocks.length === 0 && (
                  <tr>
                    <td colSpan="6" className="empty-state">
                      No stocks available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel performance-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ANALYTICS</p>
              <h2>Portfolio Performance</h2>
              <p className="muted">Track changes in your total portfolio value.</p>
            </div>
            <span className="count">{performanceHistory.length} Updates</span>
          </div>

          <div className="performance-summary">
            <span className="muted">Current Portfolio Value</span>
            <h2>₹{money(portfolio?.totalPortfolioValue)}</h2>
          </div>

          <div className="performance-chart">
            {performanceHistory.length >= 2 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={performanceHistory}
                  margin={{ top: 10, right: 15, left: 10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="performanceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00D09C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#00D09C" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#263449" />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 11, fill: "#8190a7" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tickFormatter={(value) => `₹${value.toLocaleString("en-IN")}`}
                    tick={{ fontSize: 11, fill: "#8190a7" }}
                    axisLine={false}
                    tickLine={false}
                    width={85}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `₹${money(value)}`,
                      "Portfolio Value",
                    ]}
                    contentStyle={{
                      background: "#172337",
                      border: "1px solid #2b3b52",
                      borderRadius: "10px",
                      color: "#f1f5f9",
                    }}
                    labelStyle={{ color: "#9aabc1" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#00D09C"
                    strokeWidth={2.5}
                    fill="url(#performanceGradient)"
                    dot={false}
                    activeDot={{ r: 5, fill: "#00D09C", stroke: "#0b1422", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">
                <span className="empty-icon">⌁</span>
                <strong>Your performance graph will appear here</strong>
                <p>Make a virtual trade or refresh market data to generate updates.</p>
              </div>
            )}
          </div>
          <p className="chart-disclaimer">
            Note: Performance history is currently tracked during this session.
          </p>
        </section>

        <section className="panel" id="portfolio">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">YOUR INVESTMENTS</p>
              <h2>My Portfolio</h2>
              <p className="muted">A breakdown of your currently owned shares.</p>
            </div>
          </div>

          {portfolio?.holdings?.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th>Quantity</th>
                    <th>Average Price</th>
                    <th>Current Price</th>
                    <th>Value</th>
                    <th>Profit / Loss</th>
                  </tr>
                </thead>
                <tbody>
                  {portfolio.holdings.map((item) => (
                    <tr key={item.symbol}>
                      <td className="company-name">{item.symbol}</td>
                      <td>{item.quantity}</td>
                      <td>₹{money(item.averagePrice)}</td>
                      <td>₹{money(item.currentPrice)}</td>
                      <td className="price-cell">₹{money(item.currentValue)}</td>
                      <td className={item.profitLoss >= 0 ? "positive" : "negative"}>
                        {item.profitLoss >= 0 ? "+" : ""}₹{money(item.profitLoss)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state portfolio-empty">
              <span className="empty-icon">◫</span>
              <strong>Your portfolio is waiting for its first stock.</strong>
              <p>Visit the Stock Market section to make your first virtual trade.</p>
            </div>
          )}
        </section>

        <footer className="app-footer">
          <span>StockWise</span>
          <span>Paper-trading simulator · NSE end-of-day closing prices · Not real-time data.</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
