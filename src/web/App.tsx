import { useState } from "react";
import "./App.css";

function App() {
  const [firmId, setFirmId] = useState("");
  const [apiStatus, setApiStatus] = useState("unknown");

  return (
    <>
      <div className="header">
        <h1>Replicas Trading Firm</h1>
        <p>AI-Powered Trading Simulation</p>
      </div>
      
      <div className="card">
        <h2>Create Your Trading Firm</h2>
        <input
          type="text"
          value={firmId}
          onChange={(e) => setFirmId(e.target.value)}
          placeholder="Enter your firm ID"
          className="firm-input"
        />
        <button
          onClick={() => {
            if (firmId.trim()) {
              console.log(`Creating firm: ${firmId}`);
              // TODO: Initialize trading firm with AI agents
            }
          }}
          disabled={!firmId.trim()}
          className="create-firm-btn"
        >
          Initialize Firm
        </button>
      </div>

      <div className="card">
        <h3>System Status</h3>
        <button
          onClick={() => {
            fetch("/api/")
              .then((res) => res.json() as Promise<{ name: string }>)
              .then((data) => setApiStatus(data.name));
          }}
          aria-label="check api status"
        >
          API Status: {apiStatus}
        </button>
        <p>
          Trading system powered by Cloudflare Workers + AI Agents
        </p>
      </div>
    </>
  );
}

export default App;