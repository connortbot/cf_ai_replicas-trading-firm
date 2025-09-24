import { TaskResult } from "../../../lib/types";
import { CollapsibleSection } from "../ui/CollapsibleSection";
import ReactMarkdown from "react-markdown";

interface TaskResultsProps {
  taskResults: TaskResult[];
}

export function TaskResults({ taskResults }: TaskResultsProps) {
  if (taskResults.length === 0) {
    return (
      <div className="border border-orange-500 p-4">
        <p className="text-gray-500">No task results available</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {taskResults.map((result, index) => (
        <CollapsibleSection
          key={`${result.taskId}-${index}`}
          title={`Task Result: ${result.taskId}`}
        >
          <div className="p-3 bg-gray-50 border border-gray-200">
            <ReactMarkdown>{result.content}</ReactMarkdown>
          </div>
        </CollapsibleSection>
      ))}
    </div>
  );
}