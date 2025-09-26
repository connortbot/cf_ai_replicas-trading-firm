# Replicas Trading Firm

A trading firm where the managers and employees are AI agents. Done in < 6 hours total coding time :p

*NOTE: I have no actual professional experience with trading, so the main part to
focus on here is the engineering, not the trades or portfolio results.*

## Features
- **AI Manager**: Delegates tasks to specialist employees and executes trades
- **AI Employees**: Equities analysts, macro strategists, and risk officers
- **Real Trading**: Integrates with Alpaca API for live paper trading
- **Trading Tools**: Portfolio analysis, market data, and trade execution

## Tech Stack
- Hono on CF Workers
- CF Agents SDK
- OpenRouter for AI inference
- Alpaca for paper trading (both trading and market data APIs)
- React/Vite frontend

## Local Dev
```bash
npm install
npm run dev
```

Create `.dev.vars` with your API keys:
```
OPENROUTER_API_KEY=your_openrouter_key
ALPACA_API_KEY=your_alpaca_key
ALPACA_API_SECRET=your_alpaca_secret
```