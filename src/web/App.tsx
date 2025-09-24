import { useState } from "react";

function App() {
  const [firmId, setFirmId] = useState("");
  const [apiStatus, setApiStatus] = useState("unknown");
  const [objective, setObjective] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const appendLog = (message: string) => {
    setLogs((prev) => [
      `${new Date().toLocaleTimeString()}: ${message}`,
      ...prev
    ]);
  };

  const initializeFirm = async () => {
    if (!firmId.trim()) return;
    appendLog(`Initializing firm ${firmId}`);
    const res = await fetch(`/api/firm/${firmId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objectives: objective || "Default objective" })
    });
    if (!res.ok) {
      appendLog("Failed to initialize firm");
      return;
    }
    appendLog("Firm initialized. Ready for objectives.");
  };

  const runObjective = async () => {
    if (!firmId.trim() || !objective.trim()) return;
    setIsProcessing(true);
    appendLog(`Running objective workflow for ${objective}`);
    try {
      const res = await fetch(`/api/firm/${firmId}/objective`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ objective })
      });
      if (!res.ok) {
        appendLog("Objective workflow failed");
        return;
      }
      const data = await res.json();
      appendLog(`Manager decision complete: ${JSON.stringify(data.decision)}`);
    } catch (error) {
      appendLog(`Error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const getFirmState = async () => {
    if (!firmId.trim()) return;
    appendLog(`Fetching firm state for ${firmId}`);
    try {
      const res = await fetch(`/api/firm/${firmId}/state`);
      if (!res.ok) {
        appendLog("Failed to fetch firm state");
        return;
      }
      const data = await res.json();
      appendLog(`Firm state: ${data.state.tasks.length} tasks, ${data.state.taskResults.length} results`);
    } catch (error) {
      appendLog(`State fetch error: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const getPortfolio = async () => {
    if (!firmId.trim()) return;
    appendLog(`Fetching portfolio for ${firmId}`);
    try {
      const res = await fetch(`/api/firm/${firmId}/portfolio`);
      if (!res.ok) {
        appendLog("Failed to fetch portfolio");
        return;
      }
      const data = await res.json();
      appendLog(`Portfolio: $${data.portfolio.portfolioValue} value, ${data.portfolio.positions.length} positions`);
    } catch (error) {
      appendLog(`Portfolio fetch error: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center border border-orange-500 p-8">
          <h1 className="text-5xl font-bold text-orange-500 mb-4">
            Replicas
          </h1>
          <p className="text-xl text-black">
            AI-Powered Trading Firm
          </p>
        </div>

        <div className="border border-orange-500 p-8 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-orange-500 mb-2">
              Firm Configuration
            </h2>
            <input
              type="text"
              value={firmId}
              onChange={(e) => setFirmId(e.target.value)}
              placeholder="Enter your firm ID"
              className="w-full p-4 bg-white border border-orange-500 text-black placeholder-gray-400 focus:border-orange-600 focus:outline-none"
            />
          </div>

          <div>
            <h3 className="text-xl font-bold text-orange-500 mb-2">
              Objective
            </h3>
            <textarea
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Describe the firm's trading objective"
              className="w-full p-4 bg-white border border-orange-500 text-black placeholder-gray-400 focus:border-orange-600 focus:outline-none"
              rows={4}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <button
              onClick={initializeFirm}
              disabled={!firmId.trim() || isProcessing}
              className="p-4 bg-orange-500 text-white font-bold border border-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Initialize Firm
            </button>
            <button
              onClick={runObjective}
              disabled={!firmId.trim() || !objective.trim() || isProcessing}
              className="p-4 bg-white border border-orange-500 text-black hover:bg-orange-500 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isProcessing ? "Running..." : "Run Objective"}
            </button>
          </div>
        </div>

        <div className="border border-orange-500 p-8">
          <h3 className="text-xl font-bold text-orange-500 mb-4">
            System Status & Data
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <button
              onClick={() => {
                fetch("/api/")
                  .then((res) => res.json() as Promise<{ name: string }>)
                  .then((data) => setApiStatus(data.name));
              }}
              aria-label="check api status"
              className="p-4 bg-white border border-orange-500 text-black hover:bg-orange-500 hover:text-white transition-colors"
            >
              API Status: {apiStatus}
            </button>
            <button
              onClick={getFirmState}
              disabled={!firmId.trim()}
              className="p-4 bg-white border border-orange-500 text-black hover:bg-orange-500 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Get Firm State
            </button>
            <button
              onClick={getPortfolio}
              disabled={!firmId.trim()}
              className="p-4 bg-white border border-orange-500 text-black hover:bg-orange-500 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Get Portfolio
            </button>
          </div>
        </div>

        <div className="border border-orange-500 p-8">
          <h3 className="text-xl font-bold text-orange-500 mb-4">
            Activity Log
          </h3>
          <div className="h-64 overflow-auto bg-white border border-orange-200 p-4 space-y-2 text-sm">
            {logs.length === 0 ? (
              <p className="text-gray-500">No activity yet.</p>
            ) : (
              logs.map((log, index) => <p key={index}>{log}</p>)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;