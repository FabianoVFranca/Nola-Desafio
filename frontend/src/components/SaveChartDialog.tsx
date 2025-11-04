// Modal para salvar gráfico

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
} from "@mui/material";
import { SavedChartConfig } from "../types/chart";

interface SaveChartDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, description?: string) => void;
  config: SavedChartConfig;
  isLoading?: boolean;
  initialTitle?: string;
  initialDescription?: string;
}

export default function SaveChartDialog({
  open,
  onClose,
  onSave,
  config,
  isLoading = false,
  initialTitle = "",
  initialDescription = "",
}: SaveChartDialogProps) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [error, setError] = useState<string | null>(null);

  // Atualiza os campos quando o dialog abre com valores iniciais
  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setDescription(initialDescription);
      setError(null);
    }
  }, [open, initialTitle, initialDescription]);

  const handleSave = () => {
    if (!title.trim()) {
      setError("O título é obrigatório");
      return;
    }

    setError(null);
    onSave(title.trim(), description.trim() || undefined);
    
    // Limpa os campos após salvar
    setTitle("");
    setDescription("");
  };

  const handleClose = () => {
    setTitle("");
    setDescription("");
    setError(null);
    onClose();
  };

  // Previne fechar acidentalmente durante loading
  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isLoading) {
      handleClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleBackdropClick}
      maxWidth="sm"
      fullWidth
      disableEscapeKeyDown={isLoading}
    >
      <DialogTitle>
        <Typography variant="h6" component="div">
          Salvar Gráfico
        </Typography>
      </DialogTitle>
      
      <DialogContent>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          <TextField
            label="Título do Gráfico"
            fullWidth
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            error={!!error}
            helperText={error || "Dê um nome descritivo para este gráfico"}
            disabled={isLoading}
            autoFocus
          />

          <TextField
            label="Descrição (Opcional)"
            fullWidth
            multiline
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Adicione uma descrição ou notas sobre este gráfico..."
            disabled={isLoading}
          />

          <Box sx={{ mt: 1, p: 2, bgcolor: "grey.50", borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
              <strong>Resumo da configuração:</strong>
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Tipo: {config.report_name === "kpi_summary" ? "KPIs" : "Performance de Produtos"}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Métricas: {config.metrics.join(", ")}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Dimensão: {config.dimensions[0] || "N/A"}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Tipo de gráfico: {config.chartType}
            </Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isLoading}>
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={!title.trim() || isLoading}
        >
          {isLoading ? "Salvando..." : "Salvar Gráfico"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

