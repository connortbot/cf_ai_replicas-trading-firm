import { Hono } from 'hono';
import { getAgentByName } from 'agents';
import { Env, TradingFirmAgent } from './lib/agents/TradingFirm';

const app = new Hono<{ Bindings: Env }>();

app.get("/api/", (c) => c.json({ name: "Replicas", status: "running" }));

app.get('/trading-firm/:id', async (c) => {
  const id = c.req.param('id');
  if (!id) return Response.json({ msg: 'missing id' }, { status: 400 });

  const agent = await getAgentByName<Env, TradingFirmAgent>(c.env.TradingFirmAgent, id);

  return await agent.fetch(c.req.raw);
});


app.post("/api/firm/:id", async (c) => {
  const id = c.req.param('id');
  if (!id) return Response.json({ msg: 'missing id' }, { status: 400 });
  
  const { objectives } = await c.req.json();
  
  const agent = await getAgentByName<Env, TradingFirmAgent>(c.env.TradingFirmAgent, id);
  await agent.initializeAlpaca(c.env.ALPACA_API_KEY, c.env.ALPACA_API_SECRET);
  const firm = await agent.initialize(id, objectives);
  return c.json({ success: true, firm });
});

app.post("/api/firm/:id/objective", async (c) => {
  const id = c.req.param("id");
  if (!id) return Response.json({ msg: 'missing id' }, { status: 400 });
  
  const { objective } = await c.req.json();

  const agent = await getAgentByName<Env, TradingFirmAgent>(c.env.TradingFirmAgent, id);
  const result = await agent.setObjective(objective);
  return c.json(result);
});

app.get("/api/firm/:id/state", async (c) => {
  const id = c.req.param("id");
  if (!id) return Response.json({ msg: 'missing id' }, { status: 400 });

  const agent = await getAgentByName<Env, TradingFirmAgent>(c.env.TradingFirmAgent, id);
  const state = await agent.getFirmState();
  return c.json({ state });
});

app.get("/api/firm/:id/portfolio", async (c) => {
  const id = c.req.param("id");
  if (!id) return Response.json({ msg: 'missing id' }, { status: 400 });

  const agent = await getAgentByName<Env, TradingFirmAgent>(c.env.TradingFirmAgent, id);
  await agent.initializeAlpaca(c.env.ALPACA_API_KEY, c.env.ALPACA_API_SECRET);
  const portfolio = await agent.getPortfolio();
  return c.json({ portfolio });
});

export { TradingFirmAgent };
export default app;