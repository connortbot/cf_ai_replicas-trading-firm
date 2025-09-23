import { Hono } from "hono";
import { TradingFirmAgent } from "./lib/agents/TradingFirmAgent";

interface Env {
  TradingFirmAgent: DurableObjectNamespace;
  ALPACA_API_KEY: string;
  ALPACA_API_SECRET: string;
}

const app = new Hono<{ Bindings: Env }>();

// Health check
app.get("/api/", (c) => c.json({ name: "Replicas Trading Firm", status: "running" }));

// Create trading firm
app.post("/api/firm", async (c) => {
  const { firmId, objectives } = await c.req.json();
  
  // Get the Durable Object for this firm ID
  const id = c.env.TradingFirmAgent.idFromName(firmId);
  const agent = c.env.TradingFirmAgent.get(id);
  
  // Initialize the firm
  await agent.initializeAlpaca(c.env.ALPACA_API_KEY, c.env.ALPACA_API_SECRET);
  const firm = await agent.initialize(firmId, objectives);
  
  return c.json({ success: true, firm });
});

// Get firm messages
app.get("/api/firm/:firmId/channel/:channel", async (c) => {
  const firmId = c.req.param("firmId");
  const channel = `#${c.req.param("channel")}`;
  
  const id = c.env.TradingFirmAgent.idFromName(firmId);
  const agent = c.env.TradingFirmAgent.get(id);
  
  const messages = await agent.getChannelMessages(channel);
  return c.json({ messages });
});

// Send message
app.post("/api/firm/:firmId/message", async (c) => {
  const firmId = c.req.param("firmId");
  const { channel, agent, content } = await c.req.json();
  
  const id = c.env.TradingFirmAgent.idFromName(firmId);
  const firmAgent = c.env.TradingFirmAgent.get(id);
  
  const message = await firmAgent.sendMessage(channel, agent, content);
  return c.json({ success: true, message });
});

// Get portfolio
app.get("/api/firm/:firmId/portfolio", async (c) => {
  const firmId = c.req.param("firmId");
  
  const id = c.env.TradingFirmAgent.idFromName(firmId);
  const agent = c.env.TradingFirmAgent.get(id);
  
  await agent.initializeAlpaca(c.env.ALPACA_API_KEY, c.env.ALPACA_API_SECRET);
  const portfolio = await agent.getPortfolio();
  
  return c.json({ portfolio });
});

export { TradingFirmAgent };
export default app;