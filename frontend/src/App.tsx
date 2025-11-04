import React from "react";
import { Routes, Route, Link as RouterLink, useLocation } from "react-router-dom";
import {
  Box,
  CssBaseline,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  Avatar,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import SearchIcon from "@mui/icons-material/Search";
import BarChartIcon from "@mui/icons-material/BarChart";
import MenuIcon from "@mui/icons-material/Menu";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import DownloadIcon from "@mui/icons-material/Download";

import DashboardOverview from "./pages/DashboardOverview";
import ReportBuilder from "./pages/ReportBuilder";
import DetailedView from "./pages/DetailedView";
import AdvancedInsights from "./pages/AdvancedInsights";
import ErrorBoundary from "./components/ErrorBoundary";
import { palette, getColorWithOpacity } from "./theme/colorPalette";
import { useDashboard } from "./contexts/DashboardContext";
import { useFetchSubBrands } from "./hooks/useDashboardAnalytics";

const drawerWidth = 290;
const collapsedDrawerWidth = 90;

function App() {
  const location = useLocation();
  const [sidebarExpanded, setSidebarExpanded] = React.useState(true);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { subBrandId, setSubBrandId } = useDashboard();
  const { data: subBrandList = [] } = useFetchSubBrands();

  const isActive = (path: string) => location.pathname === path;

  const toggleSidebar = () => {
    setSidebarExpanded(!sidebarExpanded);
  };

  const handleMobileToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <Box sx={{ 
      display: "flex", 
      minHeight: "100vh", 
      bgcolor: palette.background.dark,
      margin: 0,
      padding: 0,
      width: "100%",
      position: "relative",
    }}>
      <CssBaseline />

      {/* Modern Sidebar */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleMobileToggle}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: { xs: "block", sm: "none" },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: drawerWidth,
            borderRight: `1px solid ${palette.border.light}`,
            bgcolor: palette.background.default,
          },
        }}
      >
        {/* Sidebar content for mobile - same as desktop */}
        <Box
          sx={{
            px: 3,
            py: 4,
            borderBottom: `1px solid ${palette.border.light}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start",
            minHeight: 72,
          }}
        >
          <Box>
            <Typography
              variant="h5"
              component={RouterLink}
              to="/"
              onClick={handleMobileToggle}
              sx={{
                fontWeight: 700,
                background: palette.primary.gradient,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                textDecoration: "none",
                display: "block",
                fontSize: "1.5rem",
              }}
            >
              Analytics Restaurantes
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: palette.text.secondary,
                mt: 0.5,
                display: "block",
                fontSize: "0.875rem",
                lineHeight: 1.5,
              }}
            >
              Challenge Brand
            </Typography>
          </Box>
        </Box>
        <Box sx={{ px: 2, py: 3, flexGrow: 1, overflowY: "auto" }}>
          <Typography
            variant="caption"
            sx={{
              px: 2,
              py: 1,
              color: palette.text.secondary,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              fontSize: "0.875rem",
              display: "block",
              mb: 1,
              lineHeight: 1.5,
            }}
          >
            Menu
          </Typography>
          <List sx={{ mt: 1 }}>
            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/"
                onClick={handleMobileToggle}
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: "flex-start",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                    border: `2px solid ${palette.primary.main}`,
                  },
                  "&:hover": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                  },
                  border: `2px solid ${palette.primary.main}`,
                  color: isActive("/") ? "#ffffff" : "#000000",
                  bgcolor: isActive("/") ? palette.primary.main : "transparent",
                }}
                selected={isActive("/")}
              >
                <ListItemIcon sx={{ minWidth: 44, justifyContent: "center", color: isActive("/") ? palette.primary.main : "#000000" }}>
                  <DashboardIcon />
                </ListItemIcon>
                <ListItemText
                  primary="Visão Geral"
                  primaryTypographyProps={{
                    fontSize: "1rem",
                    fontWeight: isActive("/") ? 600 : 500,
                    color: isActive("/") ? palette.primary.main : "#000000",
                  }}
                />
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/explorar"
                onClick={handleMobileToggle}
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: "flex-start",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                    border: `2px solid ${palette.primary.main}`,
                  },
                  "&:hover": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                  },
                  border: `2px solid ${palette.primary.main}`,
                  color: isActive("/explorar") ? "#ffffff" : "#000000",
                  bgcolor: isActive("/explorar") ? palette.primary.main : "transparent",
                }}
                selected={isActive("/explorar")}
              >
                <ListItemIcon sx={{ minWidth: 44, justifyContent: "center", color: isActive("/explorar") ? palette.primary.main : "#000000" }}>
                  <SearchIcon />
                </ListItemIcon>
                <ListItemText
                  primary="Explorar"
                  primaryTypographyProps={{
                    fontSize: "0.875rem",
                    fontWeight: isActive("/explorar") ? 600 : 500,
                    color: isActive("/explorar") ? palette.primary.main : "#000000",
                  }}
                />
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/vista-detalhada"
                onClick={handleMobileToggle}
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: "flex-start",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                    border: `2px solid ${palette.primary.main}`,
                  },
                  "&:hover": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                  },
                  border: `2px solid ${palette.primary.main}`,
                  color: isActive("/vista-detalhada") ? "#ffffff" : "#000000",
                  bgcolor: isActive("/vista-detalhada") ? palette.primary.main : "transparent",
                }}
                selected={isActive("/vista-detalhada")}
              >
                <ListItemIcon sx={{ minWidth: 44, justifyContent: "center", color: isActive("/vista-detalhada") ? palette.primary.main : "#000000" }}>
                  <BarChartIcon />
                </ListItemIcon>
                <ListItemText
                  primary="Vista Detalhada"
                  primaryTypographyProps={{
                    fontSize: "0.875rem",
                    fontWeight: isActive("/vista-detalhada") ? 600 : 500,
                    color: isActive("/vista-detalhada") ? palette.primary.main : "#000000",
                  }}
                />
              </ListItemButton>
            </ListItem>

            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/insights-avancados"
                onClick={handleMobileToggle}
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: "flex-start",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                    border: `2px solid ${palette.primary.main}`,
                  },
                  "&:hover": {
                    bgcolor: palette.primary.main,
                    color: "#ffffff",
                  },
                  border: `2px solid ${palette.primary.main}`,
                  color: isActive("/insights-avancados") ? "#ffffff" : "#000000",
                  bgcolor: isActive("/insights-avancados") ? palette.primary.main : "transparent",
                }}
                selected={isActive("/insights-avancados")}
              >
                <ListItemIcon sx={{ minWidth: 44, justifyContent: "center", color: isActive("/insights-avancados") ? palette.primary.main : "#000000" }}>
                  <BarChartIcon />
                </ListItemIcon>
                <ListItemText
                  primary="Insights Avançados"
                  primaryTypographyProps={{
                    fontSize: "0.875rem",
                    fontWeight: isActive("/insights-avancados") ? 600 : 500,
                    color: isActive("/insights-avancados") ? palette.primary.main : "#000000",
                  }}
                />
              </ListItemButton>
            </ListItem>
          </List>
        </Box>
      </Drawer>
      <Drawer
        variant="permanent"
            open={true}
            sx={{
              display: { xs: "none", sm: "block" },
              width: sidebarExpanded ? drawerWidth : collapsedDrawerWidth,
              flexShrink: 0,
              transition: "width 0.3s ease-in-out",
              "& .MuiDrawer-paper": {
                width: sidebarExpanded ? drawerWidth : collapsedDrawerWidth,
                boxSizing: "border-box",
                borderRight: "none",
                bgcolor: palette.primary.main,
                boxShadow: "none",
                transition: "width 0.3s ease-in-out",
                overflowX: "hidden",
                position: "fixed",
                top: 0,
                left: 0,
                height: "100vh",
                margin: 0,
                padding: 0,
                border: "none",
                outline: "none",
                zIndex: 1200,
              },
              "& + *": {
                marginLeft: "0 !important",
                paddingLeft: "0 !important",
              },
            }}
      >
        {/* Logo/Brand Section */}
        <Box
          sx={{
            px: 3,
            py: 4,
            borderBottom: `1px solid ${palette.border.light}`,
            display: "flex",
            alignItems: "center",
            justifyContent: sidebarExpanded ? "flex-start" : "center",
            minHeight: 72,
            bgcolor: palette.background.default,
          }}
        >
          {sidebarExpanded ? (
            <Box>
              <Typography
                variant="h5"
                component={RouterLink}
                to="/"
                sx={{
                  fontWeight: 700,
                  color: palette.text.primary,
                  textDecoration: "none",
                  display: "block",
                  fontSize: "1.5rem",
                }}
              >
                Analytics Restaurantes
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: palette.text.secondary,
                  mt: 0.5,
                  display: "block",
                  fontSize: "0.875rem",
                  lineHeight: 1.5,
                }}
              >
                Challenge Brand
              </Typography>
            </Box>
          ) : (
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 2,
                background: palette.primary.gradient,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Typography
                sx={{
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                }}
              >
                AR
              </Typography>
            </Box>
          )}
        </Box>

        {/* Navigation */}
        <Box sx={{ 
          px: { xs: 1, sm: 2 }, 
          py: { xs: 2, sm: 3 }, 
          flexGrow: 1, 
          overflowY: "auto",
          bgcolor: palette.background.default,
        }}>
          {sidebarExpanded && (
              <Typography
                variant="caption"
                sx={{
                  px: 2,
                  py: 1,
                  color: palette.text.secondary,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontSize: "0.875rem",
                  display: "block",
                  mb: 1,
                  lineHeight: 1.5,
                }}
              >
                Menu
              </Typography>
          )}
          <List sx={{ mt: sidebarExpanded ? 1 : 0 }}>
            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/"
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: sidebarExpanded ? "flex-start" : "center",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.background,
                    color: palette.primary.main,
                    border: `1px solid ${palette.primary.main}`,
                    "&:hover": {
                      bgcolor: palette.primary.hover,
                    },
                    "& .MuiListItemIcon-root": {
                      color: palette.primary.main,
                    },
                  },
                  "&:hover": {
                    bgcolor: palette.background.light,
                    color: palette.text.primary,
                    "& .MuiListItemIcon-root": {
                      color: palette.text.primary,
                    },
                  },
                  border: `1px solid ${palette.border.light}`,
                  color: palette.text.primary,
                  bgcolor: "transparent",
                  "&:focus-visible": {
                    outline: `3px solid ${palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
                selected={isActive("/")}
              >
                <ListItemIcon
                  sx={{
                    minWidth: sidebarExpanded ? 44 : "auto",
                    justifyContent: "center",
                    color: isActive("/") ? palette.primary.main : "#000000",
                  }}
                >
                  <DashboardIcon />
                </ListItemIcon>
                {sidebarExpanded && (
                  <ListItemText
                    primary="Visão Geral"
                    primaryTypographyProps={{
                      fontSize: "1rem",
                      fontWeight: isActive("/") ? 600 : 500,
                      color: isActive("/") ? palette.primary.main : "#000000",
                      lineHeight: 1.5,
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>

            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/explorar"
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: sidebarExpanded ? "flex-start" : "center",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.background,
                    color: palette.primary.main,
                    border: `1px solid ${palette.primary.main}`,
                    "&:hover": {
                      bgcolor: palette.primary.hover,
                    },
                    "& .MuiListItemIcon-root": {
                      color: palette.primary.main,
                    },
                  },
                  "&:hover": {
                    bgcolor: palette.background.light,
                    color: palette.text.primary,
                    "& .MuiListItemIcon-root": {
                      color: palette.text.primary,
                    },
                  },
                  border: `1px solid ${palette.border.light}`,
                  color: palette.text.primary,
                  bgcolor: "transparent",
                  "&:focus-visible": {
                    outline: `3px solid ${palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
                selected={isActive("/explorar")}
              >
                <ListItemIcon
                  sx={{
                    minWidth: sidebarExpanded ? 44 : "auto",
                    justifyContent: "center",
                    color: isActive("/explorar") ? palette.primary.main : "#000000",
                  }}
                >
                  <SearchIcon />
                </ListItemIcon>
                {sidebarExpanded && (
                  <ListItemText
                    primary="Explorar"
                    primaryTypographyProps={{
                      fontSize: "0.875rem",
                      fontWeight: isActive("/explorar") ? 600 : 500,
                      color: isActive("/explorar") ? palette.primary.main : "#000000",
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>

            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/vista-detalhada"
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: sidebarExpanded ? "flex-start" : "center",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.background,
                    color: palette.primary.main,
                    border: `1px solid ${palette.primary.main}`,
                    "&:hover": {
                      bgcolor: palette.primary.hover,
                    },
                    "& .MuiListItemIcon-root": {
                      color: palette.primary.main,
                    },
                  },
                  "&:hover": {
                    bgcolor: palette.background.light,
                    color: palette.text.primary,
                    "& .MuiListItemIcon-root": {
                      color: palette.text.primary,
                    },
                  },
                  border: `1px solid ${palette.border.light}`,
                  color: palette.text.primary,
                  bgcolor: "transparent",
                  "&:focus-visible": {
                    outline: `3px solid ${palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
                selected={isActive("/vista-detalhada")}
              >
                <ListItemIcon
                  sx={{
                    minWidth: sidebarExpanded ? 44 : "auto",
                    justifyContent: "center",
                    color: isActive("/vista-detalhada") ? palette.primary.main : "#000000",
                  }}
                >
                  <BarChartIcon />
                </ListItemIcon>
                {sidebarExpanded && (
                  <ListItemText
                    primary="Vista Detalhada"
                    primaryTypographyProps={{
                      fontSize: "0.875rem",
                      fontWeight: isActive("/vista-detalhada") ? 600 : 500,
                      color: isActive("/vista-detalhada") ? palette.primary.main : "#000000",
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>

            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to="/insights-avancados"
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  minHeight: 44,
                  justifyContent: sidebarExpanded ? "flex-start" : "center",
                  "&.Mui-selected": {
                    bgcolor: palette.primary.background,
                    color: palette.primary.main,
                    border: `1px solid ${palette.primary.main}`,
                    "&:hover": {
                      bgcolor: palette.primary.hover,
                    },
                    "& .MuiListItemIcon-root": {
                      color: palette.primary.main,
                    },
                  },
                  "&:hover": {
                    bgcolor: palette.background.light,
                    color: palette.text.primary,
                    "& .MuiListItemIcon-root": {
                      color: palette.text.primary,
                    },
                  },
                  border: `1px solid ${palette.border.light}`,
                  color: palette.text.primary,
                  bgcolor: "transparent",
                  "&:focus-visible": {
                    outline: `3px solid ${palette.primary.main}`,
                    outlineOffset: "2px",
                  },
                }}
                selected={isActive("/insights-avancados")}
              >
                <ListItemIcon
                  sx={{
                    minWidth: sidebarExpanded ? 44 : "auto",
                    justifyContent: "center",
                    color: isActive("/insights-avancados") ? palette.primary.main : "#000000",
                  }}
                >
                  <BarChartIcon />
                </ListItemIcon>
                {sidebarExpanded && (
                  <ListItemText
                    primary="Insights Avançados"
                    primaryTypographyProps={{
                      fontSize: "0.875rem",
                      fontWeight: isActive("/insights-avancados") ? 600 : 500,
                      color: isActive("/insights-avancados") ? palette.primary.main : "#000000",
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>

          </List>
        </Box>
      </Drawer>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { 
            xs: "100%", 
            sm: `calc(100% - ${sidebarExpanded ? drawerWidth : collapsedDrawerWidth}px)` 
          },
          bgcolor: palette.background.dark,
          minHeight: "100vh",
          transition: "width 0.3s ease-in-out, margin-left 0.3s ease-in-out",
          ml: { xs: 0, sm: `${sidebarExpanded ? drawerWidth : collapsedDrawerWidth}px` },
          margin: 0,
          padding: 0,
          marginLeft: { xs: 0, sm: `${sidebarExpanded ? drawerWidth : collapsedDrawerWidth}px` },
          paddingLeft: "0 !important",
          position: "absolute",
          left: { xs: 0, sm: `${sidebarExpanded ? drawerWidth : collapsedDrawerWidth}px` },
          top: 0,
          right: 0,
        }}
      >
        {/* Modern AppBar/Header */}
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            bgcolor: palette.background.paper,
            borderBottom: `1px solid ${palette.border.light}`,
            color: palette.text.primary,
            backdropFilter: "blur(10px)",
            zIndex: 1100,
            left: 0,
            width: "100%",
            transition: "width 0.3s ease-in-out",
          }}
        >
              <Toolbar
                sx={{
                  justifyContent: "space-between",
                  px: { xs: 1, sm: 2, md: 3, lg: 6 },
                  py: { xs: 1, sm: 2 },
                  minHeight: { xs: "60px !important", sm: "72px !important" },
                  flexWrap: { xs: "wrap", sm: "nowrap" },
                  gap: { xs: 1, sm: 2 },
                  position: "relative",
                }}
              >
            {/* Left: Menu Toggle & Search */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <IconButton
                onClick={() => {
                  if (window.innerWidth < 600) {
                    handleMobileToggle();
                  } else {
                    toggleSidebar();
                  }
                }}
                sx={{
                    color: palette.primary.main,
                    border: `2px solid ${palette.primary.main}`,
                    bgcolor: "transparent",
                  borderRadius: 2,
                  width: 44,
                  height: 44,
                      "&:hover": {
                        bgcolor: palette.primary.main,
                        color: "#ffffff",
                        borderColor: palette.primary.main,
                      },
                      "&:focus-visible": {
                        outline: `3px solid ${palette.primary.main}`,
                        outlineOffset: "2px",
                      },
                }}
              >
                <MenuIcon />
              </IconButton>

              {/* Search Bar */}
                  <Box
                    sx={{
                      position: "relative",
                      display: { xs: "none", md: "block" },
                      width: { md: 300, lg: 430 },
                    }}
                  >
                <SearchIcon
                  sx={{
                    position: "absolute",
                    left: 16,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: palette.text.secondary,
                    fontSize: 22,
                    zIndex: 1,
                  }}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder="Search or type command..."
                  aria-label="Search"
                  style={{
                    width: "100%",
                    height: 44,
                    paddingLeft: 48,
                    paddingRight: 100,
                    borderRadius: 8,
                        border: `2px solid ${palette.border.default}`,
                    fontSize: "16px",
                    color: palette.text.primary,
                    backgroundColor: palette.background.paper,
                    outline: "none",
                    lineHeight: "1.5",
                  }}
                      onFocus={(e) => {
                        e.target.style.borderColor = palette.primary.main;
                        e.target.style.boxShadow = `0 0 0 3px ${palette.primary.background}`;
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = palette.border.default;
                        e.target.style.boxShadow = "none";
                      }}
                />
                <Box
                  sx={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    display: "flex",
                    alignItems: "center",
                    gap: 0.5,
                    px: 1,
                    py: 0.5,
                    borderRadius: 2,
                        border: `1px solid ${palette.border.light}`,
                        bgcolor: palette.background.light,
                        fontSize: "0.75rem",
                        color: palette.text.secondary,
                  }}
                >
                  <span>⌘</span>
                  <span>K</span>
                </Box>
              </Box>
            </Box>

            {/* Right: Tipo de Loja & User Avatar */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              {/* Tipo de Loja Dropdown */}
              <FormControl
                variant="outlined"
                size="small"
                sx={{
                  minWidth: { xs: 150, sm: 180, md: 220 },
                  display: { xs: "none", md: "block" },
                  "& .MuiOutlinedInput-root": {
                    bgcolor: palette.background.paper,
                    borderRadius: 2,
                    "& fieldset": {
                      borderColor: palette.primary.main,
                      borderWidth: "2px",
                    },
                    "&:hover fieldset": {
                      borderColor: palette.primary.main,
                    },
                    "&.Mui-focused fieldset": {
                      borderColor: palette.primary.main,
                      borderWidth: "2px",
                    },
                  },
                  "& .MuiInputLabel-root": {
                    fontSize: "0.875rem",
                    color: palette.text.primary,
                  },
                  "& .MuiSelect-select": {
                    fontSize: "0.875rem",
                    color: palette.text.primary,
                    minHeight: 40,
                    lineHeight: 1.5,
                  },
                }}
              >
                <InputLabel sx={{ color: palette.text.primary, fontSize: "0.875rem", fontWeight: 500 }}>
                  Tipo de Loja
                </InputLabel>
                <Select
                  value={subBrandId}
                  onChange={(e) => setSubBrandId(e.target.value as number | "total")}
                  label="Tipo de Loja"
                >
                  <MenuItem value="total">
                    <em>Todas as Lojas (Total)</em>
                  </MenuItem>
                  {subBrandList.map((subBrand) => (
                    <MenuItem key={subBrand.id} value={subBrand.id}>
                      {subBrand.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box sx={{ textAlign: "right", display: { xs: "none", sm: "block" } }}>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 500,
                    color: palette.text.primary,
                    fontSize: "0.875rem",
                    lineHeight: 1.2,
                  }}
                >
                  Maria Silva
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: palette.text.secondary,
                    fontSize: "0.75rem",
                    lineHeight: 1.2,
                  }}
                >
                  Administradora
                </Typography>
              </Box>
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  background: palette.primary.gradient,
                  fontWeight: 600,
                  fontSize: "0.875rem",
                }}
              >
                MS
              </Avatar>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <Box sx={{ 
          pt: { xs: 3, sm: 4, md: 6 },
          pr: { xs: 3, sm: 4, md: 6 },
          pb: { xs: 3, sm: 4, md: 6 },
          pl: { xs: 3, sm: 4, md: 6 },
          bgcolor: "transparent", 
          color: palette.text.primary, 
          width: "100%", 
          minHeight: "100vh",
          position: "relative",
          zIndex: 1,
          maxWidth: "100%",
          margin: 0,
          marginLeft: "0 !important",
          paddingLeft: { xs: 3, sm: 4, md: 6 },
          paddingRight: { xs: 3, sm: 4, md: 6 },
        }}>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<DashboardOverview />} />
              <Route path="/explorar" element={<ReportBuilder />} />
              <Route path="/vista-detalhada" element={<DetailedView />} />
              <Route path="/insights-avancados" element={<AdvancedInsights />} />
            </Routes>
          </ErrorBoundary>
        </Box>
      </Box>
    </Box>
  );
}

export default App;
