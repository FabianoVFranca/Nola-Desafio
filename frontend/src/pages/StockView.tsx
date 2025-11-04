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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  TextField,
  Button,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import SearchIcon from "@mui/icons-material/Search";
import InventoryIcon from "@mui/icons-material/Inventory";
import WarningIcon from "@mui/icons-material/Warning";
import axios from "axios";
import { palette } from "../theme/colorPalette";
import { useQuery } from "@tanstack/react-query";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

interface ProductStock {
  id: number;
  product_id: number;
  product_name?: string;
  store_id: number;
  store_name?: string;
  quantity: number;
  min_stock: number;
  is_low_stock?: boolean;
  last_updated: string;
  updated_by?: string;
}

export default function StockView() {
  const [storeFilter, setStoreFilter] = useState<string>("all");
  const [productSearch, setProductSearch] = useState("");
  const [stores, setStores] = useState<any[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);

  // Buscar lojas
  useEffect(() => {
    const fetchStores = async () => {
      setLoadingStores(true);
      try {
        const response = await axios.get(`${API_URL}/api/filters/stores`);
        setStores(response.data.data || []);
      } catch (error) {
        console.error("Erro ao buscar lojas:", error);
      } finally {
        setLoadingStores(false);
      }
    };
    fetchStores();
  }, []);

  // Query para buscar estoque por loja
  const { data: stockData, isLoading: loadingStock, error: stockError } = useQuery({
    queryKey: ["stock", storeFilter],
    queryFn: async () => {
      if (storeFilter === "all" || !storeFilter) {
        // Buscar estoque baixo de todas as lojas
        const response = await axios.get(`${API_URL}/api/stock/low-stock`);
        return response.data.data || [];
      } else {
        // Buscar estoque de uma loja específica
        const response = await axios.get(`${API_URL}/api/stock/store/${storeFilter}`);
        return response.data || [];
      }
    },
    enabled: true,
  });

  // Filtrar produtos por nome
  const filteredStock = stockData?.filter((item: ProductStock) =>
    item.product_name?.toLowerCase().includes(productSearch.toLowerCase()) ||
    item.store_name?.toLowerCase().includes(productSearch.toLowerCase())
  ) || [];

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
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
          Consulta de Estoque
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
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Loja</InputLabel>
              <Select
                value={storeFilter}
                label="Loja"
                onChange={(e) => setStoreFilter(e.target.value)}
                disabled={loadingStores}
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
          <Grid item xs={12} md={8}>
            <TextField
              fullWidth
              placeholder="Buscar por produto ou loja..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: palette.text.secondary }} />,
              }}
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Resultados */}
      {loadingStock ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress sx={{ color: palette.primary.main }} />
        </Box>
      ) : stockError ? (
        <Alert severity="error">
          Erro ao carregar dados de estoque. Tente novamente.
        </Alert>
      ) : filteredStock.length === 0 ? (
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
          <InventoryIcon sx={{ fontSize: 64, color: palette.text.disabled, mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Nenhum item de estoque encontrado
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {storeFilter === "all"
              ? "Nenhum produto com estoque baixo encontrado."
              : "Nenhum produto encontrado nesta loja."}
          </Typography>
        </Paper>
      ) : (
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            borderRadius: 3,
            border: `1px solid ${palette.border.light}`,
            bgcolor: palette.background.paper,
          }}
        >
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: palette.background.light }}>
                <TableCell sx={{ fontWeight: 600, color: palette.text.primary }}>
                  Produto
                </TableCell>
                <TableCell sx={{ fontWeight: 600, color: palette.text.primary }}>
                  Loja
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, color: palette.text.primary }}>
                  Quantidade
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, color: palette.text.primary }}>
                  Estoque Mínimo
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: 600, color: palette.text.primary }}>
                  Status
                </TableCell>
                <TableCell sx={{ fontWeight: 600, color: palette.text.primary }}>
                  Atualizado em
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredStock.map((item: ProductStock) => (
                <TableRow key={`${item.product_id}-${item.store_id}`} hover>
                  <TableCell>{item.product_name || `Produto #${item.product_id}`}</TableCell>
                  <TableCell>{item.store_name || `Loja #${item.store_id}`}</TableCell>
                  <TableCell align="right">
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: item.quantity <= item.min_stock ? palette.error.main : palette.text.primary,
                      }}
                    >
                      {item.quantity.toLocaleString("pt-BR")}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    {item.min_stock.toLocaleString("pt-BR")}
                  </TableCell>
                  <TableCell align="center">
                    {item.quantity <= item.min_stock ? (
                      <Chip
                        icon={<WarningIcon />}
                        label="Estoque Baixo"
                        color="error"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    ) : (
                      <Chip
                        label="Normal"
                        color="success"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    )}
                  </TableCell>
                  <TableCell>{formatDate(item.last_updated)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}

