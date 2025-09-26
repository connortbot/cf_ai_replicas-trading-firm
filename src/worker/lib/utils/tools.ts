import type { ChatCompletionTool } from "openai/resources/chat/completions";

export const CREATE_TASKS_TOOL: ChatCompletionTool = {
  type: "function",
  function: {
    name: "create_tasks",
    description: "Create tasks for employees",
    parameters: {
      type: "object",
      properties: {
        tasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              description: { type: "string" },
              assignee: { type: "string" }
            },
            required: ["id", "description", "assignee"]
          }
        }
      },
      required: ["tasks"]
    }
  }
};

export const PERFORM_TASK_TOOL: ChatCompletionTool = {
  type: "function",
  function: {
    name: "perform_task",
    description: "Store task results",
    parameters: {
      type: "object",
      properties: {
        results: {
          type: "array",
          items: {
            type: "object",
            properties: {
              taskId: { type: "string" },
              content: { type: "string" }
            },
            required: ["taskId", "content"]
          }
        }
      },
      required: ["results"]
    }
  }
};

export const READ_TASK_RESULTS_TOOL: ChatCompletionTool = {
  type: "function",
  function: {
    name: "read_task_results",
    description: "Read results and finalize tasks",
    parameters: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  }
};

export const EXECUTE_TRADE_TOOL: ChatCompletionTool = {
  type: "function",
  function: {
    name: "execute_trade",
    description: "Execute a trade order",
    parameters: {
      type: "object",
      properties: {
        symbol: { type: "string", description: "Stock symbol to trade" },
        side: { type: "string", enum: ["buy", "sell"], description: "Trade side" },
        qty: { type: "number", description: "Quantity to trade" },
        type: { type: "string", enum: ["market", "limit"], description: "Order type" },
        time_in_force: { type: "string", enum: ["day", "gtc"], description: "Time in force" }
      },
      required: ["symbol", "side", "qty", "type", "time_in_force"]
    }
  }
};

export const GET_PORTFOLIO_TOOL: ChatCompletionTool = {
  type: "function",
  function: {
    name: "get_portfolio",
    description: "Get current portfolio status including cash, positions, and portfolio value",
    parameters: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  }
};

export const GET_MARKET_DATA_TOOL: ChatCompletionTool = {
  type: "function",
  function: {
    name: "get_market_data",
    description: "Get market data snapshot for a symbol",
    parameters: {
      type: "object",
      properties: {
        symbol: { type: "string", description: "Stock symbol to get data for" }
      },
      required: ["symbol"]
    }
  }
};