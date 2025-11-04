import React from "react";
import {
  Paper,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
} from "@mui/material";
import { palette, getColorWithOpacity } from "../../theme/colorPalette";

interface SaleItem {
  id: number;
  product_name: string;
  store_name: string;
  channel_name: string;
  total_amount: number;
  created_at: string;
  quantity: number;
}

interface RecentSalesTableProps {
  title: string;
  sales: SaleItem[];
  isLoading?: boolean;
  maxRows?: number;
}

function RecentSalesTable({
  title,
  sales,
  isLoading = false,
  maxRows = 10,
}: RecentSalesTableProps) {
  const displaySales = sales.slice(0, maxRows);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const getChannelColor = (channel: string) => {
    const colors: Record<string, string> = {
      Presencial: palette.primary.main,
      iFood: palette.secondary.main,
      Rappi: palette.success.main,
      "Uber Eats": palette.accent.main,
      WhatsApp: palette.error.main,
      "App Próprio": palette.neutral.main,
    };
    return colors[channel] || palette.text.secondary;
  };

  return (
    <Paper
      elevation={0}
      sx={{
        padding: 4,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: 3,
        border: `1px solid ${palette.border.light}`,
        bgcolor: palette.background.paper,
        backdropFilter: "blur(10px)",
        overflow: "hidden",
        maxWidth: "100%",
      }}
    >
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            color: palette.text.primary,
            fontSize: "1.125rem",
            wordWrap: "break-word",
            overflowWrap: "break-word",
            maxWidth: "100%",
            overflow: "hidden",
          }}
        >
          {title}
        </Typography>
      </Box>

      {isLoading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress size={32} sx={{ color: palette.primary.main }} />
        </Box>
      ) : displaySales.length === 0 ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <Typography variant="body2" color={palette.text.secondary}>
            Nenhuma venda recente
          </Typography>
        </Box>
      ) : (
        <TableContainer sx={{ maxWidth: "100%", overflowX: "auto" }}>
          <Table size="small" sx={{ tableLayout: "auto", width: "100%" }}>
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    color: palette.text.primary,
                    fontSize: "0.875rem",
                    borderBottom: `2px solid ${palette.border.light}`,
                  }}
                >
                  Produto
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    color: palette.text.primary,
                    fontSize: "0.875rem",
                    borderBottom: `2px solid ${palette.border.light}`,
                  }}
                >
                  Loja
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    color: palette.text.primary,
                    fontSize: "0.875rem",
                    borderBottom: `2px solid ${palette.border.light}`,
                  }}
                >
                  Canal
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 600,
                    color: palette.text.primary,
                    fontSize: "0.875rem",
                    borderBottom: `2px solid ${palette.border.light}`,
                  }}
                >
                  Valor
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 600,
                    color: palette.text.primary,
                    fontSize: "0.875rem",
                    borderBottom: `2px solid ${palette.border.light}`,
                  }}
                >
                  Data
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {displaySales.map((sale) => (
                <TableRow
                  key={sale.id}
                  sx={{
                    "&:hover": {
                      bgcolor: palette.primary.background,
                    },
                  }}
                >
                  <TableCell
                    sx={{
                      color: palette.text.primary,
                      fontSize: "0.875rem",
                      maxWidth: { xs: "120px", sm: "200px" },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      wordWrap: "break-word",
                      overflowWrap: "break-word",
                    }}
                  >
                    {sale.product_name}
                  </TableCell>
                  <TableCell
                    sx={{
                      color: palette.text.secondary,
                      fontSize: "0.875rem",
                      maxWidth: { xs: "100px", sm: "150px" },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      wordWrap: "break-word",
                      overflowWrap: "break-word",
                    }}
                  >
                    {sale.store_name}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={sale.channel_name}
                      size="small"
                      sx={{
                        bgcolor: getChannelColor(sale.channel_name) + "15",
                        color: getChannelColor(sale.channel_name),
                        fontWeight: 500,
                        fontSize: "0.75rem",
                        height: 24,
                      }}
                    />
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      fontWeight: 600,
                      color: palette.text.primary,
                      fontSize: "0.875rem",
                      wordWrap: "break-word",
                      overflowWrap: "break-word",
                      maxWidth: "100%",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatCurrency(sale.total_amount)}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      color: palette.text.secondary,
                      fontSize: "0.75rem",
                      wordWrap: "break-word",
                      overflowWrap: "break-word",
                      maxWidth: "100%",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatDate(sale.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}

export default RecentSalesTable;

