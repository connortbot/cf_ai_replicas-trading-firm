import { Agent, AgentNamespace } from "agents";
import OpenAI from "openai";
import type {
  ChatCompletionAssistantMessageParam,
  ChatCompletionMessageParam,
  ChatCompletionTool
} from "openai/resources/chat/completions";
import { AlpacaClient } from "../clients/alpaca";
import { EmployeeRole, Task, TradeExecution, TradingFirmState } from "../utils/types";
import {
  EMPLOYEE_PROMPTS,
  MANAGER_DECISION_PROMPT,
  MANAGER_DELEGATION_PROMPT
} from "../utils/prompts";
import {
  CREATE_TASKS_TOOL,
  PERFORM_TASK_TOOL,
  READ_TASK_RESULTS_TOOL,
  EXECUTE_TRADE_TOOL,
  GET_PORTFOLIO_TOOL,
  GET_MARKET_DATA_TOOL
} from "../utils/tools";

export interface Env {
  TradingFirmAgent: AgentNamespace<TradingFirmAgent>;
  OPENROUTER_API_KEY: string;
  ALPACA_API_KEY: string;
  ALPACA_API_SECRET: string;
}

interface CreateTasksInput {
  tasks: Array<{
    id: string;
    description: string;
    assignee: string;
  }>;
}

interface PerformTaskInput {
  results: Array<{
    taskId: string;
    content: string;
  }>;
}

const EMPLOYEE_ROLES: EmployeeRole[] = ["equities", "macro", "risk"];
const MODEL_SLUG = "openai/gpt-4o:online";
const DEFAULT_MAX_ITERATIONS = 50;

export class TradingFirmAgent extends Agent<Env, TradingFirmState> {
  private alpacaClient?: AlpacaClient;
  private openai?: OpenAI;

  initialState: TradingFirmState = {
    firmId: "",
    objectives: "",
    initializedAt: new Date().toISOString(),
    objectiveHistory: [],
    tasks: [],
    taskResults: [],
    managerSummaries: [],
    tradeLog: []
  };



  async initializeAlpaca(apiKey: string, apiSecret: string) {
    this.alpacaClient = new AlpacaClient(apiKey, apiSecret, true);
  }

  async initialize(firmId: string, objectives: string) {
    const state: TradingFirmState = {
      ...this.initialState,
      firmId,
      objectives,
      initializedAt: new Date().toISOString(),
      objectiveHistory: [objectives]
    };

    this.setState(state);
    return state;
  }

  async setObjective(objective: string) {
    console.log(`Setting objective: ${objective}`);
    const state = this.ensureState();

    const updatedState: TradingFirmState = {
      ...state,
      objectives: objective,
      objectiveHistory: state.objectives !== objective
        ? [...state.objectiveHistory, objective]
        : state.objectiveHistory,
      tasks: [],
      taskResults: []
    };
    this.setState(updatedState);

    try {
      await this.managerDelegation(updatedState, objective);
      await this.runEmployeeTasks();
      const decision = await this.managerDecisions();
      
      console.log(`Objective workflow complete`);
      
      return {
        decision,
        state: this.state
      };
    } catch (error) {
      console.error(`Objective workflow failed:`, error);
      throw error;
    }
  }

  private ensureState(): TradingFirmState {
    if (!this.state) {
      throw new Error("Trading firm not initialized");
    }
    return this.state;
  }

  private getOpenAI(): OpenAI {
    if (!this.openai) {
      this.openai = new OpenAI({
        apiKey: this.env.OPENROUTER_API_KEY,
        baseURL: "https://openrouter.ai/api/v1"
      });
    }
    return this.openai;
  }

