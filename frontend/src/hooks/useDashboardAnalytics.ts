import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useMemo } from 'react';
import { startOfDay, endOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays, subMonths, subYears } from 'date-fns';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});
interface ApiResult {
  source: string;
  data: any[];
}
interface KpiData {
  faturamento_total: number;
  total_de_vendas: number;
  ticket_medio: number;
  faturamento_total_previous?: number;
  total_de_vendas_previous?: number;
  ticket_medio_previous?: number;
  clientes_ativos?: number;
  clientes_ativos_previous?: number;
}
interface ChartDataItem {
  [key: string]: any;
}
interface MonthlyRevenueItem {
  mes: string;
  tipo_loja: string;
  faturamento_total: number;
}
interface PivotedData {
  mes: string;
  [key: string]: string | number;
}
interface FilterItem { 
  id: number; 
  name: string; 
}
type SubBrandFilter = number | 'total';
type PeriodFilter = 'day' | 'month' | 'quarter' | 'year';

// Função para calcular início e fim do trimestre
const getQuarterRange = (date: Date) => {
  const quarter = Math.floor(date.getMonth() / 3);
  const start = new Date(date.getFullYear(), quarter * 3, 1);
  const end = new Date(date.getFullYear(), quarter * 3 + 3, 0, 23, 59, 59, 999);
  return { start, end };
};

// --- FUNÇÃO HELPER DE DATA ---
const getDateRange = (period: PeriodFilter | string) => {
  const now = new Date();
  let start: Date, end: Date;
  switch (period) {
    case 'day':
      start = startOfDay(now);
      end = endOfDay(now);
      break;
    case 'month':
      start = startOfMonth(now);
      end = endOfMonth(now);
      break;
    case 'quarter':
      const quarterRange = getQuarterRange(now);
      start = quarterRange.start;
      end = quarterRange.end;
      break;
    case 'year':
    default:
      start = startOfYear(now);
      end = endOfYear(now);
      break;
  }
  return { start: start.toISOString(), end: end.toISOString() };
};

// Função para calcular o período anterior
const getPreviousPeriodRange = (period: PeriodFilter | string) => {
  const now = new Date();
  let start: Date, end: Date;
  switch (period) {
    case 'day':
      const yesterday = subDays(now, 1);
      start = startOfDay(yesterday);
      end = endOfDay(yesterday);
      break;
    case 'month':
      const lastMonth = subMonths(now, 1);
      start = startOfMonth(lastMonth);
      end = endOfMonth(lastMonth);
      break;
    case 'quarter':
      // Para trimestre, subtrai 3 meses
      const lastQuarter = subMonths(now, 3);
      const quarterRange = getQuarterRange(lastQuarter);
      start = quarterRange.start;
      end = quarterRange.end;
      break;
    case 'year':
    default:
      const lastYear = subYears(now, 1);
      start = startOfYear(lastYear);
      end = endOfYear(lastYear);
      break;
  }
  return { start: start.toISOString(), end: end.toISOString() };
};

// --- FUNÇÃO HELPER DE PIVOT ---
const pivotData = (data: MonthlyRevenueItem[] | undefined): { pivotedData: PivotedData[], metricKeys: string[] } => {
  if (!data) return { pivotedData: [], metricKeys: [] };
  const tipoSet = new Set<string>();
  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    tipoSet.add(item.tipo_loja);
  }
  const metricKeys: string[] = [];
  tipoSet.forEach((tipo) => {
    metricKeys.push(tipo);
  });
  
  const groupedByMes: Record<string, any> = {};
  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    const mes = item.mes;
    const tipo_loja = item.tipo_loja;
    const faturamento_total = item.faturamento_total;
    if (!groupedByMes[mes]) {
      groupedByMes[mes] = { mes };
    }
    groupedByMes[mes][tipo_loja] = faturamento_total;
  }
  const pivotedData = Object.values(groupedByMes) as PivotedData[];
  return { pivotedData, metricKeys };
};

