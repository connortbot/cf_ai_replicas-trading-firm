import { Agent, AgentNamespace } from "agents";
import OpenAI from "openai";
import type {
  ChatCompletionAssistantMessageParam,
  ChatCompletionMessageParam
} from "openai/resources/chat/completions";
import { AlpacaClient } from "../clients/alpaca";
import { EmployeeRole, Task, TradeExecution, TradingFirmState } from "../utils/types";
import {
  EMPLOYEE_PROMPTS,
  MANAGER_DECISION_PROMPT,
  MANAGER_DELEGATION_PROMPT
} from "../utils/prompts";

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

  private getOpenAI() {
    if (!this.openai) {
      this.openai = new OpenAI({
        apiKey: this.env.OPENROUTER_API_KEY,
        baseURL: "https://openrouter.ai/api/v1"
      });
    }
    return this.openai;
  }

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
    console.log("===== STARTING OBJECTIVE WORKFLOW =====");
    console.log(`Objective: "${objective}"`);    
    const state = this.ensureState();
    console.log(`Firm ID: ${state.firmId}`);
    
    const updatedState: TradingFirmState = {
      ...state,
      objectives: objective,
      objectiveHistory: [...state.objectiveHistory, objective],
      tasks: [],
      taskResults: []
    };
    this.setState(updatedState);
    console.log(`State updated with new objective`);

    try {
      console.log(`\nPHASE 1: Manager Delegation`);
      await this.managerDelegation(updatedState, objective);
      
      console.log(`\nPHASE 2: Employee Task Execution`);
      await this.runEmployeeTasks();
      
      console.log(`\nPHASE 3: Manager Decision Making`);
      const decision = await this.managerDecisions();
      
      console.log("===== OBJECTIVE WORKFLOW COMPLETE =====");
      console.log(`Final Decision:`, JSON.stringify(decision, null, 2));
      
      return {
        decision,
        state: this.state
      };
    } catch (error) {
      console.error("===== OBJECTIVE WORKFLOW FAILED =====");
      console.error(error);
      throw error;
    }
  }

  private ensureState(): TradingFirmState {
    if (!this.state) {
      throw new Error("Trading firm not initialized");
    }
    return this.state;
  }

  private async managerDelegation(state: TradingFirmState, objective: string) {
    console.log(`Manager analyzing objective: "${objective}"`);
    
    const ai = this.getOpenAI();
    console.log(`Requesting task delegation from AI...`);
    
    const response = await ai.chat.completions.create({
      model: "openai/gpt-4o:online",
      messages: [
        {
          role: "system",
          content: MANAGER_DELEGATION_PROMPT
        },
        {
          role: "user",
          content: `Firm objective: ${objective}`
        }
      ],
      tools: [
        {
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
        }
      ]
    });

    const result = response.choices[0]?.message.tool_calls?.[0];
    if (!result || result.type !== "function") {
      throw new Error("Manager failed to create tasks");
    }

    const parsedArgs = result.function.arguments ?? "{}";
    const parsed: CreateTasksInput = JSON.parse(parsedArgs);
    const tasks: Task[] = parsed.tasks.map((t) => ({
      id: t.id,
      description: t.description,
      assignee: this.normalizeAssignee(t.assignee),
      status: "incomplete"
    }));

    console.log(`Manager created ${tasks.length} tasks:`);
    tasks.forEach((task, index) => {
      console.log(`   ${index + 1}. [${task.assignee.toUpperCase()}] ${task.description} (ID: ${task.id})`);
    });

    const updatedState: TradingFirmState = {
      ...state,
      tasks,
      taskResults: []
    };
    this.setState(updatedState);
    console.log(`Tasks assigned and state updated`);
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
    const ai = this.getOpenAI();
    const incompleteTasks = state.tasks.filter((task) => task.status === "incomplete");
    
    console.log(`Found ${incompleteTasks.length} incomplete tasks to execute`);

    const grouped = EMPLOYEE_ROLES.map((role) => ({
      role,
      tasks: incompleteTasks.filter((task) => task.assignee === role)
    })).filter((group) => group.tasks.length > 0);
    
    console.log(`Distributing tasks across ${grouped.length} employee roles:`);
    grouped.forEach(group => {
      console.log(`   ${group.role.toUpperCase()}: ${group.tasks.length} task(s)`);
    });

    console.log(`Executing tasks in parallel...`);
    
    const results = await Promise.all(
      grouped.map(async ({ role, tasks }) => {
        console.log(`${role.toUpperCase()} employee starting ${tasks.length} task(s)`);
        
        const responses = await Promise.all(
          tasks.map(async (task) => {
            console.log(`   ${role.toUpperCase()} working on: "${task.description}"`);
            const response = await ai.chat.completions.create({
              model: "openai/gpt-4o:online",
              messages: [
                {
                  role: "system",
                  content: EMPLOYEE_PROMPTS[role]
                },
                {
                  role: "user",
                  content: `Task ID: ${task.id}\nTask: ${task.description}`
                }
              ],
              tools: [
                {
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
                }
              ]
            });

            const toolCall = response.choices[0]?.message.tool_calls?.[0];
            if (!toolCall || toolCall.type !== "function") {
              throw new Error(`Employee ${role} failed to perform task ${task.id}`);
            }
            const parsedArgs = toolCall.function.arguments ?? "{}";
            const parsed: PerformTaskInput = JSON.parse(parsedArgs);
            
            const taskResults = parsed.results.map((result) => ({
              taskId: result.taskId,
              content: result.content
            }));
            
            console.log(`   ${role.toUpperCase()} completed task ${task.id}`);
            return taskResults;
          })
        );
        console.log(`${role.toUpperCase()} employee completed all tasks`);
        return responses.flat();
      })
    );

    const taskResults = results.flat();
    console.log(`All employees completed work. Generated ${taskResults.length} task results`);
    
    const updatedState: TradingFirmState = {
      ...state,
      taskResults: [...state.taskResults, ...taskResults]
    };
    this.setState(updatedState);
    console.log(`Task results saved to state`);
  }

  private async managerDecisions() {
    console.log(`Manager reviewing all task results and making final decision...`);
    
    const state = this.ensureState();
    const ai = this.getOpenAI();
    
    console.log(`Reviewing ${state.taskResults.length} task results from employees`);

      const messages: ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: MANAGER_DECISION_PROMPT
      },
      {
        role: "user",
        content: JSON.stringify({
          tasks: state.tasks,
          results: state.taskResults
        })
      }
    ];

    let summary = "";
    let taskReview: Awaited<ReturnType<typeof this.readTaskResults>> | undefined;

    console.log(`Starting manager decision loop (max 5 iterations)...`);
    
    for (let i = 0; i < 5; i++) {
      console.log(`   Manager decision iteration ${i + 1}/5`);
      const response = await ai.chat.completions.create({
        model: "openai/gpt-4o:online",
          messages,
        tools: [
          {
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
          }
        ]
      });

      const message = response.choices[0]?.message;
      if (!message) {
        break;
      }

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
        summary = message.content ?? "";
        console.log(`Manager provided final summary`);
        break;
      }
      
      console.log(`Manager using ${toolCalls.length} tool(s)`);

      for (const toolCall of toolCalls) {
        if (toolCall.type !== "function") continue;
        if (toolCall.function.name === "read_task_results") {
          console.log(`   Manager reading and finalizing task results...`);
          const result = await this.readTaskResults();
          taskReview = result;
          console.log(`   Marked ${result.incompleteTasks.length} tasks as complete`);
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result)
          });
        }
      }
    }

    if (summary) {
      console.log(`Manager final summary: "${summary.substring(0, 100)}..."`);
      const current = this.ensureState();
      const updatedState: TradingFirmState = {
        ...current,
        managerSummaries: [...current.managerSummaries, summary]
      };
      this.setState(updatedState);
      console.log(`Manager summary saved to state`);
    }

    console.log(`Executing trades based on manager decisions...`);
    const tradeSummary = await this.executeTrades();
    console.log(`Trade execution complete: ${tradeSummary.length} trade(s)`);
    return {
      taskReview,
      tradeSummary,
      managerSummary: summary
    };
  }

  private async readTaskResults() {
    const state = this.ensureState();
    const incompleteTasks = state.tasks.filter((task) => task.status === "incomplete");
    const updatedTasks = state.tasks.map((task) => ({
      ...task,
      status: "complete" as const
    }));
    const updatedState: TradingFirmState = {
      ...state,
      tasks: updatedTasks
    };
    this.setState(updatedState);
    return {
      incompleteTasks,
      taskResults: state.taskResults
    };
  }

  private async executeTrades() {
    console.log(`Checking Alpaca client initialization...`);
    
    if (!this.alpacaClient) {
      throw new Error("Alpaca client not initialized");
    }
    
    console.log(`Fetching current positions from Alpaca...`);
    const positions = await this.alpacaClient.getPositions();
    console.log(`Found ${positions.length} current positions`);
    
    const trades = positions.slice(0, 3);
    console.log(`Will execute ${trades.length} trades (selling first 3 positions)`);

    console.log(`Submitting sell orders...`);
    
    await Promise.all(
      trades.map(async (position) => {
        const qty = Math.max(1, parseInt(position.qty, 10));
        console.log(`   Selling ${qty} shares of ${position.symbol}`);
        
        return this.alpacaClient?.createOrder({
          symbol: position.symbol,
          qty,
          side: "sell",
          type: "market",
          time_in_force: "day"
        });
      })
    );
    
    console.log(`All sell orders submitted successfully`);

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