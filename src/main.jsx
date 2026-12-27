import React from "react";
import ReactDOM from "react-dom/client";
import { initializeSupabase } from "./services/supabase.js";
import App from "./App";

import "./styles/tokens.css";
import "./index.css";
import "./App.css";

/**
 * Initializes and registers the singleton Supabase client before mounting React.
 * @param {{ renderApp?: () => void, initializer?: () => unknown, onError?: (error: unknown) => void }} [options]
 */
export function bootstrapApp({
  renderApp,
  initializer = initializeSupabase,
  onError = (error) => {
    console.error("[PlacementPilot] Supabase initialization failed:", error);
  },
} = {}) {
  try {
    initializer();
  } catch (error) {
    onError(error);
  }

  if (typeof renderApp === "function") {
    renderApp();
    return;
  }

  const rootElement = document.getElementById("root");
  if (!rootElement) {
    throw new Error("Root element #root not found.");
  }

  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

if (typeof document !== "undefined" && document.getElementById("root")) {
  bootstrapApp();
}
