import React from "react";
import { Paper, Typography, Box, CircularProgress } from "@mui/material";
import { palette } from "../../theme/colorPalette";

interface ChartWidgetProps {
  title: string;
  subtitle?: string;
  isLoading: boolean;
  children: React.ReactNode;
}

function ChartWidget({ title, subtitle, isLoading, children }: ChartWidgetProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        padding: { xs: 4, sm: 5, md: 6 },
        height: "100%",
        minHeight: 400,
        display: "flex",
        flexDirection: "column",
        borderRadius: 3,
        border: `1px solid ${palette.border.light}`,
        bgcolor: palette.background.paper,
        backdropFilter: "blur(10px)",
        transition: "all 0.2s ease",
        overflow: "hidden",
        maxWidth: "100%",
      }}
    >
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            color: palette.text.primary,
            fontSize: "1.125rem",
            mb: subtitle ? 0.5 : 0,
            wordWrap: "break-word",
            overflowWrap: "break-word",
            maxWidth: "100%",
            overflow: "hidden",
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            variant="body2"
            sx={{
              color: palette.text.secondary,
              fontSize: "0.875rem",
              lineHeight: 1.5,
              mt: 0.5,
              wordWrap: "break-word",
              overflowWrap: "break-word",
              maxWidth: "100%",
              overflow: "hidden",
            }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>

      {/* Content */}
      {isLoading ? (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexGrow: 1,
            minHeight: 300,
          }}
        >
          <CircularProgress size={40} sx={{ color: palette.primary.main }} />
        </Box>
      ) : (
        <Box
          sx={{
            flexGrow: 1,
            width: "100%",
            height: "100%",
            minHeight: 300,
            maxWidth: "100%",
            overflow: "hidden",
          }}
        >
          {children}
        </Box>
      )}
    </Paper>
  );
}

export default ChartWidget;