// --- HOOK 0: Buscar Filtros (Sub-Brands) ---
export const useFetchSubBrands = () => {
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<FilterItem[]> => {
    const response = await apiClient.get<ApiResult>(`/api/filters/sub_brands`, { signal });
    const subBrands = response.data.data || [];
    // Deduplica por ID para garantir que não há duplicatas
    const uniqueSubBrands = Array.from(
      new Map(subBrands.map((s: FilterItem) => [s.id, s])).values()
    );
    return uniqueSubBrands;
  };
  return useQuery<FilterItem[], Error>({ 
    queryKey: ['subBrandsList'], 
    queryFn: fetcher as any,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
    retryDelay: 1000,
  });
};

// --- HOOK 1: KPIs Principais ---
export const useDashboardKPIs = (period: PeriodFilter, subBrandId: SubBrandFilter) => {
  const dateRange = getDateRange(period);
  const previousDateRange = getPreviousPeriodRange(period);
  
  const filters: any = { dateRange: dateRange };
  const previousFilters: any = { dateRange: previousDateRange };
  
  if (subBrandId !== 'total') {
    filters.sub_brand_id = subBrandId;
    previousFilters.sub_brand_id = subBrandId;
  }
  
  const queryRequest = {
    report_name: "kpi_summary",
    metrics: ["faturamento_total", "total_de_vendas", "ticket_medio"],
    dimensions: [],
    filters: filters,
  };
  
  const previousQueryRequest = {
    report_name: "kpi_summary",
    metrics: ["faturamento_total", "total_de_vendas", "ticket_medio"],
    dimensions: [],
    filters: previousFilters,
  };
  
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<KpiData> => {
    // Busca dados do período atual e anterior em paralelo
    const [currentResponse, previousResponse] = await Promise.all([
      apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal }),
      apiClient.post<ApiResult>(`/api/query`, previousQueryRequest, { signal }),
    ]);
    
    const currentData = currentResponse.data.data[0] || { faturamento_total: 0, total_de_vendas: 0, ticket_medio: 0 };
    const previousData = previousResponse.data.data[0] || { faturamento_total: 0, total_de_vendas: 0, ticket_medio: 0 };
    
    return {
      ...currentData,
      faturamento_total_previous: previousData.faturamento_total,
      total_de_vendas_previous: previousData.total_de_vendas,
      ticket_medio_previous: previousData.ticket_medio,
    };
  };
  
  return useQuery<KpiData, Error>({
    queryKey: ['dashboardKPIs', period, subBrandId], 
    queryFn: fetcher as any,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchInterval: 30000,
      retry: 2,
      retryDelay: 1000,
  });
};

// --- HOOK 2: Faturamento por Hora ---
export const useRevenueByHour = (period: PeriodFilter, subBrandId: SubBrandFilter) => {
  const filters: any = { dateRange: getDateRange(period) }; 
  if (subBrandId !== 'total') {
    filters.sub_brand_id = subBrandId;
  }
  
  const queryRequest = {
    report_name: "kpi_summary",
    metrics: ["faturamento_total"],
    dimensions: ["hora"],
    filters: filters, 
    order_by: { hora: "asc" },
  };
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<ChartDataItem[]> => {
    const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
    const dataMap = new Map<string, number>();
    
    // Mapeia os dados recebidos
    for (let i = 0; i < response.data.data.length; i++) {
      const item = response.data.data[i];
      const hour = new Date(item.hora).getHours();
      const hourKey = hour.toString().padStart(2, '0') + ':00';
      dataMap.set(hourKey, item.faturamento_total || 0);
    }
    
    // Preenche todas as 24 horas
    const allHours: ChartDataItem[] = [];
    for (let i = 0; i < 24; i++) {
      const hourKey = i.toString().padStart(2, '0') + ':00';
      allHours.push({
        hora: hourKey,
        faturamento_total: dataMap.get(hourKey) || 0,
      });
    }
    
    return allHours;
  };
  return useQuery<ChartDataItem[], Error>({
    queryKey: ['dashboardRevenueByHour', period, subBrandId], 
    queryFn: fetcher as any,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchInterval: 30000,
      retry: 2,
      retryDelay: 1000,
  });
};

