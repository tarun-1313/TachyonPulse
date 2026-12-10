import { useCallback, useEffect, useState } from "react";
import { fetchBackendHealth } from "../services/api";

/**
 * Tracks live connection status to the TachyonPulse FastAPI backend.
 * Gracefully enters a disconnected state when the backend is unreachable.
 */
export function useBackendHealth() {
  const [status, setStatus] = useState("checking"); // 'checking' | 'connected' | 'disconnected'
  const [healthData, setHealthData] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const checkHealth = useCallback(async () => {
    setStatus("checking");
    try {
      const data = await fetchBackendHealth();
      setHealthData(data);
      setErrorMessage("");
      setStatus("connected");
    } catch (err) {
      setHealthData(null);
      setErrorMessage(
        err?.message || "Unable to reach TachyonPulse backend API."
      );
      setStatus("disconnected");
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const intervalId = setInterval(checkHealth, 30000);
    return () => clearInterval(intervalId);
  }, [checkHealth]);

  return {
    status,
    healthData,
    errorMessage,
    refresh: checkHealth,
  };
}
