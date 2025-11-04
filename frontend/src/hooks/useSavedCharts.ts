// Hook para gerenciar gráficos salvos
// Usa API backend (com fallback para localStorage se API falhar)

import { useState, useEffect, useCallback } from "react";
import {
  SavedChart,
} from "../types/chart";
import * as chartApiService from "../services/chartApiService";
import * as chartStorage from "../utils/chartStorage";

export const useSavedCharts = () => {
  const [charts, setCharts] = useState<SavedChart[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usingApi, setUsingApi] = useState(true); // Flag para saber se está usando API

  // Carrega gráficos da API (com fallback para localStorage)
  const loadCharts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Tenta API primeiro
      try {
        const savedCharts = await chartApiService.fetchAllCharts();
        setCharts(savedCharts);
        setUsingApi(true);
      } catch (apiError) {
        // Fallback para localStorage se API falhar
        console.warn("API não disponível, usando localStorage:", apiError);
        const savedCharts = chartStorage.getSavedCharts();
        setCharts(savedCharts);
        setUsingApi(false);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao carregar gráficos";
      setError(message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Carrega na inicialização
  useEffect(() => {
    loadCharts();
  }, [loadCharts]);

  // Salva um novo gráfico
  const saveNewChart = useCallback(
    async (chart: Omit<SavedChart, "id" | "createdAt" | "updatedAt">) => {
      try {
        setError(null);
        let newChart: SavedChart;
        
        if (usingApi) {
          try {
            newChart = await chartApiService.createChart(chart);
            setUsingApi(true);
          } catch (apiError) {
            // Fallback para localStorage
            console.warn("API não disponível, salvando em localStorage:", apiError);
            newChart = chartStorage.saveChart(chart);
            setUsingApi(false);
          }
        } else {
          newChart = chartStorage.saveChart(chart);
        }
        
        setCharts((prev) => [newChart, ...prev]); // Adiciona no início
        return newChart;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erro ao salvar gráfico";
        setError(message);
        throw err;
      }
    },
    [usingApi]
  );

  // Atualiza um gráfico existente
  const updateExistingChart = useCallback(
    async (id: string, updates: Partial<Omit<SavedChart, "id" | "createdAt">>) => {
      try {
        setError(null);
        let updated: SavedChart | null = null;
        
        if (usingApi) {
          try {
            updated = await chartApiService.updateChartById(id, updates);
            setUsingApi(true);
          } catch (apiError) {
            // Fallback para localStorage
            console.warn("API não disponível, atualizando em localStorage:", apiError);
            updated = chartStorage.updateChart(id, updates);
            setUsingApi(false);
          }
        } else {
          updated = chartStorage.updateChart(id, updates);
        }
        
        if (updated) {
          setCharts((prev) =>
            prev.map((c) => (c.id === id ? updated! : c)).sort((a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            )
          );
        }
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erro ao atualizar gráfico";
        setError(message);
        throw err;
      }
    },
    [usingApi]
  );

  // Remove um gráfico
  const removeChart = useCallback(async (id: string) => {
    try {
      setError(null);
      let success = false;
      
      if (usingApi) {
        try {
          success = await chartApiService.deleteChartById(id);
          setUsingApi(true);
        } catch (apiError) {
          // Fallback para localStorage
          console.warn("API não disponível, deletando de localStorage:", apiError);
          success = chartStorage.deleteChart(id);
          setUsingApi(false);
        }
      } else {
        success = chartStorage.deleteChart(id);
      }
      
      if (success) {
        setCharts((prev) => prev.filter((c) => c.id !== id));
      }
      return success;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao deletar gráfico";
      setError(message);
      throw err;
    }
  }, [usingApi]);

  // Obtém um gráfico por ID
  const getChart = useCallback(async (id: string) => {
    if (usingApi) {
      try {
        return await chartApiService.fetchChartById(id);
      } catch (apiError) {
        console.warn("API não disponível, buscando de localStorage:", apiError);
        return chartStorage.getChartById(id);
      }
    }
    return chartStorage.getChartById(id);
  }, [usingApi]);

  return {
    charts,
    loading,
    error,
    saveChart: saveNewChart,
    updateChart: updateExistingChart,
    deleteChart: removeChart,
    getChart,
    reloadCharts: loadCharts,
  };
};