// --- HOOK 3: Vendas por Canal ---
export const useSalesByChannel = (period: PeriodFilter, subBrandId: SubBrandFilter) => {
  const filters: any = { dateRange: getDateRange(period) };
  if (subBrandId !== 'total') {
    filters.sub_brand_id = subBrandId;
  }
  const queryRequest = {
    report_name: "kpi_summary",
    metrics: ["total_de_vendas"],
    dimensions: ["canal"],
    filters: filters, 
    order_by: { total_de_vendas: "desc" },
  };
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<ChartDataItem[]> => {
    const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
    return response.data.data;
  };
  return useQuery<ChartDataItem[], Error>({
    queryKey: ['dashboardSalesByChannel', period, subBrandId], 
    queryFn: fetcher as any,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchInterval: 30000,
      retry: 2,
      retryDelay: 1000,
  });
};

// --- HOOK 4: Faturamento Mensal por Tipo de Loja ---
export const useMonthlyRevenueBySubBrand = (subBrandId: SubBrandFilter) => {
  const filters: any = {}; 
  if (subBrandId !== 'total') {
    filters.sub_brand_id = subBrandId;
  }
  const queryRequest = {
    report_name: "kpi_summary",
    metrics: ["faturamento_total"],
    dimensions: ["mes", "tipo_loja"],
    filters: filters, 
    order_by: { mes: "asc" },
    limit: 1000,
  };
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<MonthlyRevenueItem[]> => {
    const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
    return response.data.data;
  };
  
  const { data: rawData, isLoading, isError } = useQuery<MonthlyRevenueItem[], Error>({
    queryKey: ['dashboardMonthlyRevenue', subBrandId], 
    queryFn: fetcher as any,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: false,
    retry: 2,
    retryDelay: 1000,
  });

  const { pivotedData, metricKeys } = useMemo(() => pivotData(rawData), [rawData]);
  return { data: pivotedData, keys: metricKeys, isLoading, isError };
};

// --- HOOK 5: Top 10 Produtos ---
export const useTopProducts = (period: PeriodFilter, subBrandId: SubBrandFilter) => {
  const filters: any = { dateRange: getDateRange(period) }; 
  if (subBrandId !== 'total') {
    filters.sub_brand_id = subBrandId;
  }
  const queryRequest = {
    report_name: "product_performance", 
    metrics: ["faturamento_produto"], 
    dimensions: ["product_name"],
    filters: filters, 
    order_by: { "faturamento_produto": "desc" },
    limit: 10,
  };
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<ChartDataItem[]> => {
    const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
    return response.data.data;
  };
  return useQuery<ChartDataItem[], Error>({
    queryKey: ['dashboardTopProducts', period, subBrandId], 
    queryFn: fetcher as any,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchInterval: 30000,
      retry: 2,
      retryDelay: 1000,
  });
};

