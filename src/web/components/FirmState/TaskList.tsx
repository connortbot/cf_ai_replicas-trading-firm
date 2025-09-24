import { Task } from "../../../lib/types";
import { CollapsibleSection } from "../ui/CollapsibleSection";
import ReactMarkdown from "react-markdown";

interface TaskListProps {
  tasks: Task[];
}

export function TaskList({ tasks }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="border border-orange-500 p-4">
        <p className="text-gray-500">No tasks available</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tasks.map((task) => (
        <CollapsibleSection
          key={task.id}
          title={`${task.status === "complete" ? "✓" : "○"} ${task.assignee.toUpperCase()} - ${task.id}`}
        >
          <div className="space-y-3">
            <div>
              <span className="font-bold text-orange-500">Status:</span>{" "}
              <span className={task.status === "complete" ? "text-green-600" : "text-yellow-600"}>
                {task.status}
              </span>
            </div>
            <div>
              <span className="font-bold text-orange-500">Description:</span>
              <div className="mt-2 p-3 bg-gray-50 border border-gray-200">
                <ReactMarkdown>{task.description}</ReactMarkdown>
              </div>
            </div>
          </div>
        </CollapsibleSection>
      ))}
    </div>
  );
}