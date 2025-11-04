// Página Vista Detalhada - Lista de gráficos salvos

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Grid,
  Paper,
  CircularProgress,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import SavedChartCard from "../components/SavedChartCard";
import DynamicChart from "../components/DynamicChart";
import ChartWidget from "../components/dashboard/ChartWidget";
import { useSavedCharts } from "../hooks/useSavedCharts";
import { SavedChart } from "../types/chart";
import { exportChartAsPNG, exportChartAsPDF } from "../utils/chartExport";
import axios from "axios";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import ImageIcon from "@mui/icons-material/Image";
import { palette } from "../theme/colorPalette";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function DetailedView() {
  const navigate = useNavigate();
  const { charts, loading, error, deleteChart, reloadCharts } = useSavedCharts();
  const [viewingChart, setViewingChart] = useState<SavedChart | null>(null);
  const [chartData, setChartData] = useState<any[] | null>(null);
  const [loadingChart, setLoadingChart] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });

  // Estados para busca e filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  // Filtra gráficos baseado na busca e tipo
  const filteredCharts = charts.filter((chart) => {
    const matchesSearch = 
      searchQuery === "" ||
      chart.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (chart.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    
    const matchesType =
      filterType === "all" ||
      chart.config.report_name === filterType;

    return matchesSearch && matchesType;
  });

  const handleViewChart = async (chart: SavedChart) => {
    setViewingChart(chart);
    setChartData(null);
    setChartError(null);
    setLoadingChart(true);

    try {
      // Monta a query a partir da configuração salva
      const query = {
        report_name: chart.config.report_name,
        metrics: chart.config.metrics,
        dimensions: chart.config.dimensions,
        filters: chart.config.filters,
        order_by: chart.config.order_by,
        limit: chart.config.limit || 100,
      };

      const response = await axios.post(`${API_URL}/api/query`, query);
      setChartData(response.data.data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao carregar dados do gráfico";
      setChartError(message);
      console.error(err);
    } finally {
      setLoadingChart(false);
    }
  };

  const handleEditChart = (chart: SavedChart) => {
    // Navega para Explorar com a configuração pré-preenchida
    // Por enquanto, vamos usar um estado global ou navegação com state
    navigate("/explorar", { state: { chartToEdit: chart } });
  };

  const handleDeleteChart = async (chartId: string) => {
    try {
      await deleteChart(chartId);
      setSnackbar({
        open: true,
        message: "Gráfico excluído com sucesso!",
        severity: "success",
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : "Erro ao excluir gráfico",
        severity: "error",
      });
    }
  };

  const handleCloseViewDialog = () => {
    setViewingChart(null);
    setChartData(null);
    setChartError(null);
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "400px" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4, flexWrap: "wrap", gap: 2 }}>
        <Typography 
          variant="h4"
          sx={{
            fontWeight: 700,
            color: palette.text.primary,
            fontSize: { xs: "1.5rem", md: "1.875rem" },
          }}
        >
          Vista Detalhada
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/explorar")}
          sx={{
            bgcolor: palette.primary.main,
            color: palette.neutral.main,
            borderRadius: 2,
            px: 3,
            py: 1,
            fontSize: "0.875rem",
            fontWeight: 600,
            textTransform: "none",
            border: `2px solid ${palette.primary.main}`,
            "&:hover": {
              bgcolor: palette.primary.dark,
              boxShadow: "0px 4px 8px -2px rgba(16, 24, 40, 0.1), 0px 2px 4px -2px rgba(16, 24, 40, 0.06)",
            },
          }}
        >
          Criar Novo Gráfico
        </Button>
      </Box>

      {/* Barra de busca e filtros */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 3, 
          mb: 4,
          borderRadius: 3,
          border: `1px solid ${palette.border.light}`,
          bgcolor: palette.background.paper,
          backdropFilter: "blur(10px)",
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              placeholder="Buscar por título ou descrição..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
                endAdornment: searchQuery && (
                  <InputAdornment position="end">
                    <Button
                      size="small"
                      onClick={() => setSearchQuery("")}
                      sx={{ minWidth: "auto", p: 0.5 }}
                    >
                      <ClearIcon fontSize="small" />
                    </Button>
                  </InputAdornment>
                ),
              }}
              size="small"
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Tipo de Análise</InputLabel>
              <Select
                value={filterType}
                label="Tipo de Análise"
                onChange={(e: SelectChangeEvent<string>) => setFilterType(e.target.value)}
              >
                <MenuItem value="all">Todos</MenuItem>
                <MenuItem value="kpi_summary">KPIs</MenuItem>
                <MenuItem value="product_performance">Performance de Produtos</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <Typography variant="body2" color="text.secondary">
              {filteredCharts.length} de {charts.length} gráfico{charts.length !== 1 ? "s" : ""}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {charts.length === 0 ? (
        <Paper
          elevation={3}
          sx={{
            padding: 6,
            textAlign: "center",
            bgcolor: "grey.50",
          }}
        >
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Nenhum gráfico salvo ainda
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Comece criando e salvando gráficos na página Explorar
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/explorar")}
          >
            Ir para Explorar
          </Button>
        </Paper>
      ) : filteredCharts.length === 0 ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Nenhum gráfico encontrado
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Tente ajustar os filtros de busca
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {filteredCharts.map((chart) => (
            <Grid item xs={12} sm={6} md={4} key={chart.id}>
              <SavedChartCard
                chart={chart}
                onView={handleViewChart}
                onEdit={handleEditChart}
                onDelete={handleDeleteChart}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {/* Dialog para visualizar gráfico */}
      <Dialog
        open={Boolean(viewingChart)}
        onClose={handleCloseViewDialog}
        maxWidth="lg"
        fullWidth
      >
        {viewingChart && (
          <>
            <DialogTitle>
              <Typography variant="h6">{viewingChart.title}</Typography>
              {viewingChart.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  {viewingChart.description}
                </Typography>
              )}
            </DialogTitle>
            <DialogContent>
              {loadingChart ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : chartError ? (
                <Alert severity="error">{chartError}</Alert>
              ) : chartData && chartData.length > 0 ? (
                <Box sx={{ mt: 2 }} id={`chart-${viewingChart.id}`}>
                  <DynamicChart
                    data={chartData}
                    dimensionKey={viewingChart.config.dimensions[0]}
                    metricKeys={viewingChart.config.metrics}
                    chartType={viewingChart.config.chartType}
                  />
                </Box>
              ) : (
                <Alert severity="info">Nenhum dado encontrado para este gráfico.</Alert>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseViewDialog}>Fechar</Button>
              {chartData && chartData.length > 0 && (
                <>
                  <Button
                    startIcon={<ImageIcon />}
                    onClick={async () => {
                      try {
                        await exportChartAsPNG(`chart-${viewingChart.id}`, viewingChart.title);
                        setSnackbar({
                          open: true,
                          message: "Gráfico exportado como PNG!",
                          severity: "success",
                        });
                      } catch (err) {
                        setSnackbar({
                          open: true,
                          message: err instanceof Error ? err.message : "Erro ao exportar",
                          severity: "error",
                        });
                      }
                    }}
                  >
                    PNG
                  </Button>
                  <Button
                    startIcon={<PictureAsPdfIcon />}
                    onClick={async () => {
                      try {
                        await exportChartAsPDF(`chart-${viewingChart.id}`, viewingChart.title, viewingChart.title);
                        setSnackbar({
                          open: true,
                          message: "Gráfico exportado como PDF!",
                          severity: "success",
                        });
                      } catch (err) {
                        setSnackbar({
                          open: true,
                          message: err instanceof Error ? err.message : "Erro ao exportar",
                          severity: "error",
                        });
                      }
                    }}
                  >
                    PDF
                  </Button>
                </>
              )}
              <Button
                variant="contained"
                onClick={() => handleEditChart(viewingChart)}
              >
                Editar
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

