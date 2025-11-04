// Utilitário para gerenciar gráficos salvos no localStorage

import { SavedChart } from "../types/chart";

const STORAGE_KEY = "nola_saved_charts";

/**
 * Obtém todos os gráficos salvos
 */
export const getSavedCharts = (): SavedChart[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    const charts = JSON.parse(stored) as SavedChart[];
    // Ordena por data de criação (mais recentes primeiro)
    return charts.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error) {
    console.error("Erro ao ler gráficos salvos:", error);
    return [];
  }
};

/**
 * Salva um novo gráfico
 */
export const saveChart = (chart: Omit<SavedChart, "id" | "createdAt" | "updatedAt">): SavedChart => {
  try {
    const charts = getSavedCharts();
    
    const newChart: SavedChart = {
      ...chart,
      id: `chart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
    };
    
    charts.push(newChart);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(charts));
    
    return newChart;
  } catch (error) {
    console.error("Erro ao salvar gráfico:", error);
    throw new Error("Não foi possível salvar o gráfico. O localStorage pode estar cheio.");
  }
};

/**
 * Atualiza um gráfico existente
 */
export const updateChart = (id: string, updates: Partial<Omit<SavedChart, "id" | "createdAt">>): SavedChart | null => {
  try {
    const charts = getSavedCharts();
    const index = charts.findIndex((c) => c.id === id);
    
    if (index === -1) return null;
    
    charts[index] = {
      ...charts[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(charts));
    return charts[index];
  } catch (error) {
    console.error("Erro ao atualizar gráfico:", error);
    throw new Error("Não foi possível atualizar o gráfico.");
  }
};

/**
 * Remove um gráfico
 */
export const deleteChart = (id: string): boolean => {
  try {
    const charts = getSavedCharts();
    const filtered = charts.filter((c) => c.id !== id);
    
    if (filtered.length === charts.length) return false; // Não encontrado
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch (error) {
    console.error("Erro ao deletar gráfico:", error);
    throw new Error("Não foi possível deletar o gráfico.");
  }
};

/**
 * Obtém um gráfico específico por ID
 */
export const getChartById = (id: string): SavedChart | null => {
  const charts = getSavedCharts();
  return charts.find((c) => c.id === id) || null;
};

/**
 * Limpa todos os gráficos salvos (útil para testes ou reset)
 */
export const clearAllCharts = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Erro ao limpar gráficos:", error);
  }
};

