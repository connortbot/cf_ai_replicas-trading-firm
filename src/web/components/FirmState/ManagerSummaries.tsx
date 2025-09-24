import { CollapsibleSection } from "../ui/CollapsibleSection";
import ReactMarkdown from "react-markdown";

interface ManagerSummariesProps {
  summaries: string[];
}

export function ManagerSummaries({ summaries }: ManagerSummariesProps) {
  if (summaries.length === 0) {
    return (
      <div className="border border-orange-500 p-4">
        <p className="text-gray-500">No manager summaries available</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {summaries.map((summary, index) => (
        <CollapsibleSection
          key={index}
          title={`Manager Summary ${index + 1}`}
        >
          <div className="p-3 bg-gray-50 border border-gray-200">
            <ReactMarkdown>{summary}</ReactMarkdown>
          </div>
        </CollapsibleSection>
      ))}
    </div>
  );
}