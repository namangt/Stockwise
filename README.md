# StockWise – Stock Market Paper Trading Platform

StockWise is a full-stack stock market paper trading platform that allows users to experience stock trading using virtual money without risking real capital.

The platform provides an interactive trading experience with simulated stock prices, virtual portfolio management, and buy/sell functionality.

## Features

- User Registration and Login
- Secure Authentication using JWT and bcrypt
- Interactive Trading Dashboard
- Simulated Stock Market Prices
- Virtual Wallet Management
- Buy and Sell Stock Simulation
- Portfolio and Holdings Management
- Transaction Tracking
- MongoDB Database Integration

## Tech Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB
- Mongoose

**Authentication**
- JSON Web Tokens (JWT)
- bcrypt

## Project Structure

```text
StockWise/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── server.js
│
├── frontend/
│   ├── public/
│   └── src/
│
├── README.md
└── .gitignore
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/namangt/Stockwise.git
cd Stockwise
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory and configure the required environment variables.

### 3. Start Backend Server

```bash
npm run dev
```

### 4. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

### 5. Run the Application

Open the local URL provided by Vite in your browser.

## Purpose

StockWise was developed as a full-stack web development project to understand stock market simulation, user authentication, database management, and frontend-backend integration.

## Disclaimer

StockWise is an educational paper trading platform. It uses virtual money and simulated stock prices. It does not execute real
