export type EmployeeRole = "equities" | "macro" | "risk";

export type TaskStatus = "incomplete" | "complete";

export interface Task {
  id: string;
  description: string;
  assignee: EmployeeRole;
  status: TaskStatus;
}

export interface TaskResult {
  taskId: string;
  content: string;
}

export interface TradeExecution {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  qty: number;
  timestamp: string;
  note?: string;
}

export interface TradingFirmState {
  firmId: string;
  objectives: string;
  initializedAt: string;
  objectiveHistory: string[];
  tasks: Task[];
  taskResults: TaskResult[];
  managerSummaries: string[];
  tradeLog: TradeExecution[];
}