// --- HOOK 6: Performance por Loja ---
export const useStorePerformance = (period: PeriodFilter, subBrandId: SubBrandFilter) => {
  const filters: any = { dateRange: getDateRange(period) }; 
  
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<ChartDataItem[]> => {
    if (subBrandId === 'total') {
      // CASO 1: "Todas as Lojas" - Mostra melhor e pior de CADA tipo de loja
      // Busca lojas com tipo_loja para poder agrupar
      const queryRequest = {
        report_name: "kpi_summary", 
        metrics: ["faturamento_total"],
        dimensions: ["loja", "tipo_loja"], // Inclui tipo_loja para poder agrupar
        filters: filters, 
        order_by: { "faturamento_total": "desc" },
        limit: 1000,
      };
      
      const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
      const allStores = response.data.data || [];
      
      if (allStores.length === 0) {
        return [];
      }
      
      // Agrupa lojas por tipo_loja
      const storesByType: Record<string, ChartDataItem[]> = {};
      allStores.forEach((store: ChartDataItem) => {
        const tipoLoja = store.tipo_loja || 'Outros';
        if (!storesByType[tipoLoja]) {
          storesByType[tipoLoja] = [];
        }
        storesByType[tipoLoja].push(store);
      });
      
      // Para cada tipo, pega melhor (primeira) e pior (última) e agrupa por tipo
      const result: ChartDataItem[] = [];
      Object.keys(storesByType).forEach((tipoLoja) => {
        const stores = storesByType[tipoLoja];
        // Ordena lojas do tipo por faturamento (já deve vir ordenado, mas garantindo)
        stores.sort((a, b) => b.faturamento_total - a.faturamento_total);
        
        if (stores.length > 0) {
          // Melhor loja do tipo primeiro
          result.push(stores[0]);
          
          // Pior loja do tipo logo depois, só adiciona se for diferente da melhor
          if (stores.length > 1 && stores[stores.length - 1].loja !== stores[0].loja) {
            result.push(stores[stores.length - 1]);
          }
        }
      });
      
      // NÃO ordena por faturamento - mantém agrupado por tipo (melhor e pior de cada tipo juntos)
      return result;
    } else {
      // CASO 2: Tipo específico selecionado - Mostra TODAS as lojas daquele tipo
      const queryRequest = {
        report_name: "kpi_summary", 
        metrics: ["faturamento_total"],
        dimensions: ["loja"],
        filters: { ...filters, sub_brand_id: subBrandId },
        order_by: { "faturamento_total": "desc" },
        limit: 1000,
      };
      
      const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
      // Retorna todas as lojas do tipo selecionado, ordenadas por faturamento
      return response.data.data || [];
    }
  };
  
  return useQuery<ChartDataItem[], Error>({
    queryKey: ['dashboardStorePerformance', period, subBrandId], 
    queryFn: fetcher as any,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchInterval: 30000,
      retry: 2,
      retryDelay: 1000,
  });
};

export const useTopChannels = (period: PeriodFilter, subBrandId: SubBrandFilter) => {
  const filters: any = { dateRange: getDateRange(period) };
  if (subBrandId !== 'total') {
    filters.sub_brand_id = subBrandId;
  }
  const queryRequest = {
    report_name: "kpi_summary",
    metrics: ["faturamento_total"],
    dimensions: ["canal"],
    filters: filters,
    order_by: { faturamento_total: "desc" },
    limit: 10,
  };
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<ChartDataItem[]> => {
    const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
    return response.data.data;
  };
  return useQuery<ChartDataItem[], Error>({
    queryKey: ['dashboardTopChannels', period, subBrandId],
    queryFn: fetcher as any,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchInterval: 30000,
      retry: 2,
      retryDelay: 1000,
  });
};

export const useRecentSales = (limit: number = 10) => {
  const endDate = new Date();
  const startDate = subDays(endDate, 7);
  const filters: any = {
    dateRange: {
      start: startDate.toISOString(),
      end: endDate.toISOString(),
    },
  };
  const queryRequest = {
    report_name: "kpi_summary",
    metrics: ["faturamento_total", "total_de_vendas"],
    dimensions: ["loja", "canal"],
    filters: filters,
    order_by: { faturamento_total: "desc" },
    limit: limit,
  };
  const fetcher = async ({ signal }: { signal?: AbortSignal }): Promise<any[]> => {
    const response = await apiClient.post<ApiResult>(`/api/query`, queryRequest, { signal });
    return response.data.data.map((item: any, index: number) => ({
      id: index + 1,
      product_name: `Venda #${index + 1}`,
      store_name: item.loja || 'N/A',
      channel_name: item.canal || 'N/A',
      total_amount: item.faturamento_total || 0,
      created_at: new Date().toISOString(),
      quantity: item.total_de_vendas || 0,
    }));
  };
  return useQuery<any[], Error>({
    queryKey: ['dashboardRecentSales', limit],
    queryFn: fetcher as any,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: 2,
    retryDelay: 1000,
  });
};