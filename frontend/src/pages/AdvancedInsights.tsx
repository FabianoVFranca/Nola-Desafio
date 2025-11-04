import React, { useState } from "react";
import {
  Box,
  Typography,
  Grid,
  Paper,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Chip,
  Button,
} from "@mui/material";
import TuneIcon from "@mui/icons-material/Tune";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import ShoppingBasketIcon from "@mui/icons-material/ShoppingBasket";
import PeopleIcon from "@mui/icons-material/People";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import DynamicChart from "../components/DynamicChart";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { palette } from "../theme/colorPalette";
import { useDashboard } from "../contexts/DashboardContext";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { startOfMonth, endOfMonth, subMonths } from "date-fns";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`insight-tabpanel-${index}`}
      aria-labelledby={`insight-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

interface AnalysisConfig {
  reportName: string;
  analysisType: string;
  title: string;
  description: string;
  chartType: string;
  metrics: string[];
  dimensions: string[];
}

const ANALYSIS_CONFIGS: Record<string, AnalysisConfig[]> = {
  customizations: [
    {
      reportName: "customizations_analysis",
      analysisType: "top_items",
      title: "Top Itens Mais Vendidos",
      description: "Itens e complementos mais adicionados aos pedidos",
      chartType: "bar",
      metrics: ["times_added"],
      dimensions: ["item_name"],
    },
    {
      reportName: "customizations_analysis",
      analysisType: "product_modifications",
      title: "Produtos Mais Customizados",
      description: "Produtos que recebem mais modificações",
      chartType: "bar",
      metrics: ["modification_rate"],
      dimensions: ["product_name"],
    },
  ],
  delivery: [
    {
      reportName: "delivery_geo_analysis",
      analysisType: "by_neighborhood",
      title: "Performance por Bairro",
      description: "Tempo médio de entrega e volume por bairro",
      chartType: "bar",
      metrics: ["avg_delivery_minutes"],
      dimensions: ["neighborhood"],
    },
    {
      reportName: "delivery_geo_analysis",
      analysisType: "delivery_performance",
      title: "Performance de Entrega por Loja",
      description: "Taxa de entregas no prazo por loja",
      chartType: "bar",
      metrics: ["on_time_rate"],
      dimensions: ["store_name"],
    },
  ],
  marketBasket: [
    {
      reportName: "market_basket_analysis",
      analysisType: "product_pairs",
      title: "Produtos Frequentemente Comprados Juntos",
      description: "Pares de produtos que aparecem juntos nas vendas",
      chartType: "bar",
      metrics: ["pair_count"],
      dimensions: ["product1_name"],
    },
  ],
  customerJourney: [
    {
      reportName: "customer_journey",
      analysisType: "rfm",
      title: "Segmentação RFM",
      description: "Clientes segmentados por Recency, Frequency e Monetary",
      chartType: "pie",
      metrics: ["monetary_value"],
      dimensions: ["segment_name"],
    },
    {
      reportName: "customer_journey",
      analysisType: "frequency",
      title: "Distribuição de Frequência",
      description: "Clientes agrupados por frequência de compra",
      chartType: "bar",
      metrics: ["customer_count"],
      dimensions: ["frequency_bucket"],
    },
  ],
  forecast: [
    {
      reportName: "demand_forecast",
      analysisType: "simple_trend",
      title: "Previsão de Demanda",
      description: "Previsão de vendas baseada em tendência linear",
      chartType: "line",
      metrics: ["ma7_sales"],
      dimensions: ["date"],
    },
  ],
};

export default function AdvancedInsights() {
  const { subBrandId } = useDashboard();
  const [tabValue, setTabValue] = useState(0);
  const [startDate, setStartDate] = useState(startOfMonth(subMonths(new Date(), 3)));
  const [endDate, setEndDate] = useState(endOfMonth(new Date()));

  const tabNames = [
    { label: "Customizações", key: "customizations", icon: <TuneIcon /> },
    { label: "Delivery", key: "delivery", icon: <LocalShippingIcon /> },
    { label: "Market Basket", key: "marketBasket", icon: <ShoppingBasketIcon /> },
    { label: "Jornada do Cliente", key: "customerJourney", icon: <PeopleIcon /> },
    { label: "Previsões", key: "forecast", icon: <TrendingUpIcon /> },
  ];

  const fetchAnalysis = async (config: AnalysisConfig) => {
    const response = await axios.post(`${API_URL}/api/query`, {
      report_name: config.reportName,
      filters: {
        analysis_type: config.analysisType,
        dateRange: {
          start: startDate.toISOString(),
          end: endDate.toISOString(),
        },
        ...(subBrandId && subBrandId !== "total" ? { sub_brand_id: [subBrandId] } : {}),
      },
      metrics: config.metrics,
      dimensions: config.dimensions,
      limit: 50,
    });
    return response.data.data;
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const currentTabKey = tabNames[tabValue].key;
  const currentConfigs = ANALYSIS_CONFIGS[currentTabKey] || [];

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: palette.text.primary,
            mb: 1,
          }}
        >
          Insights Avançados
        </Typography>
        <Typography
          variant="body1"
          sx={{
            color: palette.text.secondary,
            mb: 3,
          }}
        >
          Análises profundas dos seus dados: customizações, delivery, combinações de produtos, jornada do cliente e previsões.
        </Typography>

        <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
          <DatePicker
            label="Data Inicial"
            value={startDate}
            onChange={(newValue) => newValue && setStartDate(newValue)}
            slotProps={{ textField: { size: "small" } }}
          />
          <DatePicker
            label="Data Final"
            value={endDate}
            onChange={(newValue) => newValue && setEndDate(newValue)}
            slotProps={{ textField: { size: "small" } }}
          />
        </Box>
      </Box>

      <Paper
        elevation={0}
        sx={{
          border: `1px solid ${palette.border.light}`,
          borderRadius: 3,
          bgcolor: palette.background.paper,
        }}
      >
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: `1px solid ${palette.border.light}`,
            "& .MuiTab-root": {
              color: palette.text.secondary,
              "&.Mui-selected": {
                color: palette.primary.main,
              },
            },
          }}
        >
          {tabNames.map((tab, index) => (
            <Tab
              key={tab.key}
              label={tab.label}
              icon={tab.icon}
              iconPosition="start"
              id={`insight-tab-${index}`}
              aria-controls={`insight-tabpanel-${index}`}
            />
          ))}
        </Tabs>

        {tabNames.map((tab, index) => (
          <TabPanel key={tab.key} value={tabValue} index={index}>
            <Box sx={{ p: 3 }}>
              {currentConfigs.length === 0 ? (
                <Alert severity="info">
                  Nenhuma análise configurada para esta categoria.
                </Alert>
              ) : (
                <Grid container spacing={3}>
                  {currentConfigs.map((config, configIndex) => (
                    <AnalysisCard
                      key={configIndex}
                      config={config}
                      fetchAnalysis={fetchAnalysis}
                      startDate={startDate}
                      endDate={endDate}
                    />
                  ))}
                </Grid>
              )}
            </Box>
          </TabPanel>
        ))}
      </Paper>
    </Box>
  );
}

interface AnalysisCardProps {
  config: AnalysisConfig;
  fetchAnalysis: (config: AnalysisConfig) => Promise<any[]>;
  startDate: Date;
  endDate: Date;
}

function AnalysisCard({ config, fetchAnalysis, startDate, endDate }: AnalysisCardProps) {
  const {
    data,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: [
      "advanced_insights",
      config.reportName,
      config.analysisType,
      startDate.toISOString(),
      endDate.toISOString(),
    ],
    queryFn: () => fetchAnalysis(config),
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <Grid item xs={12} md={6}>
        <Card
          elevation={0}
          sx={{
            border: `1px solid ${palette.border.light}`,
            borderRadius: 3,
            bgcolor: palette.background.paper,
            minHeight: 400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress sx={{ color: palette.primary.main }} />
        </Card>
      </Grid>
    );
  }

  if (isError) {
    return (
      <Grid item xs={12} md={6}>
        <Card
          elevation={0}
          sx={{
            border: `1px solid ${palette.border.light}`,
            borderRadius: 3,
            bgcolor: palette.background.paper,
            p: 3,
          }}
        >
          <Alert severity="error">
            Erro ao carregar análise: {error instanceof Error ? error.message : "Erro desconhecido"}
          </Alert>
        </Card>
      </Grid>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Grid item xs={12} md={6}>
        <Card
          elevation={0}
          sx={{
            border: `1px solid ${palette.border.light}`,
            borderRadius: 3,
            bgcolor: palette.background.paper,
            p: 3,
          }}
        >
          <Alert severity="info">Nenhum dado disponível para esta análise.</Alert>
        </Card>
      </Grid>
    );
  }

  return (
    <Grid item xs={12} md={6}>
      <Card
        elevation={0}
        sx={{
          border: `1px solid ${palette.border.light}`,
          borderRadius: 3,
          bgcolor: palette.background.paper,
        }}
      >
        <CardContent>
          <Box sx={{ mb: 2 }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
                color: palette.text.primary,
                mb: 0.5,
              }}
            >
              {config.title}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: palette.text.secondary,
                mb: 1,
              }}
            >
              {config.description}
            </Typography>
            <Chip
              label={`${data.length} registros`}
              size="small"
              sx={{
                bgcolor: palette.primary.background,
                color: palette.primary.main,
              }}
            />
          </Box>

          <Box sx={{ height: 350 }}>
            <DynamicChart
              data={data}
              chartType={config.chartType as "bar" | "line" | "pie" | "horizontalBar" | "stackedBar" | "area"}
              dimensionKey={config.dimensions[0]}
              metricKeys={config.metrics}
            />
          </Box>
        </CardContent>
      </Card>
    </Grid>
  );
}

