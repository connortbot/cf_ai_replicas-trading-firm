import { useState, useEffect } from "react";
import { TradingFirmState } from "../../lib/types";

interface UseFirmStateReturn {
  state: TradingFirmState | null;
  isLoading: boolean;
  error: string | null;
  isConnected: boolean;
  lastUpdate: Date | null;
}

// LOL basically just recreated react query lmao
export function useFirmState(firmId: string): UseFirmStateReturn {
  const [state, setState] = useState<TradingFirmState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    if (!firmId.trim()) {
      setState(null);
      setIsConnected(false);
      setError(null);
      setLastUpdate(null);
      return;
    }

    const fetchState = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const res = await fetch(`/api/firm/${firmId}/state`);
        if (!res.ok) {
          throw new Error(`Failed to fetch state: ${res.status} ${res.statusText}`);
        }
        
        const data = await res.json();
        setState(data.state);
        setIsConnected(true);
        setLastUpdate(new Date());
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        setError(errorMessage);
        setIsConnected(false);
        setState(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchState();

    const interval = setInterval(fetchState, 1000);

    return () => clearInterval(interval);
  }, [firmId]);

  return {
    state,
    isLoading,
    error,
    isConnected,
    lastUpdate,
  };
}