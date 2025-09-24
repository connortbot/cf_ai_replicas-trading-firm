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