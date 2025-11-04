import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import { BrowserRouter } from "react-router-dom";
// 1. Importar QueryClient
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns as AdapterDateFnsV3 } from "@mui/x-date-pickers/AdapterDateFnsV3";
import { DashboardProvider } from "./contexts/DashboardContext";

// 2. Configurar o cliente
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // <-- AQUI ESTÁ A MÁGICA
      staleTime: 1000 * 60 * 5, // Cache de 5 minutos
    },
  },
});
// ---------------------------------

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <LocalizationProvider dateAdapter={AdapterDateFnsV3}>
          <DashboardProvider>
            <App />
          </DashboardProvider>
        </LocalizationProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
