import React from "react";
import { Paper, Typography, Box, CircularProgress } from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { palette, getColorWithOpacity } from "../theme/colorPalette";
export const formatBRL = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return "R$ 0,00";
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};
export const formatNumber = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return "0";
  return value.toLocaleString("pt-BR");
};

interface KpiCardProps {
  title: string;
  value: number | null | undefined;
  isLoading: boolean;
  formatFn?: (value: number | null | undefined) => string;
  icon: React.ReactElement;
  iconColor?: string;
  previousValue?: number | null | undefined;
  noBorder?: boolean;
}

function KpiCard({ title, value, isLoading, formatFn, icon, iconColor = palette.primary.main, previousValue, noBorder = false }: KpiCardProps) {
  const calculateChange = (): { percent: number; isPositive: boolean } | null => {
    if (previousValue === null || previousValue === undefined) {
      return null;
    }
    if (value === null || value === undefined) {
      return null;
    }
    if (previousValue === 0 && value === 0) {
      return null;
    }
    if (previousValue === 0 && value > 0) {
      return {
        percent: 100,
        isPositive: true,
      };
    }
    if (value === 0 && previousValue > 0) {
      return {
        percent: 100,
        isPositive: false,
      };
    }
    const percent = ((value - previousValue) / previousValue) * 100;
    return {
      percent: Math.abs(percent),
      isPositive: percent >= 0,
    };
  };

  const change = calculateChange();

  return (
        <Paper
      elevation={0}
      component={noBorder ? "div" : "div"}
      sx={{
        padding: noBorder ? { xs: 0, sm: 0, md: 0 } : { xs: 4, sm: 5, md: 6 },
        paddingLeft: noBorder ? "0 !important" : undefined,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: noBorder ? 0 : 3,
        border: noBorder ? "none !important" : "none",
        bgcolor: noBorder ? "transparent" : palette.background.paper,
        backdropFilter: noBorder ? "none" : "none",
        transition: "all 0.2s ease",
        overflow: "hidden",
        maxWidth: "100%",
        margin: noBorder ? "0 !important" : undefined,
        boxShadow: noBorder ? "none !important" : "0 2px 8px rgba(0, 0, 0, 0.08)",
        outline: "none",
        marginLeft: noBorder ? "0 !important" : undefined,
        marginRight: noBorder ? "0 !important" : undefined,
        marginTop: noBorder ? "0 !important" : undefined,
        marginBottom: noBorder ? "0 !important" : undefined,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 48,
          height: 48,
          borderRadius: 2.5,
          bgcolor: getColorWithOpacity(palette.text.secondary, 0.1),
          mb: 3,
        }}
      >
        <Box
          sx={{
            color: palette.text.secondary,
            "& svg": {
              fontSize: 28,
            },
          }}
          aria-hidden="true"
        >
          {icon}
        </Box>
      </Box>

      <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <Box>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2, gap: 1 }}>
              <Typography
                variant="body2"
                sx={{
                  color: palette.text.secondary,
                  fontSize: "1rem",
                  fontWeight: 500,
                  lineHeight: 1.6,
                  wordWrap: "break-word",
                  overflowWrap: "break-word",
                  maxWidth: "100%",
                  overflow: "hidden",
                  flex: 1,
                }}
              >
                {title}
              </Typography>
            </Box>

          <Box
            sx={{
              minHeight: 56,
              display: "flex",
              alignItems: "center",
              mb: change ? 1.5 : 0,
            }}
          >
            {isLoading ? (
              <CircularProgress size={32} sx={{ color: palette.primary.main }} />
            ) : (
              <Typography
                variant="h4"
                component="p"
                sx={{
                  fontWeight: 700,
                  color: palette.text.primary,
                  fontSize: { xs: "2rem", sm: "2.5rem", md: "3rem" },
                  lineHeight: 1.3,
                  letterSpacing: "-0.02em",
                  wordWrap: "break-word",
                  overflowWrap: "break-word",
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {formatFn ? formatFn(value) : value ?? 0}
              </Typography>
            )}
          </Box>
          {change && !isLoading && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
              }}
            >
              {change.isPositive ? (
                <ArrowUpwardIcon
                  sx={{
                    fontSize: 18,
                    color: palette.success.main,
                    "aria-hidden": true,
                  }}
                />
              ) : (
                <ArrowDownwardIcon
                  sx={{
                    fontSize: 18,
                    color: palette.error.main,
                    "aria-hidden": true,
                  }}
                />
              )}
              <Typography
                variant="body2"
                sx={{
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: change.isPositive ? palette.success.main : palette.error.main,
                  lineHeight: 1.5,
                }}
              >
                {change.percent.toFixed(1)}% vs período anterior
              </Typography>
            </Box>
          )}
        </Box>
      </Box>
    </Paper>
  );
}

export default KpiCard;
