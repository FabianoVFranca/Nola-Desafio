// Tipos para gráficos salvos

export interface SavedChartConfig {
  report_name: string;
  metrics: string[];
  dimensions: string[];
  filters: {
    dateRange?: {
      start: string;
      end: string;
    };
    channel_id?: number[];
    store_id?: number[];
    sub_brand_id?: number;
  };
  chartType: "bar" | "line" | "pie" | "horizontalBar" | "stackedBar" | "area";
  order_by?: Record<string, string>;
  limit?: number;
}

export interface SavedChart {
  id: string;
  title: string;
  description?: string;
  createdAt: string; // ISO date string
  updatedAt?: string; // ISO date string
  config: SavedChartConfig;
}

