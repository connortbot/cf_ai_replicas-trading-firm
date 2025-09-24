import { TradingFirmState } from "../../../lib/types";
import { TaskList } from "./TaskList";
import { TaskResults } from "./TaskResults";
import { TradeLog } from "./TradeLog";
import { ManagerSummaries } from "./ManagerSummaries";
import { CollapsibleSection } from "../ui/CollapsibleSection";
import ReactMarkdown from "react-markdown";

interface FirmStateDisplayProps {
  state: TradingFirmState;
}

export function FirmStateDisplay({ state }: FirmStateDisplayProps) {
  return (
    <div className="space-y-6">
      <div className="border border-orange-500 p-6">
        <h2 className="text-2xl font-bold text-orange-500 mb-4">Firm State Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-bold text-orange-500">Firm ID:</span> {state.firmId}
          </div>
          <div>
            <span className="font-bold text-orange-500">Initialized:</span> {new Date(state.initializedAt).toLocaleString()}
          </div>
          <div className="col-span-1 md:col-span-2">
            <span className="font-bold text-orange-500">Current Objectives:</span>
            <div className="mt-2 p-3 bg-gray-50 border border-gray-200">
              <ReactMarkdown>{state.objectives}</ReactMarkdown>
            </div>
          </div>
        </div>
      </div>

      {state.objectiveHistory.length > 0 && (
        <div className="border border-orange-500">
          <CollapsibleSection title="Objective History">
            <div className="space-y-2">
              {state.objectiveHistory.map((objective, index) => (
                <div key={index} className="p-3 bg-gray-50 border border-gray-200">
                  <div className="text-xs text-gray-500 mb-2">Objective {index + 1}</div>
                  <ReactMarkdown>{objective}</ReactMarkdown>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        </div>
      )}

      <div className="border border-orange-500">
        <CollapsibleSection title={`Tasks (${state.tasks.length})`} defaultOpen>
          <TaskList tasks={state.tasks} />
        </CollapsibleSection>
      </div>

      <div className="border border-orange-500">
        <CollapsibleSection title={`Task Results (${state.taskResults.length})`}>
          <TaskResults taskResults={state.taskResults} />
        </CollapsibleSection>
      </div>

      <div className="border border-orange-500">
        <CollapsibleSection title={`Manager Summaries (${state.managerSummaries.length})`}>
          <ManagerSummaries summaries={state.managerSummaries} />
        </CollapsibleSection>
      </div>

      <div className="border border-orange-500">
        <CollapsibleSection title={`Trade Log (${state.tradeLog.length})`}>
          <TradeLog trades={state.tradeLog} />
        </CollapsibleSection>
      </div>
    </div>
  );
}