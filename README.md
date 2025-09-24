# Replicas Trading Firm

A trading firm where the managers and employees are AI agents.

*NOTE: I have no actual professional experience with trading, so the main part to 
focus on here is the engineering, not the trades or portfolio results.*

## Tech Stack
- **Runtime**: Cloudflare Workers + Durable Objects (`agents` SDK)
- **AI**: OpenRouter (`openai/gpt-4o:online`) for manager & employee prompts
- **Trading**: Alpaca Paper Trading API
- **Frontend**: React + Vite

## Workflow
1. **Initialize** the firm: `POST /api/firm`
2. **Submit an objective**: `POST /api/firm/:id/objective`
3. **Manager** breaks work into tasks via `create_tasks`
4. **Employees** execute tasks and save outputs with `perform_task`
5. **Manager** reads results, logs a summary, and executes up to three trades
6. **Inspect state/portfolio** via `GET /api/firm/:id/state` and `/portfolio`

## Local Dev
```bash
npm install
npm run dev
```