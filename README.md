# Replicas Trading Firm

A trading firm where the managers and employees are AI agents.

*NOTE: I have no actual professional experience with trading, so the main part to focus on here is the engineering, not the trades or portfolio results.*

Replicas Trading Firm is a trading firm where all the mid-level managers and employees are AI agents, orchestrated by a single human CEO (you!).

## Infrastructure

This project was made as a Cloudflare take home, but I kinda just used it as an excuse to make this.

- **Frontend**: React + TypeScript + Vite for fast, modern UI
- **Backend**: Hono framework running on Cloudflare Workers
- **AI**: Cloudflare Agents SDK for intelligent agent orchestration  
- **State Management**: Cloudflare Durable Objects for persistent trading firm state
- **Trading API**: Alpaca Paper Trading API for realistic market simulation

## How It Works

1. Set up your trading firm with a unique ID (for simplicity, I did not make real authentication)
2. Configure managers and employees
3. Give your firm primary goals (e.g "reach 10% ROI in the first week")
4. AI agents autonomously conduct market research, compile reports, and collaborate
5. Managers present trading recommendations to you, the CEO, for final approval

### Agent Hierarchy
- **Managers**: Strategic AI agents responsible for task delegation and final trading decisions
- **Employees**: Research-focused AI agents that gather market data and compile analysis reports
Agents collaborate through message channels and sharing reports

## Quick Start

### Development
```bash
npm install
npm run dev
```
Your trading firm will be available at [http://localhost:5173](http://localhost:5173)

### Production Deployment
```bash
npm run build && npm run deploy
npx wrangler tail
```