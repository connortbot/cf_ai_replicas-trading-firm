import { TradeExecution } from "../../../lib/types";
import { CollapsibleSection } from "../ui/CollapsibleSection";

interface TradeLogProps {
  trades: TradeExecution[];
}

export function TradeLog({ trades }: TradeLogProps) {
  if (trades.length === 0) {
    return (
      <div className="border border-orange-500 p-4">
        <p className="text-gray-500">No trades executed</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {trades.map((trade) => (
        <CollapsibleSection
          key={trade.id}
          title={`${trade.side.toUpperCase()} ${trade.qty} ${trade.symbol} - ${new Date(trade.timestamp).toLocaleString()}`}
        >
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-bold text-orange-500">Trade ID:</span> {trade.id}
            </div>
            <div>
              <span className="font-bold text-orange-500">Symbol:</span> {trade.symbol}
            </div>
            <div>
              <span className="font-bold text-orange-500">Side:</span>{" "}
              <span className={trade.side === "buy" ? "text-green-600" : "text-red-600"}>
                {trade.side.toUpperCase()}
              </span>
            </div>
            <div>
              <span className="font-bold text-orange-500">Quantity:</span> {trade.qty}
            </div>
            <div className="col-span-2">
              <span className="font-bold text-orange-500">Timestamp:</span> {new Date(trade.timestamp).toLocaleString()}
            </div>
            {trade.note && (
              <div className="col-span-2">
                <span className="font-bold text-orange-500">Note:</span>
                <div className="mt-1 p-2 bg-gray-50 border border-gray-200">
                  {trade.note}
                </div>
              </div>
            )}
          </div>
        </CollapsibleSection>
      ))}
    </div>
  );
}