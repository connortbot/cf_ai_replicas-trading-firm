import { useState } from "react";

function App() {
  const [firmId, setFirmId] = useState("");
  const [apiStatus, setApiStatus] = useState("unknown");

  return (
    <div className="min-h-screen bg-white text-black p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center border border-orange-500 p-8">
          <h1 className="text-5xl font-bold text-orange-500 mb-4">
            Replicas Trading Firm
          </h1>
          <p className="text-xl text-black">
            AI-Powered Trading Simulation
          </p>
        </div>
        
        <div className="border border-orange-500 p-8">
          <h2 className="text-2xl font-bold text-orange-500 mb-6">
            Create Your Trading Firm
          </h2>
          <div className="space-y-4">
            <input
              type="text"
              value={firmId}
              onChange={(e) => setFirmId(e.target.value)}
              placeholder="Enter your firm ID"
              className="w-full p-4 bg-white border border-orange-500 text-black placeholder-gray-400 focus:border-orange-600 focus:outline-none"
            />
            <button
              onClick={() => {
                if (firmId.trim()) {
                  console.log(`Creating firm: ${firmId}`);
                }
              }}
              disabled={!firmId.trim()}
              className="w-full p-4 bg-orange-500 text-white font-bold border border-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Initialize Firm
            </button>
          </div>
        </div>

        <div className="border border-orange-500 p-8">
          <h3 className="text-xl font-bold text-orange-500 mb-4">
            System Status
          </h3>
          <div className="space-y-4">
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
            <p className="text-black">
              Trading system powered by Cloudflare Workers + AI Agents
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;