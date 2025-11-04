// Serviço para comunicação com API de gráficos salvos

import axios from "axios";
import { SavedChart, SavedChartConfig } from "../types/chart";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// Interfaces de resposta da API (backend retorna com campos diferentes)
interface ApiChartResponse {
  id: number;
  title: string;
  description?: string | null;
  config: SavedChartConfig;
  created_at: string; // ISO string
  updated_at: string; // ISO string
}

/**
 * Converte resposta da API para formato do frontend
 */
const mapApiResponseToChart = (apiChart: ApiChartResponse): SavedChart => {
  return {
    id: apiChart.id.toString(),
    title: apiChart.title,
    description: apiChart.description || undefined,
    config: apiChart.config,
    createdAt: apiChart.created_at,
    updatedAt: apiChart.updated_at,
  };
};

/**
 * Busca todos os gráficos salvos
 */
export const fetchAllCharts = async (): Promise<SavedChart[]> => {
  try {
    const response = await axios.get<ApiChartResponse[]>(`${API_URL}/api/charts`);
    return response.data.map(mapApiResponseToChart);
  } catch (error) {
    console.error("Erro ao buscar gráficos:", error);
    throw new Error("Não foi possível buscar os gráficos salvos.");
  }
};

/**
 * Busca um gráfico por ID
 */
export const fetchChartById = async (id: string): Promise<SavedChart | null> => {
  try {
    const response = await axios.get<ApiChartResponse>(`${API_URL}/api/charts/${id}`);
    return mapApiResponseToChart(response.data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    console.error("Erro ao buscar gráfico:", error);
    throw new Error("Não foi possível buscar o gráfico.");
  }
};

/**
 * Salva um novo gráfico
 */
export const createChart = async (
  chart: Omit<SavedChart, "id" | "createdAt" | "updatedAt">
): Promise<SavedChart> => {
  try {
    const response = await axios.post<ApiChartResponse>(`${API_URL}/api/charts`, {
      title: chart.title,
      description: chart.description,
      config: chart.config,
    });
    return mapApiResponseToChart(response.data);
  } catch (error) {
    console.error("Erro ao salvar gráfico:", error);
    throw new Error("Não foi possível salvar o gráfico.");
  }
};

/**
 * Atualiza um gráfico existente
 */
export const updateChartById = async (
  id: string,
  updates: Partial<Omit<SavedChart, "id" | "createdAt">>
): Promise<SavedChart> => {
  try {
    const payload: any = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.config !== undefined) payload.config = updates.config;

    const response = await axios.put<ApiChartResponse>(`${API_URL}/api/charts/${id}`, payload);
    return mapApiResponseToChart(response.data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      throw new Error("Gráfico não encontrado.");
    }
    console.error("Erro ao atualizar gráfico:", error);
    throw new Error("Não foi possível atualizar o gráfico.");
  }
};

/**
 * Deleta um gráfico
 */
export const deleteChartById = async (id: string): Promise<boolean> => {
  try {
    await axios.delete(`${API_URL}/api/charts/${id}`);
    return true;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return false;
    }
    console.error("Erro ao deletar gráfico:", error);
    throw new Error("Não foi possível deletar o gráfico.");
  }
};