  private async executeAIConversation(
    systemPrompt: string,
    userContent: string,
    tools: ChatCompletionTool[],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toolHandlers: Record<string, (args: any) => Promise<any>>,
    maxIterations: number = DEFAULT_MAX_ITERATIONS
  ): Promise<{ finalMessage?: string }> {
    const messages: ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent }
    ];

    let finalMessage = "";
    let iterations = 0;

    while (iterations < maxIterations) {
      iterations++;
      const response = await this.getOpenAI().chat.completions.create({
        model: MODEL_SLUG,
        messages,
        tools
      });

      const message = response.choices[0]?.message;
      if (!message) break;

      const assistantMessage: ChatCompletionAssistantMessageParam =
        message.tool_calls && message.tool_calls.length > 0
          ? {
              role: "assistant",
              content: message.content ?? "",
              tool_calls: message.tool_calls.map((call) => ({
                id: call.id,
                type: call.type,
                function: {
                  name: call.function.name,
                  arguments: call.function.arguments
                }
              }))
            }
          : {
              role: "assistant",
              content: message.content ?? ""
            };

      messages.push(assistantMessage);

      const toolCalls = message.tool_calls ?? [];
      if (toolCalls.length === 0) {
        finalMessage = message.content ?? "";
        break;
      }

      for (const toolCall of toolCalls) {
        if (toolCall.type !== "function") continue;
        
        const handler = toolHandlers[toolCall.function.name];
        if (handler) {
          const args = JSON.parse(toolCall.function.arguments || "{}");
          const result = await handler(args);
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result)
          });
        }
      }
    }

    return { finalMessage };
  }

  private async managerDelegation(state: TradingFirmState, objective: string) {
    console.log(`Manager delegating tasks for objective`);
    
    await this.executeAIConversation(
      MANAGER_DELEGATION_PROMPT,
      `Firm objective: ${objective}`,
      [CREATE_TASKS_TOOL],
      {
        create_tasks: async (args: CreateTasksInput) => {
          const tasks: Task[] = args.tasks.map((t) => ({
            id: t.id,
            description: t.description,
            assignee: this.normalizeAssignee(t.assignee),
            status: "incomplete"
          }));

          console.log(`Created ${tasks.length} tasks`);

          const updatedState: TradingFirmState = {
            ...state,
            tasks,
            taskResults: []
          };
          this.setState(updatedState);
          return { success: true, taskCount: tasks.length };
        }
      },
      1
    );
  }

  private normalizeAssignee(assignee: string): EmployeeRole {
    const normalized = assignee.toLowerCase();
    if (EMPLOYEE_ROLES.includes(normalized as EmployeeRole)) {
      return normalized as EmployeeRole;
    }
    return "equities";
  }

  private async runEmployeeTasks() {
    const state = this.ensureState();
    const incompleteTasks = state.tasks.filter((task) => task.status === "incomplete");
    
    console.log(`Executing ${incompleteTasks.length} tasks`);

    const grouped = EMPLOYEE_ROLES.map((role) => ({
      role,
      tasks: incompleteTasks.filter((task) => task.assignee === role)
    })).filter((group) => group.tasks.length > 0);
    
    await Promise.all(
      grouped.map(async ({ role, tasks }) => {
        await Promise.all(
          tasks.map(async (task) => {
            await this.executeAIConversation(
              EMPLOYEE_PROMPTS[role],
              `Task ID: ${task.id}\nTask: ${task.description}`,
              [PERFORM_TASK_TOOL],
              {
                perform_task: async (args: PerformTaskInput) => {
                  const taskResults = args.results.map((result) => ({
                    taskId: result.taskId,
                    content: result.content
                  }));

                  const currentState = this.ensureState();
                  const updatedState: TradingFirmState = {
                    ...currentState,
                    taskResults: [...currentState.taskResults, ...taskResults]
                  };
                  this.setState(updatedState);
                  
                  return { success: true, resultCount: taskResults.length };
                }
              },
              1
            );
          })
        );
      })
    );

    const finalState = this.ensureState();
    console.log(`Completed ${finalState.taskResults.length} total task results`);
  }

  private async managerDecisions() {
    const state = this.ensureState();
    console.log(`Manager reviewing ${state.taskResults.length} task results`);

    const { finalMessage } = await this.executeAIConversation(
      MANAGER_DECISION_PROMPT,
      JSON.stringify({
        tasks: state.tasks,
        results: state.taskResults
      }),
      [READ_TASK_RESULTS_TOOL, EXECUTE_TRADE_TOOL, GET_PORTFOLIO_TOOL, GET_MARKET_DATA_TOOL],
      {
        read_task_results: async () => {
          const currentState = this.ensureState();
          const incompleteTasks = currentState.tasks.filter((task) => task.status === "incomplete");
          const updatedTasks = currentState.tasks.map((task) => ({
            ...task,
            status: "complete" as const
          }));

          const updatedState: TradingFirmState = {
            ...currentState,
            tasks: updatedTasks
          };
          this.setState(updatedState);

          return {
            success: true,
            incompleteTasks: incompleteTasks.length,
            totalTasks: updatedTasks.length
          };
        },
        execute_trade: async (args: { symbol: string; side: "buy" | "sell"; qty: number; type: "market" | "limit"; time_in_force: "day" | "gtc" }) => {
          console.log(`🔄 Manager attempting to execute trade: ${args.side} ${args.qty} ${args.symbol} (${args.type})`);

          if (!this.alpacaClient) {
            console.error("❌ Alpaca client not initialized");
            return { success: false, error: "Alpaca client not initialized", args };
          }

          try {
            const result = await this.alpacaClient.createOrder(args);
            console.log(`✅ Trade executed successfully:`, result);

            const tradeExecution: TradeExecution = {
              id: `trade_${args.symbol}_${Date.now()}`,
              symbol: args.symbol,
              side: args.side,
              qty: args.qty,
              timestamp: new Date().toISOString(),
              note: `Manager executed ${args.side} order`
            };

            const currentState = this.ensureState();
            this.setState({
              ...currentState,
              tradeLog: [...currentState.tradeLog, tradeExecution]
            });

            console.log(`📝 Trade logged with ID: ${tradeExecution.id}`);
            return { success: true, order: result, tradeId: tradeExecution.id };
          } catch (error) {
            console.error(`❌ Trade execution failed:`, error);
            return {
              success: false,
              error: `Trade execution failed: ${error}`,
              args,
              suggestion: "Check symbol validity, account balance, and market hours"
            };
          }
        },
        get_portfolio: async () => {
          console.log(`📊 Manager requesting portfolio data`);
          if (!this.alpacaClient) {
            console.error("❌ Alpaca client not initialized");
            return { error: "Alpaca client not initialized" };
          }
          try {
            const portfolio = await this.getPortfolio();
            console.log(`📊 Portfolio retrieved: $${portfolio.portfolioValue} value, ${portfolio.positions.length} positions`);
            return portfolio;
          } catch (error) {
            console.error(`❌ Failed to get portfolio:`, error);
            return { error: `Failed to get portfolio: ${error}` };
          }
        },
        get_market_data: async (args: { symbol: string }) => {
          console.log(`📈 Manager requesting market data for ${args.symbol}`);
          if (!this.alpacaClient) {
            console.error("❌ Alpaca client not initialized");
            return { error: "Alpaca client not initialized", symbol: args.symbol };
          }
          try {
            const marketData = await this.alpacaClient.getSnapshot(args.symbol);
            console.log(`📈 Market data retrieved for ${args.symbol}:`, marketData);
            return marketData;
          } catch (error) {
            console.error(`❌ Failed to get market data for ${args.symbol}:`, error);
            return {
              error: `Failed to get market data: ${error}`,
              symbol: args.symbol,
              suggestion: "Try a different symbol (e.g. AAPL, TSLA, SPY)"
            };
          }
        }
      }
    );

    if (finalMessage) {
      const current = this.ensureState();
      const updatedState: TradingFirmState = {
        ...current,
        managerSummaries: [...current.managerSummaries, finalMessage]
      };
      this.setState(updatedState);
    }

    const tradeSummary = await this.executeTrades();
    console.log(`Trade execution complete: ${tradeSummary.length} trades`);
    
    return {
      tradeSummary,
      managerSummary: finalMessage
    };
  }


  private async executeTrades() {
    if (!this.alpacaClient) {
      throw new Error("Alpaca client not initialized");
    }
    
    const positions = await this.alpacaClient.getPositions();
    const trades = positions.slice(0, 3);
    console.log(`Executing ${trades.length} trades`);
    
    await Promise.all(
      trades.map(async (position) => {
        const qty = Math.max(1, parseInt(position.qty, 10));
        return this.alpacaClient?.createOrder({
          symbol: position.symbol,
          qty,
          side: "sell",
          type: "market",
          time_in_force: "day"
        });
      })
    );

    const tradeLog: TradeExecution[] = trades.map((position) => ({
      id: `trade_${position.symbol}_${Date.now()}`,
      symbol: position.symbol,
      side: "sell",
      qty: Math.max(1, parseInt(position.qty, 10)),
      timestamp: new Date().toISOString(),
      note: "Auto-liquidated position"
    }));

    const state = this.ensureState();
    this.setState({
      ...state,
      tradeLog: [...state.tradeLog, ...tradeLog]
    });
    return tradeLog;
  }

  async getFirmState() {
    return this.ensureState();
  }

  async getPortfolio() {
    if (!this.alpacaClient) {
      throw new Error("Alpaca client not initialized");
    }
    const account = await this.alpacaClient.getAccount();
    const positions = await this.alpacaClient.getPositions();
    return {
      cash: parseFloat(account.cash),
      buyingPower: parseFloat(account.buying_power),
      portfolioValue: parseFloat(account.portfolio_value),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      positions: positions.map((position: any) => ({
        symbol: position.symbol,
        qty: parseInt(position.qty, 10),
        avgEntryPrice: parseFloat(position.avg_entry_price),
        unrealizedPl: parseFloat(position.unrealized_pl)
      }))
    };
  }
}