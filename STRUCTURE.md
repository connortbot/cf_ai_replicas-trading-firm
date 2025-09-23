# Replicas Trading Firm - System Architecture

## Overview
A simplified AI-powered trading firm simulation with 1 manager and 3 specialized employees. All agents can execute trades through the Alpaca Paper Trading API, but the manager makes final strategic decisions and provides summaries to the CEO.

## Agent Structure

### Team Composition
- **1 Manager**: Strategic oversight, final trade decisions, CEO reporting
- **3 Employees**: Specialized research and analysis agents

## Technical Architecture

### State Management - Cloudflare Durable Objects
Each trading firm gets a single Durable Object instance containing:
- Firm configuration (ID, objectives, capital allocation)
- Agent definitions and current state
- Message history between agents
- Portfolio state and trading history
- Performance metrics

### Agent Communication System
**Message Channels** (like Slack channels):
- `#general`: All-team announcements and strategy discussions
- `#research`: Employee research sharing and collaboration
- `#trading`: Trade proposals and execution notifications
- `#reports`: Manager summaries and CEO communications

**Message Flow**:
1. Employees collaborate in `#research` channel
2. Employees post trade recommendations to `#trading`
3. Manager evaluates and executes trades
4. Manager posts summaries to `#reports` for CEO

Agents can query market data, stock prices, read the news, and view current portfolio positions. Managers will ultimately make trading decisions.

### Web Interface Features
- **Live Chat View**: Real-time agent conversations by channel
- **Portfolio Dashboard**: Current positions, P&L, recent trades
- **Agent Status**: What each agent is currently working on
- **Trade History**: All executed trades with reasoning
- **Performance Metrics**: ROI, success rate, risk metrics

## Trading Integration - Alpaca Paper Trading API

### API Integration
Using [Alpaca Trade API for JavaScript](https://github.com/alpacahq/alpaca-trade-api-js/).

### Trading Workflow
1. **Research Phase**: Employees analyze markets using Alpaca data
2. **Collaboration**: Employees share findings in `#research`
3. **Recommendations**: Employees propose trades in `#trading`
4. **Decision**: Manager evaluates and executes trades
5. **Reporting**: Manager summarizes actions for CEO