import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  TextField,
  Button,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import axios from "axios";
import { palette } from "../theme/colorPalette";
import { subDays, format } from "date-fns";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

interface PeriodProfitMargin {
  total_revenue: number;
  total_cmv: number;
  total_profit: number;
  profit_margin_percentage: number;
}

export default function ProfitMarginView() {
  const [startDate, setStartDate] = useState<Date | null>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  const [storeFilter, setStoreFilter] = useState<string>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [stores, setStores] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [profitData, setProfitData] = useState<PeriodProfitMargin | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Buscar lojas e canais
  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [storesRes, channelsRes] = await Promise.all([
          axios.get(`${API_URL}/api/filters/stores`),
          axios.get(`${API_URL}/api/filters/channels`),
        ]);
        setStores(storesRes.data.data || []);
        setChannels(channelsRes.data.data || []);
      } catch (error) {
        console.error("Erro ao buscar filtros:", error);
      }
    };
    fetchFilters();
  }, []);

  const fetchProfitData = async () => {
    if (!startDate || !endDate) return;

    setLoading(true);
    setError(null);

    try {
      const params: any = {
        start_date: format(startDate, "yyyy-MM-dd"),
        end_date: format(endDate, "yyyy-MM-dd"),
      };

      if (storeFilter !== "all") {
        params.store_id = parseInt(storeFilter);
      }

      if (channelFilter !== "all") {
        params.channel_id = parseInt(channelFilter);
      }

      const response = await axios.get(`${API_URL}/api/profit/period`, { params });
      setProfitData(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao buscar dados de margem de lucro");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startDate && endDate) {
      fetchProfitData();
    }
  }, [startDate, endDate, storeFilter, channelFilter]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(2)}%`;
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: palette.text.primary,
            fontSize: { xs: "1.5rem", md: "1.875rem" },
          }}
        >
          Margem de Lucro
        </Typography>
      </Box>

      {/* Filtros */}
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
          <Grid item xs={12} md={3}>
            <DatePicker
              label="Data Inicial"
              value={startDate}
              onChange={(newValue) => setStartDate(newValue)}
              slotProps={{
                textField: {
                  size: "small",
                  fullWidth: true,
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
          </Grid>
          <Grid item xs={12} md={3}>
            <DatePicker
              label="Data Final"
              value={endDate}
              onChange={(newValue) => setEndDate(newValue)}
              slotProps={{
                textField: {
                  size: "small",
                  fullWidth: true,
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
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Loja</InputLabel>
              <Select
                value={storeFilter}
                label="Loja"
                onChange={(e) => setStoreFilter(e.target.value)}
              >
                <MenuItem value="all">Todas as Lojas</MenuItem>
                {stores.map((store) => (
                  <MenuItem key={store.id} value={store.id.toString()}>
                    {store.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Canal</InputLabel>
              <Select
                value={channelFilter}
                label="Canal"
                onChange={(e) => setChannelFilter(e.target.value)}
              >
                <MenuItem value="all">Todos os Canais</MenuItem>
                {channels.map((channel) => (
                  <MenuItem key={channel.id} value={channel.id.toString()}>
                    {channel.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* Resultados */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress sx={{ color: palette.primary.main }} />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      ) : profitData ? (
        <Grid container spacing={3}>
          <Grid item xs={12} md={3}>
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: `1px solid ${palette.border.light}`,
                bgcolor: palette.background.paper,
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <AttachMoneyIcon sx={{ color: palette.primary.main, mr: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    Receita Total
                  </Typography>
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: palette.text.primary }}>
                  {formatCurrency(profitData.total_revenue)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: `1px solid ${palette.border.light}`,
                bgcolor: palette.background.paper,
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <TrendingDownIcon sx={{ color: palette.error.main, mr: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    CMV Total
                  </Typography>
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: palette.error.main }}>
                  {formatCurrency(profitData.total_cmv)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: `1px solid ${palette.border.light}`,
                bgcolor: palette.background.paper,
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <TrendingUpIcon sx={{ color: palette.success.main, mr: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    Lucro Total
                  </Typography>
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: palette.success.main }}>
                  {formatCurrency(profitData.total_profit)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card
              elevation={0}
              sx={{
                borderRadius: 3,
                border: `2px solid ${profitData.profit_margin_percentage >= 0 ? palette.success.main : palette.error.main}`,
                bgcolor: palette.background.paper,
              }}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <AttachMoneyIcon
                    sx={{
                      color: profitData.profit_margin_percentage >= 0 ? palette.success.main : palette.error.main,
                      mr: 1,
                    }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    Margem de Lucro
                  </Typography>
                </Box>
                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 700,
                    color: profitData.profit_margin_percentage >= 0 ? palette.success.main : palette.error.main,
                  }}
                >
                  {formatPercentage(profitData.profit_margin_percentage)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      ) : (
        <Paper
          elevation={0}
          sx={{
            p: 6,
            textAlign: "center",
            borderRadius: 3,
            border: `1px solid ${palette.border.light}`,
            bgcolor: palette.background.paper,
          }}
        >
          <AttachMoneyIcon sx={{ fontSize: 64, color: palette.text.disabled, mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Selecione um período para visualizar a margem de lucro
          </Typography>
        </Paper>
      )}
    </Box>
  );
}

