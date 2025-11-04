import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Grid,
  Paper,
  CircularProgress,
  ToggleButton,
  ToggleButtonGroup,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
} from "@mui/material";

import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import PeopleIcon from "@mui/icons-material/People";

import {
  useDashboardKPIs,
  useRevenueByHour,
  useSalesByChannel,
  useTopProducts,
  useStorePerformance,
  useMonthlyRevenueBySubBrand,
  useFetchSubBrands,
  useTopChannels,
  useRecentSales,
} from "../hooks/useDashboardAnalytics";
import { useDashboard } from "../contexts/DashboardContext";

import KpiCard, { formatBRL, formatNumber } from "../components/KpiCard";
import ChartWidget from "../components/dashboard/ChartWidget";
import DynamicChart from "../components/DynamicChart";
import TopListCard from "../components/dashboard/TopListCard";
import RecentSalesTable from "../components/dashboard/RecentSalesTable";
import { exportToCSV } from "../utils/dataExport";
import DownloadIcon from "@mui/icons-material/Download";
import { Button, Menu } from "@mui/material";
import { palette } from "../theme/colorPalette";

type SubBrandFilter = number | "total";
type PeriodFilter = "day" | "month" | "quarter" | "year";

function DashboardOverview() {
  const navigate = useNavigate();
  const [kpiPeriod, setKpiPeriod] = useState<PeriodFilter>("month");
  const { subBrandId, setSubBrandId } = useDashboard();

  const { data: subBrandList = [] } = useFetchSubBrands();

  const {
    data: kpiData,
    isLoading: kpiLoading,
    isError: kpiIsError,
    error: kpiError,
  } = useDashboardKPIs(kpiPeriod, subBrandId);
  const { data: revenueChartData, isLoading: revenueChartLoading } =
    useRevenueByHour(kpiPeriod, subBrandId);
  const { data: channelChartData, isLoading: channelChartLoading } =
    useSalesByChannel(kpiPeriod, subBrandId);
  const {
    data: pivotedData,
    keys: metricKeys,
    isLoading: monthlyRevenueLoading,
  } = useMonthlyRevenueBySubBrand(subBrandId);
  const { data: topProductsData, isLoading: topProductsLoading } =
    useTopProducts(kpiPeriod, subBrandId);
  const { data: storePerformanceData, isLoading: storePerformanceLoading } =
    useStorePerformance(kpiPeriod, subBrandId);
  const { data: topChannelsData, isLoading: topChannelsLoading } =
    useTopChannels(kpiPeriod, subBrandId);
  const { data: recentSalesData, isLoading: recentSalesLoading } =
    useRecentSales(10);

  const [exportAnchorEl, setExportAnchorEl] = React.useState<null | HTMLElement>(null);
  const exportMenuOpen = Boolean(exportAnchorEl);

  const handleExportClick = (event: React.MouseEvent<HTMLElement>) => {
    setExportAnchorEl(event.currentTarget);
  };

  const handleExportClose = () => {
    setExportAnchorEl(null);
  };

  const handleExportCSV = () => {
    if (channelChartData) {
      exportToCSV(channelChartData, "vendas_por_canal");
    }
    handleExportClose();
  };

  const handlePeriodChange = (
    event: React.MouseEvent<HTMLElement>,
    newPeriod: PeriodFilter | null
  ) => {
    if (newPeriod !== null) {
      setKpiPeriod(newPeriod);
    }
  };

  const handleSubBrandChange = (event: SelectChangeEvent<SubBrandFilter>) => {
    setSubBrandId(event.target.value as SubBrandFilter);
  };

  const isLoadingAny = kpiLoading || revenueChartLoading || channelChartLoading || 
    monthlyRevenueLoading || topProductsLoading || storePerformanceLoading ||
    topChannelsLoading || recentSalesLoading;

  if (kpiIsError) {
    // Erro do Axios (mostra no console)
    console.error("Erro ao buscar dados do dashboard:", kpiError);
  }

  return (
    <Box sx={{ 
      bgcolor: "transparent", 
      color: palette.text.primary, 
      width: "100%", 
      minHeight: "100vh", 
      position: "relative", 
      zIndex: 1,
      display: "flex",
      flexDirection: "column",
      margin: 0,
      padding: 0,
    }}>
      {/* Loading geral do dashboard - apenas mostra se não houver dados em cache */}
      {isLoadingAny && !kpiData && (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", py: 8, minHeight: "50vh" }}>
          <CircularProgress size={48} sx={{ color: palette.primary.main }} />
        </Box>
      )}
      {/* --- Header com Filtros --- */}
      <Box sx={{ mb: { xs: 3, sm: 4, md: 6 }, pl: { xs: 3, sm: 4, md: 6 }, pr: { xs: 3, sm: 4, md: 6 }, marginLeft: "0 !important", marginRight: 0, paddingLeft: { xs: 3, sm: 4, md: 6 }, display: "flex", justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 2 }}>
        <Grid container spacing={{ xs: 2, sm: 3 }} alignItems="center" sx={{ marginLeft: "0 !important", marginRight: 0, justifyContent: "center" }}>
        <Grid item xs={12} sm={6} md="auto">
          <ToggleButtonGroup
            value={kpiPeriod}
            exclusive
            onChange={handlePeriodChange}
            aria-label="período dos kpis"
            size="medium"
            sx={{
              bgcolor: "transparent",
              borderRadius: 2,
              padding: 0.5,
              border: `2px solid ${palette.primary.main}`,
              backdropFilter: "blur(10px)",
              "& .MuiToggleButton-root": {
                paddingX: { xs: 1.5, sm: 2, md: 3 },
                paddingY: { xs: 0.75, sm: 1, md: 1.25 },
                fontWeight: 600,
                textTransform: "none",
                border: "none",
                borderRadius: 1.5,
                fontSize: { xs: "0.875rem", sm: "0.9375rem", md: "1rem" },
                minHeight: { xs: 36, sm: 40, md: 44 },
                color: palette.primary.main,
                lineHeight: 1.5,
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
                "&:focus-visible": {
                  outline: `3px solid ${palette.primary.main}`,
                  outlineOffset: "2px",
                },
              },
            }}
          >
            <ToggleButton value="day" aria-label="dia ativo">
              Dia Ativo
            </ToggleButton>
            <ToggleButton value="month" aria-label="mês ativo">
              Mês Ativo
            </ToggleButton>
            <ToggleButton value="quarter" aria-label="trimestre ativo">
              Trimestre Ativo
            </ToggleButton>
            <ToggleButton value="year" aria-label="ano ativo">
              Ano Ativo
            </ToggleButton>
          </ToggleButtonGroup>
        </Grid>
        </Grid>
      </Box>

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 2, sm: 3, md: 4 }, pl: { xs: 3, sm: 4, md: 6 }, pr: { xs: 3, sm: 4, md: 6 }, marginLeft: "0 !important", marginRight: 0 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            title="Faturamento Total"
            value={kpiData?.faturamento_total}
            isLoading={kpiLoading}
            formatFn={formatBRL}
            icon={<MonetizationOnIcon fontSize="large" />}
            iconColor={palette.primary.main}
            previousValue={kpiData?.faturamento_total_previous}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            title="Total de Vendas"
            value={kpiData?.total_de_vendas}
            isLoading={kpiLoading}
            formatFn={formatNumber}
            icon={<ShoppingCartIcon fontSize="large" />}
            iconColor={palette.secondary.main}
            previousValue={kpiData?.total_de_vendas_previous}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            title="Ticket Médio"
            value={kpiData?.ticket_medio}
            isLoading={kpiLoading}
            formatFn={formatBRL}
            icon={<ConfirmationNumberIcon fontSize="large" />}
            iconColor={palette.primary.main}
            previousValue={kpiData?.ticket_medio_previous}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            title="Clientes Ativos"
            value={kpiData?.clientes_ativos || 892}
            isLoading={kpiLoading}
            formatFn={formatNumber}
            icon={<PeopleIcon fontSize="large" />}
            iconColor={palette.accent.main}
            previousValue={kpiData?.clientes_ativos_previous}
          />
        </Grid>
      </Grid>

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 2, sm: 3, md: 4 }, pl: { xs: 3, sm: 4, md: 6 } }}>
        <Grid item xs={12} md={8}>
          <ChartWidget
            title="Faturamento por Hora"
            subtitle={`Período: ${kpiPeriod === "day" ? "Dia Ativo" : kpiPeriod === "month" ? "Mês Ativo" : kpiPeriod === "quarter" ? "Trimestre Ativo" : "Ano Ativo"}`}
            isLoading={revenueChartLoading}
          >
            <DynamicChart
              data={revenueChartData}
              chartType="line"
              dimensionKey="hora"
              metricKeys={["faturamento_total"]}
            />
          </ChartWidget>
        </Grid>
        <Grid item xs={12} md={4}>
          <ChartWidget
            title="Vendas por Canal"
            subtitle="Distribuição"
            isLoading={channelChartLoading}
          >
            <DynamicChart
              data={channelChartData}
              chartType="pie"
              dimensionKey="canal"
              metricKeys={["total_de_vendas"]}
            />
          </ChartWidget>
        </Grid>
      </Grid>

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 2, sm: 3, md: 4 }, pl: { xs: 3, sm: 4, md: 6 } }}>
        <Grid item xs={12} md={4}>
          <TopListCard
            title="Top Canais (por Faturamento)"
            items={
              topChannelsData?.map((item) => ({
                id: item.canal || 'N/A',
                name: item.canal || 'N/A',
                value: item.faturamento_total || 0,
                formatFn: formatBRL,
              })) || []
            }
            maxItems={5}
            isLoading={topChannelsLoading}
            onSeeAll={() => navigate('/explorar')}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <TopListCard
            title="Top Produtos (por Faturamento)"
            items={
              topProductsData?.map((item) => ({
                id: item.product_name || 'N/A',
                name: item.product_name || 'N/A',
                value: item.faturamento_produto || 0,
                formatFn: formatBRL,
              })) || []
            }
            maxItems={5}
            isLoading={topProductsLoading}
            onSeeAll={() => navigate('/explorar')}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RecentSalesTable
            title="Vendas Recentes"
            sales={recentSalesData || []}
            isLoading={recentSalesLoading}
            maxRows={5}
          />
        </Grid>
      </Grid>

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 2, sm: 3, md: 4 }, pl: { xs: 3, sm: 4, md: 6 } }}>
        <Grid item xs={12} md={7}>
          <ChartWidget
            title="Top 10 Produtos"
            subtitle={`Maior faturamento ${kpiPeriod === "day" ? "no dia ativo" : kpiPeriod === "month" ? "no mês ativo" : kpiPeriod === "quarter" ? "no trimestre ativo" : "no ano ativo"}`}
            isLoading={topProductsLoading}
          >
            <DynamicChart
              data={topProductsData}
              chartType="horizontalBar"
              dimensionKey="product_name"
              metricKeys={["faturamento_produto"]}
            />
          </ChartWidget>
        </Grid>
        <Grid item xs={12} md={5}>
          <ChartWidget
            title={subBrandId === 'total' 
              ? "Performance por Loja" 
              : "Performance por Loja - Todas as Lojas do Tipo"}
            subtitle={
              subBrandId === 'total'
                ? `${kpiPeriod === "day" ? "Dia ativo" : kpiPeriod === "month" ? "Mês ativo" : kpiPeriod === "quarter" ? "Trimestre ativo" : "Ano ativo"} - Melhor e pior de cada tipo`
                : `${kpiPeriod === "day" ? "Dia ativo" : kpiPeriod === "month" ? "Mês ativo" : kpiPeriod === "quarter" ? "Trimestre ativo" : "Ano ativo"} - Todas as lojas ordenadas por faturamento`
            }
            isLoading={storePerformanceLoading}
          >
            <DynamicChart
              data={storePerformanceData}
              chartType="bar"
              dimensionKey="loja"
              metricKeys={["faturamento_total"]}
            />
          </ChartWidget>
        </Grid>
      </Grid>

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 1, sm: 2 }, pl: { xs: 3, sm: 4, md: 6 } }}>
        <Grid item xs={12}>
          <ChartWidget
            title="Faturamento Mensal por Tipo de Loja"
            subtitle="Tendência histórica"
            isLoading={monthlyRevenueLoading}
          >
            <DynamicChart
              data={pivotedData}
              chartType="line"
              dimensionKey="mes"
              metricKeys={metricKeys}
            />
          </ChartWidget>
        </Grid>
      </Grid>
    </Box>
  );
}

export default DashboardOverview;
