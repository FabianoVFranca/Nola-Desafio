import React, { useState, useEffect, useReducer } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios, { AxiosError } from "axios";
import {
  Box,
  Typography,
  Button,
  FormGroup,
  FormControlLabel,
  Checkbox,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Paper,
  FormLabel,
  Grid,
  OutlinedInput,
  Chip,
  SelectChangeEvent,
  Alert,
  Snackbar,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Divider,
  Tabs,
  Tab,
  Menu,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import InfoIcon from "@mui/icons-material/Info";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import ImageIcon from "@mui/icons-material/Image";
import CodeIcon from "@mui/icons-material/Code";
import TableChartIcon from "@mui/icons-material/TableChart";
import DataObjectIcon from "@mui/icons-material/DataObject";
import DynamicChart from "../components/DynamicChart";
import {
  exportChartAsPNG,
  exportChartAsPDF,
  exportChartAsSVG,
  exportChartDataAsCSV,
  exportChartDataAsJSON,
} from "../utils/chartExport";
import SaveChartDialog from "../components/SaveChartDialog";
import { useQuery } from "@tanstack/react-query";
import { useSavedCharts } from "../hooks/useSavedCharts";
import { SavedChartConfig } from "../types/chart";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { startOfMonth, endOfMonth, subMonths, subDays } from "date-fns";
import { palette } from "../theme/colorPalette";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
interface FilterItem {
  id: number;
  name: string;
}

interface DateRange {
  start: string;
  end: string;
}

interface QueryState {
  report_name: string;
  metrics: string[];
  dimensions: string[];
  filters: {
    dateRange: DateRange;
    channel_id?: number[];
    store_id?: number[];
    sub_brand_id?: number[];
  };
  order_by: Record<string, string>;
  limit: number;
  chartName?: string;
  chartType?: "bar" | "line" | "pie" | "horizontalBar" | "stackedBar" | "area";
  comparisonMode?: "none" | "stores" | "periods";
  comparisonStores?: {
    store1: number[];
    store2: number[];
  };
  comparisonPeriods?: {
    period1: DateRange;
    period2: DateRange;
  };
}

interface ReducerAction {
  type:
    | "TOGGLE_METRIC"
    | "SET_DIMENSION"
    | "SET_FILTER"
    | "SET_REPORT_NAME"
    | "SET_CHART_NAME"
    | "SET_CHART_TYPE"
    | "SET_COMPARISON_MODE"
    | "SET_COMPARISON_STORES"
    | "SET_COMPARISON_PERIODS";
  payload: any;
}

interface ApiResponse {
  source: string;
  data: Record<string, any>[];
}

const reportOptions = {
  kpi_summary: {
    metrics: [
      {
        label: "Faturamento (R$)",
        value: "faturamento_total",
        description: "Soma do valor total de vendas",
      },
      {
        label: "Total de Vendas",
        value: "total_de_vendas",
        description: "Quantidade de vendas realizadas",
      },
      {
        label: "Ticket Médio",
        value: "ticket_medio",
        description: "Valor médio por venda",
      },
      {
        label: "Tempo Médio de Preparo",
        value: "tempo_medio_preparo_s",
        description: "Tempo médio de preparo em segundos",
      },
      {
        label: "Tempo Médio de Entrega",
        value: "tempo_medio_entrega_s",
        description: "Tempo médio de entrega em segundos",
      },
    ],
    dimensions: [
      {
        label: "Canal",
        value: "canal",
        description: "Balcão, iFood, Rappi...",
      },
      { label: "Loja", value: "loja", description: "Centro SP, Pinheiros..." },
      { label: "Hora", value: "hora", description: "Agrupa por hora do dia" },
    ],
  },
  product_performance: {
    metrics: [
      {
        label: "Total Vendido",
        value: "total_vendido",
        description: "Quantidade vendida",
      },
      {
        label: "Faturamento do Produto",
        value: "faturamento_produto",
        description: "Receita do produto",
      },
    ],
    dimensions: [
      {
        label: "Produto",
        value: "product_name",
        description: "Nome do produto",
      },
    ],
  },
  stock: {
    metrics: [
      {
        label: "Quantidade",
        value: "quantidade",
        description: "Quantidade total em estoque",
      },
      {
        label: "Quantidade Média",
        value: "quantidade_media",
        description: "Quantidade média de estoque",
      },
      {
        label: "Produtos com Estoque Baixo",
        value: "estoque_baixo",
        description: "Número de produtos com estoque abaixo do mínimo",
      },
      {
        label: "Total de Produtos",
        value: "total_produtos",
        description: "Quantidade total de produtos",
      },
    ],
    dimensions: [
      {
        label: "Loja",
        value: "loja",
        description: "Agrupa por loja",
      },
      {
        label: "Produto",
        value: "produto",
        description: "Agrupa por produto",
      },
      {
        label: "Tipo de Loja",
        value: "tipo_loja",
        description: "Agrupa por tipo de loja",
      },
    ],
  },
  profit_margin: {
    metrics: [
      {
        label: "Receita Total",
        value: "receita_total",
        description: "Soma da receita total",
      },
      {
        label: "CMV Total",
        value: "cmv_total",
        description: "Custo da Mercadoria Vendida",
      },
      {
        label: "Lucro Total",
        value: "lucro_total",
        description: "Lucro total (Receita - CMV)",
      },
      {
        label: "Margem Percentual",
        value: "margem_percentual",
        description: "Margem de lucro em percentual",
      },
    ],
    dimensions: [
      {
        label: "Loja",
        value: "loja",
        description: "Agrupa por loja",
      },
      {
        label: "Canal",
        value: "canal",
        description: "Agrupa por canal de venda",
      },
      {
        label: "Mês",
        value: "mes",
        description: "Agrupa por mês",
      },
      {
        label: "Dia",
        value: "dia",
        description: "Agrupa por dia",
      },
    ],
  },
};
type ReportOptionsKey = keyof typeof reportOptions;

// Helper para obter data padrão (últimos 7 dias)
const getDefaultDateRange = (): DateRange => {
  const end = new Date();
  const start = subDays(end, 7);
  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
};

const initialState: QueryState = {
  report_name: "kpi_summary",
  metrics: ["faturamento_total"],
  dimensions: ["canal"],
  filters: {
    dateRange: getDefaultDateRange(),
  },
  order_by: { faturamento_total: "desc" },
  limit: 100,
  chartType: "bar",
};

function queryReducer(state: QueryState, action: ReducerAction): QueryState {
  switch (action.type) {
    case "TOGGLE_METRIC":
      const metric = action.payload as string;
      // Se a métrica já está selecionada, remove; senão, adiciona (multi-select)
      if (state.metrics.includes(metric)) {
        // Remove a métrica
        const newMetrics: string[] = [];
        for (let i = 0; i < state.metrics.length; i++) {
          const m = state.metrics[i];
          if (m !== metric) {
            newMetrics.push(m);
          }
        }
        // Garante que pelo menos uma métrica permanece selecionada
        if (newMetrics.length === 0) {
          return state; // Mantém a seleção atual se tentar remover a última
        }
        return { ...state, metrics: newMetrics };
      }
      // Adiciona a nova métrica
      return { ...state, metrics: [...state.metrics, metric] };
    case "SET_DIMENSION":
      return { ...state, dimensions: [action.payload as string] };
    case "SET_FILTER":
      const { key, value } = action.payload as { key: string; value: any };
      return { ...state, filters: { ...state.filters, [key]: value } };
    case "SET_REPORT_NAME":
      const newReportName = action.payload as ReportOptionsKey;
      const newMetricsDefault = reportOptions[newReportName].metrics[0].value;
      const newDimDefault = reportOptions[newReportName].dimensions[0].value;
      return {
        ...initialState,
        report_name: newReportName,
        metrics: [newMetricsDefault],
        dimensions: [newDimDefault],
        order_by: { [newMetricsDefault]: "desc" },
        chartType: "bar",
      };
    case "SET_CHART_NAME":
      return { ...state, chartName: action.payload };
    case "SET_CHART_TYPE":
      return { ...state, chartType: action.payload };
    case "SET_COMPARISON_MODE":
      return { ...state, comparisonMode: action.payload };
    case "SET_COMPARISON_STORES":
      return { ...state, comparisonStores: action.payload };
    case "SET_COMPARISON_PERIODS":
      return { ...state, comparisonPeriods: action.payload };
    default:
      throw new Error(`Ação desconhecida`);
  }
}

const fetchChannels = async (): Promise<FilterItem[]> => {
  const res = await axios.get(`${API_URL}/api/filters/channels`);
  const channels = res.data.data || [];
  // Deduplica por ID para garantir que não há duplicatas
  const uniqueChannels = Array.from(
    new Map(channels.map((c: FilterItem) => [c.id, c])).values()
  );
  return uniqueChannels;
};
const fetchStores = async (subBrandIds?: number[]): Promise<FilterItem[]> => {
  // Se há tipos de loja selecionados, busca apenas lojas desses tipos
  if (subBrandIds && subBrandIds.length > 0) {
    // Para múltiplos tipos, faz múltiplas requisições e combina
    const promises: Promise<any>[] = [];
    for (let i = 0; i < subBrandIds.length; i++) {
      const id = subBrandIds[i];
      promises.push(
        axios.get(`${API_URL}/api/filters/stores?sub_brand_id=${id}`)
      );
    }
    const responses = await Promise.all(promises);
    const allStores: FilterItem[] = [];
    for (let i = 0; i < responses.length; i++) {
      const res = responses[i];
      const stores = res.data.data;
      for (let j = 0; j < stores.length; j++) {
        allStores.push(stores[j]);
      }
    }
    const storeMap = new Map<number, FilterItem>();
    for (let i = 0; i < allStores.length; i++) {
      const s = allStores[i];
      storeMap.set(s.id, s);
    }
    const uniqueStores: FilterItem[] = [];
    storeMap.forEach((store) => {
      uniqueStores.push(store);
    });
    return uniqueStores;
  }
  const res = await axios.get(`${API_URL}/api/filters/stores`);
  return res.data.data;
};

const fetchSubBrands = async (): Promise<FilterItem[]> => {
  const res = await axios.get(`${API_URL}/api/filters/sub_brands`);
  const subBrands = res.data.data || [];
  // Deduplica por ID para garantir que não há duplicatas
  const uniqueSubBrands = Array.from(
    new Map(subBrands.map((s: FilterItem) => [s.id, s])).values()
  );
  return uniqueSubBrands;
};

function ReportBuilder() {
  const location = useLocation();
  const navigate = useNavigate();
  const { saveChart, updateChart } = useSavedCharts();

  const chartToEdit = (location.state as any)?.chartToEdit;
  const [editingChartId, setEditingChartId] = useState<string | null>(
    chartToEdit?.id || null
  );

  const getInitialState = (): QueryState => {
    if (chartToEdit && chartToEdit.config) {
      const config = chartToEdit.config;
      return {
        report_name: config.report_name,
        metrics: config.metrics,
        dimensions: config.dimensions,
        filters: {
          dateRange: config.filters.dateRange || initialState.filters.dateRange,
          channel_id: config.filters.channel_id,
          store_id: config.filters.store_id,
        },
        order_by: config.order_by || {
          [config.metrics[0] || "faturamento_total"]: "desc",
        },
        limit: config.limit || 100,
        chartName: chartToEdit.title,
        chartType: config.chartType || "bar",
      };
    }
    return initialState;
  };

  const [queryState, dispatch] = useReducer(queryReducer, getInitialState());

  const { data: allChannels = [] } = useQuery<FilterItem[], Error>({
    queryKey: ["channels"],
    queryFn: fetchChannels,
  });
  const { data: allSubBrands = [] } = useQuery<FilterItem[], Error>({
    queryKey: ["subBrands"],
    queryFn: fetchSubBrands,
  });

  // Busca lojas baseado nos tipos de loja selecionados
  const selectedSubBrandIds = queryState.filters.sub_brand_id || [];
  const { data: allStores = [] } = useQuery<FilterItem[], Error>({
    queryKey: ["stores", selectedSubBrandIds],
    queryFn: () =>
      fetchStores(
        selectedSubBrandIds.length > 0 ? selectedSubBrandIds : undefined
      ),
    enabled: true, // Sempre busca, mas filtra quando há tipos selecionados
  });

  const [apiResponse, setApiResponse] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({
    open: false,
    message: "",
    severity: "success",
  });

  // Estado para controlar a aba ativa dos filtros
  const [filterTab, setFilterTab] = useState(0);

  // Estado para menu de exportação
  const [exportAnchorEl, setExportAnchorEl] = useState<null | HTMLElement>(
    null
  );
  const exportMenuOpen = Boolean(exportAnchorEl);

  const [startDate, setStartDate] = useState<Date | null>(() => {
    if (chartToEdit?.config?.filters?.dateRange?.start) {
      return new Date(chartToEdit.config.filters.dateRange.start);
    }
    return subDays(new Date(), 7);
  });
  const [endDate, setEndDate] = useState<Date | null>(() => {
    if (chartToEdit?.config?.filters?.dateRange?.end) {
      return new Date(chartToEdit.config.filters.dateRange.end);
    }
    return new Date();
  });

  // Estado para controlar qual período está selecionado
  const [periodType, setPeriodType] = useState<"last7" | "last30" | "custom">(
    () => {
      // Determina o tipo baseado nas datas atuais
      if (startDate && endDate) {
        const daysDiff = Math.floor(
          (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (daysDiff === 7) return "last7";
        if (daysDiff === 30) return "last30";
        return "custom";
      }
      return "last7";
    }
  );

  // Estados para comparação de períodos
  const [comparePeriod1Start, setComparePeriod1Start] = useState<Date | null>(
    subDays(new Date(), 14)
  );
  const [comparePeriod1End, setComparePeriod1End] = useState<Date | null>(
    subDays(new Date(), 7)
  );
  const [comparePeriod2Start, setComparePeriod2Start] = useState<Date | null>(
    subDays(new Date(), 7)
  );
  const [comparePeriod2End, setComparePeriod2End] = useState<Date | null>(
    new Date()
  );

  const getChartType = (
    dimension: string
  ): "bar" | "line" | "pie" | "horizontalBar" | "stackedBar" | "area" => {
    if (queryState.chartType) {
      if (queryState.chartType === "horizontalBar") return "horizontalBar";
      if (queryState.chartType === "pie") return "pie";
      if (queryState.chartType === "line") return "line";
      if (queryState.chartType === "area") return "area";
      if (queryState.chartType === "stackedBar") return "stackedBar";
      return "bar";
    }
    if (dimension === "hora" || dimension === "mes" || dimension === "dia") {
      return "line";
    }
    if (apiResponse && apiResponse.data.length > 10) {
      return "horizontalBar";
    }
    return "bar";
  };

  useEffect(() => {
    if (startDate && endDate) {
      dispatch({
        type: "SET_FILTER",
        payload: {
          key: "dateRange",
          value: {
            start: startDate.toISOString(),
            end: endDate.toISOString(),
          },
        },
      });
    }
  }, [startDate, endDate]);

  const handleRunQuery = async () => {
    setLoading(true);
    setError(null);
    setApiResponse(null);

    try {
      // Se modo de comparação está ativo
      if (
        queryState.comparisonMode === "stores" &&
        queryState.comparisonStores
      ) {
        // Comparação de lojas: faz 2 queries com lojas diferentes
        const queries = [
          {
            ...queryState,
            filters: {
              ...queryState.filters,
              store_id: queryState.comparisonStores.store1,
              dateRange:
                startDate && endDate
                  ? {
                      start: startDate.toISOString(),
                      end: endDate.toISOString(),
                    }
                  : queryState.filters.dateRange,
            },
          },
          {
            ...queryState,
            filters: {
              ...queryState.filters,
              store_id: queryState.comparisonStores.store2,
              dateRange:
                startDate && endDate
                  ? {
                      start: startDate.toISOString(),
                      end: endDate.toISOString(),
                    }
                  : queryState.filters.dateRange,
            },
          },
        ];

        const [response1, response2] = await Promise.all([
          axios.post(`${API_URL}/api/query`, queries[0]),
          axios.post(`${API_URL}/api/query`, queries[1]),
        ]);

        // Combina os dados adicionando sufixos
        const rawData1 = response1.data.data || [];
        const data1: any[] = [];
        for (let i = 0; i < rawData1.length; i++) {
          const item = rawData1[i];
          data1.push({
            ...item,
            [queryState.dimensions[0]]: `${
              item[queryState.dimensions[0]]
            } (Loja 1)`,
            [`${queryState.metrics[0]}_comparison`]:
              item[queryState.metrics[0]],
          });
        }

        const rawData2 = response2.data.data || [];
        const data2: any[] = [];
        for (let i = 0; i < rawData2.length; i++) {
          const item = rawData2[i];
          data2.push({
            ...item,
            [queryState.dimensions[0]]: `${
              item[queryState.dimensions[0]]
            } (Loja 2)`,
            [`${queryState.metrics[0]}_comparison`]:
              item[queryState.metrics[0]],
          });
        }

        setApiResponse({
          source: "comparison",
          data: [...data1, ...data2],
        });
      } else if (
        queryState.comparisonMode === "periods" &&
        queryState.comparisonPeriods
      ) {
        // Comparação de períodos: faz 2 queries com períodos diferentes
        const queries = [
          {
            ...queryState,
            filters: {
              ...queryState.filters,
              dateRange: queryState.comparisonPeriods.period1,
            },
          },
          {
            ...queryState,
            filters: {
              ...queryState.filters,
              dateRange: queryState.comparisonPeriods.period2,
            },
          },
        ];

        const [response1, response2] = await Promise.all([
          axios.post(`${API_URL}/api/query`, queries[0]),
          axios.post(`${API_URL}/api/query`, queries[1]),
        ]);

        // Mescla os dados por dimensão para comparar lado a lado
        const mergedData: Record<string, any> = {};
        const metricKey = queryState.metrics[0];
        const dimKey = queryState.dimensions[0];

        // Processa dados do período 1
        const rawData1 = response1.data.data || [];
        for (let i = 0; i < rawData1.length; i++) {
          const item = rawData1[i];
          const key = item[dimKey];
          if (!mergedData[key]) {
            mergedData[key] = { [dimKey]: key };
          }
          mergedData[key][`${metricKey}_period1`] = item[metricKey];
        }

        // Processa dados do período 2
        const rawData2 = response2.data.data || [];
        for (let i = 0; i < rawData2.length; i++) {
          const item = rawData2[i];
          const key = item[dimKey];
          if (!mergedData[key]) {
            mergedData[key] = { [dimKey]: key };
          }
          mergedData[key][`${metricKey}_period2`] = item[metricKey];
        }

        setApiResponse({
          source: "comparison",
          data: Object.values(mergedData),
        });
      } else {
        // Query normal (sem comparação)
        const dateRange =
          startDate && endDate
            ? {
                start: startDate.toISOString(),
                end: endDate.toISOString(),
              }
            : queryState.filters.dateRange;

        const finalQuery = {
          ...queryState,
          filters: {
            ...queryState.filters,
            dateRange,
          },
          order_by: { [queryState.metrics[0] || "faturamento_total"]: "desc" },
        };

        const response = await axios.post(`${API_URL}/api/query`, finalQuery);
        setApiResponse(response.data);
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response
            ? JSON.stringify(err.response.data, null, 2)
            : err.message
        );
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Ocorreu um erro desconhecido.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveChart = async (title: string, description?: string) => {
    if (!apiResponse) return;

    setSaving(true);
    try {
      const chartConfig: SavedChartConfig = {
        report_name: queryState.report_name,
        metrics: queryState.metrics,
        dimensions: queryState.dimensions,
        filters: {
          ...(queryState.filters.dateRange && {
            dateRange: queryState.filters.dateRange,
          }),
          ...(queryState.filters.channel_id &&
            queryState.filters.channel_id.length > 0 && {
              channel_id: queryState.filters.channel_id,
            }),
          ...(queryState.filters.store_id &&
            queryState.filters.store_id.length > 0 && {
              store_id: queryState.filters.store_id,
            }),
        },
        chartType: (queryState.chartType ||
          getChartType(queryState.dimensions[0])) as
          | "bar"
          | "line"
          | "pie"
          | "horizontalBar"
          | "stackedBar"
          | "area",
        order_by: queryState.order_by,
        limit: queryState.limit,
      };

      if (editingChartId) {
        await updateChart(editingChartId, {
          title,
          description,
          config: chartConfig,
        });
        setSnackbar({
          open: true,
          message: "Gráfico atualizado com sucesso!",
          severity: "success",
        });
        setEditingChartId(null);
        setTimeout(() => navigate("/vista-detalhada"), 1500);
      } else {
        await saveChart({
          title,
          description,
          config: chartConfig,
        });
        setSnackbar({
          open: true,
          message: "Gráfico salvo com sucesso!",
          severity: "success",
        });
      }

      setSaveDialogOpen(false);
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : "Erro ao salvar gráfico",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleExportClick = (event: React.MouseEvent<HTMLElement>) => {
    setExportAnchorEl(event.currentTarget);
  };

  const handleExportClose = () => {
    setExportAnchorEl(null);
  };

  const handleExportPNG = async () => {
    if (!apiResponse || !apiResponse.data.length) return;
    try {
      const chartId = `chart-report-builder-${Date.now()}`;
      const chartContainer = document.querySelector(
        '[id^="chart-"]'
      ) as HTMLElement;
      if (!chartContainer) {
        const wrapper = document.createElement("div");
        wrapper.id = chartId;
        wrapper.style.position = "absolute";
        wrapper.style.left = "-9999px";
        const chartElement = document.querySelector(".recharts-wrapper");
        if (chartElement) {
          wrapper.appendChild(chartElement.cloneNode(true));
          document.body.appendChild(wrapper);
          await exportChartAsPNG(chartId, queryState.chartName || "grafico");
          document.body.removeChild(wrapper);
        } else {
          throw new Error("Gráfico não encontrado");
        }
      } else {
        await exportChartAsPNG(
          chartContainer.id,
          queryState.chartName || "grafico"
        );
      }
      setSnackbar({
        open: true,
        message: "Gráfico exportado como PNG!",
        severity: "success",
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : "Erro ao exportar PNG",
        severity: "error",
      });
    }
    handleExportClose();
  };

  const handleExportPDF = async () => {
    if (!apiResponse || !apiResponse.data.length) return;
    try {
      const chartId = `chart-report-builder-${Date.now()}`;
      const chartContainer = document.querySelector(
        '[id^="chart-"]'
      ) as HTMLElement;
      if (!chartContainer) {
        const wrapper = document.createElement("div");
        wrapper.id = chartId;
        wrapper.style.position = "absolute";
        wrapper.style.left = "-9999px";
        const chartElement = document.querySelector(".recharts-wrapper");
        if (chartElement) {
          wrapper.appendChild(chartElement.cloneNode(true));
          document.body.appendChild(wrapper);
          await exportChartAsPDF(
            chartId,
            queryState.chartName || "grafico",
            queryState.chartName
          );
          document.body.removeChild(wrapper);
        } else {
          throw new Error("Gráfico não encontrado");
        }
      } else {
        await exportChartAsPDF(
          chartContainer.id,
          queryState.chartName || "grafico",
          queryState.chartName
        );
      }
      setSnackbar({
        open: true,
        message: "Gráfico exportado como PDF!",
        severity: "success",
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : "Erro ao exportar PDF",
        severity: "error",
      });
    }
    handleExportClose();
  };

  const handleExportSVG = () => {
    if (!apiResponse || !apiResponse.data.length) return;
    try {
      const chartId = `chart-report-builder-${Date.now()}`;
      const chartContainer = document.querySelector(
        '[id^="chart-"]'
      ) as HTMLElement;
      if (!chartContainer) {
        const wrapper = document.createElement("div");
        wrapper.id = chartId;
        wrapper.style.position = "absolute";
        wrapper.style.left = "-9999px";
        const chartElement = document.querySelector(".recharts-wrapper");
        if (chartElement) {
          wrapper.appendChild(chartElement.cloneNode(true));
          document.body.appendChild(wrapper);
          exportChartAsSVG(chartId, queryState.chartName || "grafico");
          document.body.removeChild(wrapper);
        } else {
          throw new Error("Gráfico não encontrado");
        }
      } else {
        exportChartAsSVG(chartContainer.id, queryState.chartName || "grafico");
      }
      setSnackbar({
        open: true,
        message: "Gráfico exportado como SVG!",
        severity: "success",
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : "Erro ao exportar SVG",
        severity: "error",
      });
    }
    handleExportClose();
  };

  const handleExportCSV = () => {
    if (!apiResponse || !apiResponse.data.length) return;
    try {
      exportChartDataAsCSV(
        apiResponse.data,
        queryState.chartName || "grafico_dados"
      );
      setSnackbar({
        open: true,
        message: "Dados exportados como CSV!",
        severity: "success",
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : "Erro ao exportar CSV",
        severity: "error",
      });
    }
    handleExportClose();
  };

  const handleExportJSON = () => {
    if (!apiResponse || !apiResponse.data.length) return;
    try {
      exportChartDataAsJSON(
        apiResponse.data,
        queryState.chartName || "grafico_dados"
      );
      setSnackbar({
        open: true,
        message: "Dados exportados como JSON!",
        severity: "success",
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : "Erro ao exportar JSON",
        severity: "error",
      });
    }
    handleExportClose();
  };

  const currentOptions =
    reportOptions[queryState.report_name as ReportOptionsKey];

  const selectedMetric = currentOptions.metrics.find((m) =>
    queryState.metrics.includes(m.value)
  );
  const selectedDimension = currentOptions.dimensions.find((d) =>
    queryState.dimensions.includes(d.value)
  );

  return (
    <Box
      sx={{
        bgcolor: palette.background.dark,
        minHeight: "100vh",
        p: 0,
        color: palette.text.primary,
      }}
    >
      <Grid container spacing={3} sx={{ p: 3 }}>
        {/* Coluna Esquerda: Configuração */}
        <Grid item xs={12} md={6}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 4, sm: 5, md: 6 },
              borderRadius: 3,
              border: `1px solid ${palette.border.light}`,
              bgcolor: palette.background.paper,
              backdropFilter: "blur(10px)",
              height: "100%",
            }}
          >
            {/* Filtros com Abas */}
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 2,
                border: `1px solid ${palette.border.light}`,
                bgcolor: palette.background.light,
                mb: 3,
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 600,
                  color: palette.text.primary,
                  mb: 2,
                  fontSize: "0.875rem",
                }}
              >
                Filtros
              </Typography>

              <Tabs
                value={filterTab}
                onChange={(_, newValue) => setFilterTab(newValue)}
                sx={{
                  mb: 2,
                  borderBottom: `1px solid ${palette.border.light}`,
                  "& .MuiTab-root": {
                    textTransform: "none",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    color: palette.text.secondary,
                    minHeight: 40,
                    "&.Mui-selected": {
                      color: palette.primary.main,
                      fontWeight: 600,
                    },
                  },
                  "& .MuiTabs-indicator": {
                    backgroundColor: palette.primary.main,
                  },
                }}
              >
                <Tab label="Canais" />
                <Tab label="Tipos de Loja" />
                <Tab label="Lojas Físicas" />
              </Tabs>

              {/* Aba: Canais */}
              {filterTab === 0 && (
                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: palette.text.secondary,
                      mb: 2,
                      fontWeight: 500,
                    }}
                  >
                    Selecione um ou mais canais
                  </Typography>
                  <FormGroup sx={{ maxHeight: 250, overflowY: "auto" }}>
                    {allChannels.map((channel: FilterItem) => (
                      <FormControlLabel
                        key={channel.id}
                        control={
                          <Checkbox
                            checked={
                              queryState.filters.channel_id?.includes(
                                channel.id
                              ) || false
                            }
                            onChange={(e) => {
                              const current =
                                queryState.filters.channel_id || [];
                              const newChannels = e.target.checked
                                ? [...current, channel.id]
                                : current.filter((id) => id !== channel.id);
                              dispatch({
                                type: "SET_FILTER",
                                payload: {
                                  key: "channel_id",
                                  value: newChannels,
                                },
                              });
                            }}
                            sx={{
                              color: palette.primary.main,
                              "&.Mui-checked": {
                                color: palette.primary.main,
                              },
                            }}
                          />
                        }
                        label={channel.name}
                        sx={{
                          "& .MuiFormControlLabel-label": {
                            fontSize: "0.875rem",
                            color: palette.text.primary,
                          },
                        }}
                      />
                    ))}
                  </FormGroup>
                  {queryState.filters.channel_id &&
                    queryState.filters.channel_id.length > 0 && (
                      <Box
                        sx={{
                          mt: 2,
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 1,
                        }}
                      >
                        {queryState.filters.channel_id.map((id) => {
                          const channel = allChannels.find((c) => c.id === id);
                          return channel ? (
                            <Chip
                              key={id}
                              label={channel.name}
                              onDelete={() => {
                                const newChannels =
                                  queryState.filters.channel_id?.filter(
                                    (cid) => cid !== id
                                  ) || [];
                                dispatch({
                                  type: "SET_FILTER",
                                  payload: {
                                    key: "channel_id",
                                    value: newChannels,
                                  },
                                });
                              }}
                              size="small"
                              sx={{
                                bgcolor: palette.primary.main,
                                color: palette.neutral.main,
                                "& .MuiChip-deleteIcon": {
                                  color: palette.neutral.main,
                                },
                              }}
                            />
                          ) : null;
                        })}
                      </Box>
                    )}
                </Box>
              )}

              {/* Aba: Tipos de Loja */}
              {filterTab === 1 && (
                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: palette.text.secondary,
                      mb: 2,
                      fontWeight: 500,
                    }}
                  >
                    Selecione um ou mais tipos de loja
                  </Typography>
                  <FormGroup sx={{ maxHeight: 250, overflowY: "auto" }}>
                    {allSubBrands.map((subBrand: FilterItem) => (
                      <FormControlLabel
                        key={subBrand.id}
                        control={
                          <Checkbox
                            checked={
                              queryState.filters.sub_brand_id?.includes(
                                subBrand.id
                              ) || false
                            }
                            onChange={(e) => {
                              const current =
                                queryState.filters.sub_brand_id || [];
                              const newSubBrands = e.target.checked
                                ? [...current, subBrand.id]
                                : current.filter((id) => id !== subBrand.id);
                              dispatch({
                                type: "SET_FILTER",
                                payload: {
                                  key: "sub_brand_id",
                                  value: newSubBrands,
                                },
                              });
                              // Limpa lojas selecionadas quando muda tipos (para evitar inconsistências)
                              if (!e.target.checked) {
                                // Remove lojas que não pertencem mais aos tipos selecionados
                                const remainingSubBrands = newSubBrands;
                                // Se não há mais tipos selecionados, limpa todas as lojas
                                if (remainingSubBrands.length === 0) {
                                  dispatch({
                                    type: "SET_FILTER",
                                    payload: { key: "store_id", value: [] },
                                  });
                                }
                              }
                            }}
                            sx={{
                              color: palette.primary.main,
                              "&.Mui-checked": {
                                color: palette.primary.main,
                              },
                            }}
                          />
                        }
                        label={subBrand.name}
                        sx={{
                          "& .MuiFormControlLabel-label": {
                            fontSize: "0.875rem",
                            color: palette.text.primary,
                          },
                        }}
                      />
                    ))}
                  </FormGroup>
                  {queryState.filters.sub_brand_id &&
                    queryState.filters.sub_brand_id.length > 0 && (
                      <Box
                        sx={{
                          mt: 2,
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 1,
                        }}
                      >
                        {queryState.filters.sub_brand_id.map((id) => {
                          const subBrand = allSubBrands.find(
                            (sb) => sb.id === id
                          );
                          return subBrand ? (
                            <Chip
                              key={id}
                              label={subBrand.name}
                              onDelete={() => {
                                const newSubBrands =
                                  queryState.filters.sub_brand_id?.filter(
                                    (sid) => sid !== id
                                  ) || [];
                                dispatch({
                                  type: "SET_FILTER",
                                  payload: {
                                    key: "sub_brand_id",
                                    value: newSubBrands,
                                  },
                                });
                                // Limpa lojas se não há mais tipos selecionados
                                if (newSubBrands.length === 0) {
                                  dispatch({
                                    type: "SET_FILTER",
                                    payload: { key: "store_id", value: [] },
                                  });
                                }
                              }}
                              size="small"
                              sx={{
                                bgcolor: palette.primary.main,
                                color: palette.neutral.main,
                                "& .MuiChip-deleteIcon": {
                                  color: palette.neutral.main,
                                },
                              }}
                            />
                          ) : null;
                        })}
                      </Box>
                    )}
                </Box>
              )}

              {/* Aba: Lojas Físicas */}
              {filterTab === 2 && (
                <Box>
                  {queryState.filters.sub_brand_id &&
                  queryState.filters.sub_brand_id.length > 0 ? (
                    <>
                      <Typography
                        variant="body2"
                        sx={{
                          color: palette.text.secondary,
                          mb: 2,
                          fontWeight: 500,
                        }}
                      >
                        Selecione uma ou mais lojas físicas (filtradas por tipos
                        selecionados)
                      </Typography>
                      <FormGroup sx={{ maxHeight: 250, overflowY: "auto" }}>
                        {allStores.length > 0 ? (
                          allStores.map((store: FilterItem) => (
                            <FormControlLabel
                              key={store.id}
                              control={
                                <Checkbox
                                  checked={
                                    queryState.filters.store_id?.includes(
                                      store.id
                                    ) || false
                                  }
                                  onChange={(e) => {
                                    const current =
                                      queryState.filters.store_id || [];
                                    const newStores = e.target.checked
                                      ? [...current, store.id]
                                      : current.filter((id) => id !== store.id);
                                    dispatch({
                                      type: "SET_FILTER",
                                      payload: {
                                        key: "store_id",
                                        value: newStores,
                                      },
                                    });
                                  }}
                                  sx={{
                                    color: palette.primary.main,
                                    "&.Mui-checked": {
                                      color: palette.primary.main,
                                    },
                                  }}
                                />
                              }
                              label={store.name}
                              sx={{
                                "& .MuiFormControlLabel-label": {
                                  fontSize: "0.875rem",
                                  color: palette.text.primary,
                                },
                              }}
                            />
                          ))
                        ) : (
                          <Typography
                            variant="body2"
                            sx={{
                              color: palette.text.secondary,
                              fontStyle: "italic",
                            }}
                          >
                            Nenhuma loja encontrada para os tipos selecionados.
                          </Typography>
                        )}
                      </FormGroup>
                      {queryState.filters.store_id &&
                        queryState.filters.store_id.length > 0 && (
                          <Box
                            sx={{
                              mt: 2,
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 1,
                            }}
                          >
                            {queryState.filters.store_id.map((id) => {
                              const store = allStores.find((s) => s.id === id);
                              return store ? (
                                <Chip
                                  key={id}
                                  label={store.name}
                                  onDelete={() => {
                                    const newStores =
                                      queryState.filters.store_id?.filter(
                                        (sid) => sid !== id
                                      ) || [];
                                    dispatch({
                                      type: "SET_FILTER",
                                      payload: {
                                        key: "store_id",
                                        value: newStores,
                                      },
                                    });
                                  }}
                                  size="small"
                                  sx={{
                                    bgcolor: palette.success.main,
                                    color: palette.neutral.main,
                                    "& .MuiChip-deleteIcon": {
                                      color: palette.neutral.main,
                                    },
                                  }}
                                />
                              ) : null;
                            })}
                          </Box>
                        )}
                    </>
                  ) : (
                    <Box
                      sx={{
                        p: 3,
                        textAlign: "center",
                        bgcolor: palette.background.light,
                        borderRadius: 2,
                        border: `1px dashed ${palette.border.light}`,
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{ color: palette.text.secondary, mb: 1 }}
                      >
                        ⚠️ Selecione primeiro os tipos de loja
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: palette.text.disabled }}
                      >
                        Vá para a aba "Tipos de Loja" e selecione um ou mais
                        tipos para visualizar as lojas físicas disponíveis.
                      </Typography>
                    </Box>
                  )}
                </Box>
              )}
            </Paper>

            {/* Modo de Comparação */}
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 2,
                border: `1px solid ${palette.border.light}`,
                bgcolor: palette.background.light,
                mb: 3,
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 600,
                  color: palette.text.primary,
                  mb: 2,
                  fontSize: "0.875rem",
                }}
              >
                Modo de Comparação
              </Typography>

              <ToggleButtonGroup
                value={queryState.comparisonMode || "none"}
                exclusive
                onChange={(_, value) => {
                  if (value !== null) {
                    dispatch({ type: "SET_COMPARISON_MODE", payload: value });
                    if (value === "none") {
                      dispatch({
                        type: "SET_COMPARISON_STORES",
                        payload: undefined,
                      });
                      dispatch({
                        type: "SET_COMPARISON_PERIODS",
                        payload: undefined,
                      });
                    }
                  }
                }}
                sx={{
                  "& .MuiToggleButton-root": {
                    borderColor: palette.primary.main,
                    color: palette.primary.main,
                    textTransform: "none",
                    fontSize: { xs: "0.8125rem", sm: "0.875rem" },
                    px: { xs: 1.5, sm: 2 },
                    py: { xs: 0.5, sm: 0.75 },
                    bgcolor: "transparent",
                    "&.Mui-selected": {
                      bgcolor: palette.primary.main,
                      color: palette.neutral.main,
                      "&:hover": {
                        bgcolor: palette.primary.main,
                        opacity: 0.9,
                      },
                    },
                    "&:hover": {
                      bgcolor: palette.primary.main,
                      color: palette.neutral.main,
                    },
                  },
                }}
              >
                <ToggleButton value="none">Sem Comparação</ToggleButton>
                <ToggleButton value="stores">Comparar Lojas</ToggleButton>
                <ToggleButton value="periods">Comparar Períodos</ToggleButton>
              </ToggleButtonGroup>

              {/* Comparação de Lojas */}
              {queryState.comparisonMode === "stores" && (
                <Box sx={{ mt: 3 }}>
                  <Typography
                    variant="body2"
                    sx={{
                      color: palette.text.secondary,
                      mb: 1.5,
                      fontWeight: 500,
                    }}
                  >
                    Loja 1
                  </Typography>
                  <FormGroup sx={{ mb: 2, maxHeight: 150, overflowY: "auto" }}>
                    {allStores.map((store: FilterItem) => (
                      <FormControlLabel
                        key={store.id}
                        control={
                          <Checkbox
                            checked={
                              queryState.comparisonStores?.store1?.includes(
                                store.id
                              ) || false
                            }
                            onChange={(e) => {
                              const current =
                                queryState.comparisonStores?.store1 || [];
                              const newStores = e.target.checked
                                ? [...current, store.id]
                                : current.filter((id) => id !== store.id);
                              dispatch({
                                type: "SET_COMPARISON_STORES",
                                payload: {
                                  ...queryState.comparisonStores,
                                  store1: newStores,
                                  store2:
                                    queryState.comparisonStores?.store2 || [],
                                },
                              });
                            }}
                            sx={{
                              color: palette.primary.main,
                              "&.Mui-checked": { color: palette.primary.main },
                            }}
                          />
                        }
                        label={store.name}
                        sx={{
                          "& .MuiFormControlLabel-label": {
                            fontSize: "0.875rem",
                            color: palette.text.primary,
                          },
                        }}
                      />
                    ))}
                  </FormGroup>

                  <Typography
                    variant="body2"
                    sx={{
                      color: palette.text.secondary,
                      mb: 1.5,
                      fontWeight: 500,
                      mt: 2,
                    }}
                  >
                    Loja 2
                  </Typography>
                  <FormGroup sx={{ maxHeight: 150, overflowY: "auto" }}>
                    {allStores.map((store: FilterItem) => (
                      <FormControlLabel
                        key={store.id}
                        control={
                          <Checkbox
                            checked={
                              queryState.comparisonStores?.store2?.includes(
                                store.id
                              ) || false
                            }
                            onChange={(e) => {
                              const current =
                                queryState.comparisonStores?.store2 || [];
                              const newStores = e.target.checked
                                ? [...current, store.id]
                                : current.filter((id) => id !== store.id);
                              dispatch({
                                type: "SET_COMPARISON_STORES",
                                payload: {
                                  store1:
                                    queryState.comparisonStores?.store1 || [],
                                  store2: newStores,
                                },
                              });
                            }}
                            sx={{
                              color: palette.success.main,
                              "&.Mui-checked": { color: palette.success.main },
                            }}
                          />
                        }
                        label={store.name}
                        sx={{
                          "& .MuiFormControlLabel-label": {
                            fontSize: "0.875rem",
                            color: palette.text.primary,
                          },
                        }}
                      />
                    ))}
                  </FormGroup>
                </Box>
              )}

              {/* Comparação de Períodos */}
              {queryState.comparisonMode === "periods" && (
                <Box sx={{ mt: 3 }}>
                  <Typography
                    variant="body2"
                    sx={{
                      color: palette.text.secondary,
                      mb: 1.5,
                      fontWeight: 500,
                    }}
                  >
                    Período 1
                  </Typography>
                  <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
                    <DatePicker
                      label="Data Inicial"
                      value={comparePeriod1Start}
                      onChange={(newValue) => {
                        setComparePeriod1Start(newValue);
                        if (newValue && comparePeriod1End) {
                          dispatch({
                            type: "SET_COMPARISON_PERIODS",
                            payload: {
                              period1: {
                                start: newValue.toISOString(),
                                end: comparePeriod1End.toISOString(),
                              },
                              period2: queryState.comparisonPeriods
                                ?.period2 || {
                                start: comparePeriod2Start?.toISOString() || "",
                                end: comparePeriod2End?.toISOString() || "",
                              },
                            },
                          });
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: "small",
                          sx: {
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              "& fieldset": {
                                borderColor: palette.border.light,
                              },
                            },
                          },
                        },
                      }}
                    />
                    <DatePicker
                      label="Data Final"
                      value={comparePeriod1End}
                      onChange={(newValue) => {
                        setComparePeriod1End(newValue);
                        if (comparePeriod1Start && newValue) {
                          dispatch({
                            type: "SET_COMPARISON_PERIODS",
                            payload: {
                              period1: {
                                start: comparePeriod1Start.toISOString(),
                                end: newValue.toISOString(),
                              },
                              period2: queryState.comparisonPeriods
                                ?.period2 || {
                                start: comparePeriod2Start?.toISOString() || "",
                                end: comparePeriod2End?.toISOString() || "",
                              },
                            },
                          });
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: "small",
                          sx: {
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              "& fieldset": {
                                borderColor: palette.border.light,
                              },
                            },
                          },
                        },
                      }}
                    />
                  </Box>

                  <Typography
                    variant="body2"
                    sx={{
                      color: palette.text.secondary,
                      mb: 1.5,
                      fontWeight: 500,
                    }}
                  >
                    Período 2
                  </Typography>
                  <Box sx={{ display: "flex", gap: 2 }}>
                    <DatePicker
                      label="Data Inicial"
                      value={comparePeriod2Start}
                      onChange={(newValue) => {
                        setComparePeriod2Start(newValue);
                        if (newValue && comparePeriod2End) {
                          dispatch({
                            type: "SET_COMPARISON_PERIODS",
                            payload: {
                              period1: queryState.comparisonPeriods
                                ?.period1 || {
                                start: comparePeriod1Start?.toISOString() || "",
                                end: comparePeriod1End?.toISOString() || "",
                              },
                              period2: {
                                start: newValue.toISOString(),
                                end: comparePeriod2End.toISOString(),
                              },
                            },
                          });
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: "small",
                          sx: {
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              "& fieldset": {
                                borderColor: palette.border.light,
                              },
                            },
                          },
                        },
                      }}
                    />
                    <DatePicker
                      label="Data Final"
                      value={comparePeriod2End}
                      onChange={(newValue) => {
                        setComparePeriod2End(newValue);
                        if (comparePeriod2Start && newValue) {
                          dispatch({
                            type: "SET_COMPARISON_PERIODS",
                            payload: {
                              period1: queryState.comparisonPeriods
                                ?.period1 || {
                                start: comparePeriod1Start?.toISOString() || "",
                                end: comparePeriod1End?.toISOString() || "",
                              },
                              period2: {
                                start: comparePeriod2Start.toISOString(),
                                end: newValue.toISOString(),
                              },
                            },
                          });
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: "small",
                          sx: {
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              "& fieldset": {
                                borderColor: palette.border.light,
                              },
                            },
                          },
                        },
                      }}
                    />
                  </Box>
                </Box>
              )}
            </Paper>

            {/* Configuração do Gráfico */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 4, sm: 5, md: 6 },
                borderRadius: 3,
                border: `1px solid ${palette.border.light}`,
                bgcolor: palette.background.paper,
                backdropFilter: "blur(10px)",
                mt: 3,
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: palette.text.primary,
                  mb: 4,
                  fontSize: "1.125rem",
                }}
              >
                Configuração do Gráfico
              </Typography>

              {/* Tipo de Análise */}
              <Box sx={{ mb: 3 }}>
                <FormControl fullWidth>
                  <InputLabel
                    sx={{
                      color: palette.text.primary,
                      fontSize: "1rem",
                      fontWeight: 500,
                    }}
                  >
                    Tipo de Análise
                  </InputLabel>
                  <Select
                    value={queryState.report_name}
                    label="Tipo de Análise"
                    onChange={(e) =>
                      dispatch({
                        type: "SET_REPORT_NAME",
                        payload: e.target.value,
                      })
                    }
                    sx={{
                      borderRadius: 2,
                      fontSize: "1rem",
                      minHeight: 44,
                      "& fieldset": {
                        borderColor: palette.border.light,
                        borderWidth: "2px",
                      },
                      "&:hover fieldset": {
                        borderColor: palette.border.medium,
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: palette.primary.main,
                        borderWidth: "2px",
                      },
                    }}
                  >
                    <MenuItem value="kpi_summary">KPIs de Vendas</MenuItem>
                    <MenuItem value="product_performance">
                      Performance de Produtos
                    </MenuItem>
                    <MenuItem value="stock">Estoque</MenuItem>
                    <MenuItem value="profit_margin">Margem de Lucro</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              {/* Nome do Gráfico */}
              <Box sx={{ mb: 3 }}>
                <TextField
                  fullWidth
                  label="Nome do Gráfico"
                  placeholder="Ex: Vendas por Canal"
                  value={queryState.chartName || ""}
                  onChange={(e) =>
                    dispatch({
                      type: "SET_CHART_NAME",
                      payload: e.target.value,
                    })
                  }
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      "& fieldset": { borderColor: palette.border.light },
                      "&:hover fieldset": {
                        borderColor: palette.border.medium,
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: palette.primary.main,
                        borderWidth: "2px",
                      },
                    },
                  }}
                />
              </Box>

              {/* Tipo de Gráfico */}
              <Box sx={{ mb: 3 }}>
                <FormControl fullWidth>
                  <InputLabel
                    sx={{
                      color: palette.text.primary,
                      fontSize: "1rem",
                      fontWeight: 500,
                    }}
                  >
                    Tipo de Gráfico
                  </InputLabel>
                  <Select
                    value={queryState.chartType || "bar"}
                    label="Tipo de Gráfico"
                    onChange={(e) =>
                      dispatch({
                        type: "SET_CHART_TYPE",
                        payload: e.target.value,
                      })
                    }
                    sx={{
                      borderRadius: 2,
                      fontSize: "1rem",
                      minHeight: 44,
                      "& fieldset": {
                        borderColor: palette.border.light,
                        borderWidth: "2px",
                      },
                      "&:hover fieldset": {
                        borderColor: palette.border.medium,
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: palette.primary.main,
                        borderWidth: "2px",
                      },
                    }}
                  >
                    <MenuItem value="bar">Barras</MenuItem>
                    <MenuItem value="stackedBar">Barras Empilhadas</MenuItem>
                    <MenuItem value="line">Linha</MenuItem>
                    <MenuItem value="area">Área</MenuItem>
                    <MenuItem value="pie">Pizza</MenuItem>
                    <MenuItem value="horizontalBar">
                      Barras Horizontais
                    </MenuItem>
                  </Select>
                </FormControl>
              </Box>

              {/* O que você quer medir? */}
              <Box sx={{ mb: 3 }}>
                <Typography
                  variant="body2"
                  sx={{
                    color: palette.text.secondary,
                    mb: 2,
                    fontWeight: 500,
                    fontSize: "0.875rem",
                  }}
                >
                  O que você quer medir?
                </Typography>
                <ToggleButtonGroup
                  value={queryState.metrics}
                  onChange={(_, value) => {
                    if (value !== null) {
                      // O ToggleButtonGroup retorna o array de valores selecionados quando não é exclusive
                      const newMetrics = Array.isArray(value) ? value : [value];
                      // Se a nova lista está vazia, mantém a seleção atual (não permite remover todas)
                      if (newMetrics.length === 0) {
                        return;
                      }
                      // Determina qual métrica foi adicionada ou removida
                      const added = newMetrics.find(
                        (m) => !queryState.metrics.includes(m)
                      );
                      const removed = queryState.metrics.find(
                        (m) => !newMetrics.includes(m)
                      );

                      if (added) {
                        // Adiciona nova métrica
                        dispatch({
                          type: "TOGGLE_METRIC",
                          payload: added,
                        });
                      } else if (removed) {
                        // Remove métrica, mas garante que pelo menos uma fica selecionada
                        if (newMetrics.length > 0) {
                          dispatch({
                            type: "TOGGLE_METRIC",
                            payload: removed,
                          });
                        }
                      }
                    }
                  }}
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 1,
                    "& .MuiToggleButton-root": {
                      borderColor: palette.primary.main,
                      color: palette.primary.main,
                      textTransform: "none",
                      fontSize: { xs: "0.8125rem", sm: "0.875rem" },
                      px: { xs: 1.5, sm: 2 },
                      py: { xs: 0.5, sm: 0.75 },
                      bgcolor: "transparent",
                      borderRadius: 2,
                      border: `2px solid ${palette.primary.main}`,
                      "&.Mui-selected": {
                        bgcolor: palette.primary.main,
                        color: palette.neutral.main,
                        "&:hover": {
                          bgcolor: palette.primary.main,
                          opacity: 0.9,
                        },
                      },
                      "&:hover": {
                        bgcolor: palette.primary.main,
                        color: palette.neutral.main,
                      },
                    },
                  }}
                >
                  {currentOptions.metrics.map((metric) => (
                    <ToggleButton
                      key={metric.value}
                      value={metric.value}
                      aria-label={metric.label}
                    >
                      {metric.label}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
                {selectedMetric && (
                  <Typography
                    variant="caption"
                    sx={{
                      color: palette.text.secondary,
                      mt: 1.5,
                      display: "block",
                      fontSize: "0.75rem",
                    }}
                  >
                    {selectedMetric.description}
                  </Typography>
                )}
              </Box>

              {/* Como você quer agrupar? */}
              <Box sx={{ mb: 3 }}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: palette.text.secondary }}>
                    Como você quer agrupar?
                  </InputLabel>
                  <Select
                    value={queryState.dimensions[0] || ""}
                    label="Como você quer agrupar?"
                    onChange={(e) =>
                      dispatch({
                        type: "SET_DIMENSION",
                        payload: e.target.value,
                      })
                    }
                    sx={{
                      borderRadius: 2,
                      "& fieldset": { borderColor: palette.border.light },
                    }}
                  >
                    {currentOptions.dimensions.map((dim) => (
                      <MenuItem key={dim.value} value={dim.value}>
                        {dim.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                {selectedDimension && (
                  <Typography
                    variant="caption"
                    sx={{
                      color: palette.text.secondary,
                      mt: 0.5,
                      display: "block",
                      fontSize: "0.75rem",
                    }}
                  >
                    {selectedDimension.description}
                  </Typography>
                )}
              </Box>

              {/* Período */}
              <Box sx={{ mb: 3 }}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: palette.text.secondary }}>
                    Período
                  </InputLabel>
                  <Select
                    value={periodType}
                    label="Período"
                    onChange={(e) => {
                      const value = e.target.value as
                        | "last7"
                        | "last30"
                        | "custom";
                      setPeriodType(value);
                      if (value === "last7") {
                        setEndDate(new Date());
                        setStartDate(subDays(new Date(), 7));
                        dispatch({
                          type: "SET_FILTER",
                          payload: {
                            key: "dateRange",
                            value: {
                              start: subDays(new Date(), 7).toISOString(),
                              end: new Date().toISOString(),
                            },
                          },
                        });
                      } else if (value === "last30") {
                        setEndDate(new Date());
                        setStartDate(subDays(new Date(), 30));
                        dispatch({
                          type: "SET_FILTER",
                          payload: {
                            key: "dateRange",
                            value: {
                              start: subDays(new Date(), 30).toISOString(),
                              end: new Date().toISOString(),
                            },
                          },
                        });
                      }
                      // Se for "custom", não faz nada aqui, deixa os DatePickers aparecerem
                    }}
                    sx={{
                      borderRadius: 2,
                      "& fieldset": { borderColor: palette.border.light },
                    }}
                  >
                    <MenuItem value="last7">Últimos 7 dias</MenuItem>
                    <MenuItem value="last30">Últimos 30 dias</MenuItem>
                    <MenuItem value="custom">Personalizado</MenuItem>
                  </Select>
                </FormControl>
                {periodType === "custom" && (
                  <Box sx={{ mt: 2, display: "flex", gap: 2 }}>
                    <DatePicker
                      label="Data Inicial"
                      value={startDate}
                      onChange={(newValue) => {
                        setStartDate(newValue);
                        if (newValue && endDate) {
                          dispatch({
                            type: "SET_FILTER",
                            payload: {
                              key: "dateRange",
                              value: {
                                start: newValue.toISOString(),
                                end: endDate.toISOString(),
                              },
                            },
                          });
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: "small",
                          sx: {
                            flex: 1,
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              "& fieldset": {
                                borderColor: palette.border.light,
                              },
                            },
                          },
                        },
                      }}
                    />
                    <DatePicker
                      label="Data Final"
                      value={endDate}
                      onChange={(newValue) => {
                        setEndDate(newValue);
                        if (startDate && newValue) {
                          dispatch({
                            type: "SET_FILTER",
                            payload: {
                              key: "dateRange",
                              value: {
                                start: startDate.toISOString(),
                                end: newValue.toISOString(),
                              },
                            },
                          });
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: "small",
                          sx: {
                            flex: 1,
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              "& fieldset": {
                                borderColor: palette.border.light,
                              },
                            },
                          },
                        },
                      }}
                    />
                  </Box>
                )}
              </Box>
            </Paper>

            {/* Botão Visualizar */}
            <Button
              variant="contained"
              fullWidth
              onClick={handleRunQuery}
              disabled={loading || queryState.metrics.length === 0}
              sx={{
                mt: 3,
                bgcolor: palette.primary.main,
                color: palette.neutral.main,
                borderRadius: 2,
                py: 1.5,
                fontSize: "0.875rem",
                fontWeight: 600,
                textTransform: "none",
                border: `2px solid ${palette.primary.main}`,
                "&:hover": {
                  bgcolor: palette.primary.dark,
                },
                "&:disabled": {
                  bgcolor: palette.background.light,
                  color: palette.text.disabled,
                },
              }}
            >
              {loading ? (
                <CircularProgress
                  size={24}
                  sx={{ color: palette.neutral.main }}
                />
              ) : (
                "Visualizar"
              )}
            </Button>
          </Paper>
        </Grid>

        {/* Coluna Direita: Visualização */}
        <Grid item xs={12} md={6}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 4, sm: 5, md: 6 },
              borderRadius: 3,
              border: `1px solid ${palette.border.light}`,
              bgcolor: palette.background.paper,
              backdropFilter: "blur(10px)",
              height: "100%",
              minHeight: 600,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 3,
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: palette.text.primary,
                  fontSize: "1.125rem",
                }}
              >
                Visualização
              </Typography>
              {apiResponse && (
                <>
                  <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={handleExportClick}
                    sx={{
                      borderColor: palette.primary.main,
                      borderWidth: "2px",
                      color: palette.primary.main,
                      borderRadius: 2,
                      px: 2,
                      py: 0.75,
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      textTransform: "none",
                      minHeight: 40,
                      bgcolor: "transparent",
                      "&:hover": {
                        borderColor: palette.primary.main,
                        bgcolor: palette.primary.main,
                        color: palette.neutral.main,
                      },
                    }}
                  >
                    Exportar
                  </Button>
                  <Menu
                    anchorEl={exportAnchorEl}
                    open={exportMenuOpen}
                    onClose={handleExportClose}
                  >
                    <MenuItem onClick={handleExportPNG}>
                      <ImageIcon sx={{ mr: 1, fontSize: 20 }} />
                      Exportar como PNG
                    </MenuItem>
                    <MenuItem onClick={handleExportPDF}>
                      <PictureAsPdfIcon sx={{ mr: 1, fontSize: 20 }} />
                      Exportar como PDF
                    </MenuItem>
                    <MenuItem onClick={handleExportSVG}>
                      <CodeIcon sx={{ mr: 1, fontSize: 20 }} />
                      Exportar como SVG
                    </MenuItem>
                    <MenuItem onClick={handleExportCSV}>
                      <TableChartIcon sx={{ mr: 1, fontSize: 20 }} />
                      Exportar Dados (CSV)
                    </MenuItem>
                    <MenuItem onClick={handleExportJSON}>
                      <DataObjectIcon sx={{ mr: 1, fontSize: 20 }} />
                      Exportar Dados (JSON)
                    </MenuItem>
                  </Menu>
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={() => setSaveDialogOpen(true)}
                    sx={{
                      bgcolor: palette.success.main,
                      color: palette.neutral.main,
                      borderRadius: 2,
                      px: 2,
                      py: 0.75,
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      textTransform: "none",
                      border: `2px solid ${palette.success.main}`,
                      ml: 1,
                      "&:hover": {
                        bgcolor: palette.success.dark,
                      },
                    }}
                  >
                    Salvar
                  </Button>
                </>
              )}
            </Box>

            {loading ? (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  flexGrow: 1,
                }}
              >
                <CircularProgress sx={{ color: palette.primary.main }} />
              </Box>
            ) : apiResponse && apiResponse.data.length > 0 ? (
              <Box sx={{ flexGrow: 1 }}>
                <DynamicChart
                  data={apiResponse.data}
                  dimensionKey={queryState.dimensions[0]}
                  metricKeys={queryState.metrics}
                  chartType={
                    (queryState.chartType ||
                      getChartType(queryState.dimensions[0])) as
                      | "bar"
                      | "line"
                      | "pie"
                      | "horizontalBar"
                      | "stackedBar"
                      | "area"
                  }
                  isComparison={
                    queryState.comparisonMode !== "none" &&
                    queryState.comparisonMode !== undefined
                  }
                />
              </Box>
            ) : (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  flexGrow: 1,
                  textAlign: "center",
                }}
              >
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: "50%",
                    bgcolor: palette.background.light,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    mb: 2,
                  }}
                >
                  <InfoIcon
                    sx={{ fontSize: 32, color: palette.text.disabled }}
                  />
                </Box>
                <Typography
                  variant="body1"
                  sx={{ color: palette.text.secondary, mb: 1 }}
                >
                  Configure o gráfico e clique em 'Visualizar' para ver o
                  resultado
                </Typography>
              </Box>
            )}

            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}
          </Paper>
        </Grid>
      </Grid>

      <SaveChartDialog
        open={saveDialogOpen}
        onClose={() => setSaveDialogOpen(false)}
        onSave={handleSaveChart}
        config={{
          report_name: queryState.report_name,
          metrics: queryState.metrics,
          dimensions: queryState.dimensions,
          filters: {
            ...(queryState.filters.dateRange && {
              dateRange: queryState.filters.dateRange,
            }),
            ...(queryState.filters.channel_id &&
              queryState.filters.channel_id.length > 0 && {
                channel_id: queryState.filters.channel_id,
              }),
            ...(queryState.filters.store_id &&
              queryState.filters.store_id.length > 0 && {
                store_id: queryState.filters.store_id,
              }),
          },
          chartType: (queryState.chartType ||
            getChartType(queryState.dimensions[0])) as
            | "bar"
            | "line"
            | "pie"
            | "horizontalBar"
            | "stackedBar"
            | "area",
          order_by: queryState.order_by,
          limit: queryState.limit,
        }}
        isLoading={saving}
        initialTitle={queryState.chartName || chartToEdit?.title || ""}
        initialDescription={chartToEdit?.description || ""}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default ReportBuilder;
