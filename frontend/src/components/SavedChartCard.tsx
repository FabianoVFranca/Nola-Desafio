// Card para exibir gráfico salvo na Vista Detalhada

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  IconButton,
  Box,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import BarChartIcon from "@mui/icons-material/BarChart";
import { SavedChart } from "../types/chart";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { palette } from "../theme/colorPalette";

interface SavedChartCardProps {
  chart: SavedChart;
  onView: (chart: SavedChart) => void;
  onEdit: (chart: SavedChart) => void;
  onDelete: (chartId: string) => void;
}

export default function SavedChartCard({
  chart,
  onView,
  onEdit,
  onDelete,
}: SavedChartCardProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleView = () => {
    handleMenuClose();
    onView(chart);
  };

  const handleEdit = () => {
    handleMenuClose();
    onEdit(chart);
  };

  const handleDeleteClick = () => {
    handleMenuClose();
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    onDelete(chart.id);
    setDeleteDialogOpen(false);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
    } catch {
      return dateString;
    }
  };

  return (
    <>
      <Card
        elevation={0}
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          borderRadius: 3,
          border: `1px solid ${palette.border.light}`,
          bgcolor: palette.background.paper,
          backdropFilter: "blur(10px)",
          transition: "all 0.3s ease",
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: "0px 12px 16px -4px rgba(16, 24, 40, 0.08), 0px 4px 6px -2px rgba(16, 24, 40, 0.03)",
            borderColor: palette.border.medium,
          },
        }}
      >
        <CardContent sx={{ flexGrow: 1 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <BarChartIcon color="primary" />
              <Typography variant="h6" component="h3" noWrap sx={{ flex: 1 }}>
                {chart.title}
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={handleMenuOpen}
              aria-label="Mais opções"
            >
              <MoreVertIcon />
            </IconButton>
          </Box>

          {chart.description && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 2, minHeight: "3em" }}
            >
              {chart.description}
            </Typography>
          )}

          <Box sx={{ mt: "auto" }}>
            <Typography variant="caption" color="text.secondary" display="block">
              Tipo: {chart.config.report_name === "kpi_summary" ? "KPIs" : "Produtos"}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Métricas: {chart.config.metrics.length}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              Criado em {formatDate(chart.createdAt)}
            </Typography>
          </Box>
        </CardContent>

        <CardActions sx={{ justifyContent: "space-between", px: 2, pb: 2 }}>
          <Button
            size="small"
            variant="contained"
            startIcon={<VisibilityIcon />}
            onClick={handleView}
            fullWidth
          >
            Visualizar
          </Button>
        </CardActions>
      </Card>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleView}>
          <VisibilityIcon sx={{ mr: 1 }} fontSize="small" />
          Visualizar
        </MenuItem>
        <MenuItem onClick={handleEdit}>
          <EditIcon sx={{ mr: 1 }} fontSize="small" />
          Editar
        </MenuItem>
        <MenuItem onClick={handleDeleteClick} sx={{ color: "error.main" }}>
          <DeleteIcon sx={{ mr: 1 }} fontSize="small" />
          Excluir
        </MenuItem>
      </Menu>

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>
            Tem certeza que deseja excluir o gráfico <strong>"{chart.title}"</strong>?
            Esta ação não pode ser desfeita.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

