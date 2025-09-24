interface StatusIndicatorProps {
  isConnected: boolean;
  lastUpdate?: Date | null;
  isLoading?: boolean;
}

export function StatusIndicator({ isConnected, lastUpdate, isLoading }: StatusIndicatorProps) {
  const statusColor = isConnected ? "text-green-600" : "text-red-600";
  const statusText = isConnected ? "Connected" : "Disconnected";

  return (
    <div className="flex items-center gap-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-600" : "bg-red-600"}`} />
      <span className={isLoading ? "text-gray-500" : statusColor}>
        {isLoading ? "Loading..." : statusText}
      </span>
      {lastUpdate && (
        <span className="text-gray-500">
          Last updated: {lastUpdate.toLocaleTimeString()}
        </span>
      )}
    </div>
  );
}