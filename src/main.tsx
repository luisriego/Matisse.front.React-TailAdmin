import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./queryClient";
import { clearSetupUnitBypass } from "./utils/jwtResidentialUnit";
import {
  clearLocalBusinessSetupComplete,
  isSetupApiWhitelistPath,
  pathnameFromFetchInput,
  tryHandle403SetupRequired,
} from "./utils/setupApi";
import "./index.css";
import "./styles/index.scss";
import "swiper/swiper-bundle.css";
import "flatpickr/dist/flatpickr.css";
import App from "./App.tsx";
import { AppWrapper } from "./components/common/PageMeta.tsx";
import { ThemeProvider } from "./context/ThemeContext.tsx";

// Limpiar bypass residual de versiones anteriores (usaba localStorage)
localStorage.removeItem("setup.unitJustAssigned");

const originalFetch = window.fetch;
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const response = await originalFetch(input, init);

  if (import.meta.env.MODE !== "test" && response.status === 403) {
    const pathname = pathnameFromFetchInput(input);
    if (
      pathname !== null &&
      !isSetupApiWhitelistPath(pathname)
    ) {
      void tryHandle403SetupRequired(response);
    }
  }

  if (response.status === 401) {
    localStorage.removeItem("token");
    clearSetupUnitBypass();
    clearLocalBusinessSetupComplete();
    window.location.href = "/signin";
  }
  return response;
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AppWrapper>
          <App />
        </AppWrapper>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
