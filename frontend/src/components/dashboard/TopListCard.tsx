import React from "react";
import {
  Paper,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  Divider,
  Button,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { palette } from "../../theme/colorPalette";

interface TopListCardProps {
  title: string;
  items: Array<{
    id: number | string;
    name: string;
    value: number;
    formatFn?: (value: number) => string;
  }>;
  maxItems?: number;
  isLoading?: boolean;
  onSeeAll?: () => void;
}

function TopListCard({
  title,
  items,
  maxItems = 5,
  isLoading = false,
  onSeeAll,
}: TopListCardProps) {
  const displayItems = items.slice(0, maxItems);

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
            mb: 1,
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
          <Typography variant="body2" color={palette.text.secondary}>
            Carregando...
          </Typography>
        </Box>
      ) : displayItems.length === 0 ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <Typography variant="body2" color={palette.text.secondary}>
            Nenhum dado disponível
          </Typography>
        </Box>
      ) : (
        <>
          <List sx={{ flexGrow: 1, p: 0 }}>
            {displayItems.map((item, index) => (
              <React.Fragment key={item.id}>
                <ListItem
                  sx={{
                    px: 0,
                    py: 1.5,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <ListItemText
                    primary={
                      <Typography
                        variant="body1"
                        sx={{
                          fontWeight: 500,
                          color: palette.text.primary,
                          fontSize: "0.875rem",
                          wordWrap: "break-word",
                          overflowWrap: "break-word",
                          maxWidth: "100%",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.name}
                      </Typography>
                    }
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: palette.text.primary,
                      fontSize: "0.875rem",
                      ml: 2,
                      wordWrap: "break-word",
                      overflowWrap: "break-word",
                      maxWidth: "100%",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                    }}
                  >
                    {item.formatFn
                      ? item.formatFn(item.value)
                      : item.value.toLocaleString("pt-BR")}
                  </Typography>
                </ListItem>
                {index < displayItems.length - 1 && (
                  <Divider sx={{ borderColor: palette.border.light }} />
                )}
              </React.Fragment>
            ))}
          </List>

          {onSeeAll && items.length > maxItems && (
            <Button
              endIcon={<ArrowForwardIcon />}
              onClick={onSeeAll}
              sx={{
                mt: 2,
                color: palette.primary.main,
                fontWeight: 600,
                textTransform: "none",
                fontSize: "0.875rem",
                "&:hover": {
                  bgcolor: palette.primary.background,
                },
              }}
            >
              Ver Todos →
            </Button>
          )}
        </>
      )}
    </Paper>
  );
}

export default TopListCard;

