export const hexToRgb = (hex: string): [number, number, number] | null => {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
  hex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);

  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16),
      ]
    : null;
};

export const hexToRgba = (hex: string, alpha: number): string => {
  const rgb = hexToRgb(hex);
  if (rgb) {
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
  }
  console.warn(`Invalid hex color: ${hex}. Returning default rgba(0,0,0,${alpha})`);
  return `rgba(0,0,0,${alpha})`;
};

export const adjustSaturation = (hex: string, saturation: number): string => {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  
  const [r, g, b] = rgb;
  const gray = r * 0.299 + g * 0.587 + b * 0.114;
  const alpha = saturation;
  
  const newR = Math.round(gray + alpha * (r - gray));
  const newG = Math.round(gray + alpha * (g - gray));
  const newB = Math.round(gray + alpha * (b - gray));
  
  const hexParts: string[] = [];
  hexParts.push(newR);
  hexParts.push(newG);
  hexParts.push(newB);
  
  const hexStringParts: string[] = [];
  for (let i = 0; i < hexParts.length; i++) {
    const x = hexParts[i];
    const hex = x.toString(16);
    if (hex.length === 1) {
      hexStringParts.push('0' + hex);
    } else {
      hexStringParts.push(hex);
    }
  }
  
  return `#${hexStringParts.join('')}`;
};

export const baseColors = {
  red: "#FF6B6B", // Vermelho coral vibrante (cor primária)
  green: "#4A9B5E",
  orange: "#FFA500",
  redOrange: "#ED5E03",
  beige: "#FFF8DC",
  offWhite: "#FFFFFF", // Branco puro
  lightGray: "#F5F5F5", // Cinza claro para fundos
  cardGray: "#F8F8F8", // Cinza muito claro para cards
  darkGray: "#333333", // Cinza escuro para títulos
  mediumGray: "#666666", // Cinza médio para texto
  textGray: "#1a1a1a", // Texto principal
};

// Paleta de cores verde para gráficos
export const chartColors = [
  // Tons de verde
  "#2D5F3F", // Verde escuro suave
  "#3D7A4F", // Verde médio-escuro
  "#4A9B5E", // Verde médio
  "#5BB86D", // Verde médio-claro
  "#6DD57C", // Verde claro
  "#7FF28B", // Verde muito claro
  "#8FFF9A", // Verde claro desbotado
  
  // Variações mais escuras
  "#1F4A2E", // Verde muito escuro
  "#2D5F3F", // Verde escuro
  "#3D7A4F", // Verde médio-escuro
  "#4A9B5E", // Verde médio
  "#5BB86D", // Verde médio-claro
  
  // Variações mais claras
  "#A8F5B8", // Verde pastel claro
  "#B8FFC8", // Verde muito claro
  "#C8FFD8", // Verde quase branco
  "#D8FFE8", // Verde água muito claro
  
  // Tons intermediários para mais variação
  "#6DD57C", // Verde intermediário 1
  "#7FF28B", // Verde intermediário 2
  "#8FFF9A", // Verde intermediário 3
  "#9FFFA9", // Verde intermediário 4
  "#AFFFB8", // Verde intermediário 5
];

export const getColorWithOpacity = (hex: string, opacity: number): string => {
  return hexToRgba(hex, opacity);
};

export const getGradient = (colors: string[], direction: string = "135deg"): string => {
  return `linear-gradient(${direction}, ${colors.join(", ")})`;
};

export const palette = {
  primary: {
    main: baseColors.red,
    light: "#FF8E8E",
    dark: "#E55A5A",
    contrastText: "#ffffff",
    background: getColorWithOpacity(baseColors.red, 0.15),
    hover: getColorWithOpacity(baseColors.red, 0.25),
    gradient: getGradient([
      baseColors.red,
      "#FF8E8E",
      "#E55A5A",
    ]),
  },
  secondary: {
    main: baseColors.orange,
    light: adjustSaturation(baseColors.orange, 1.2),
    dark: adjustSaturation(baseColors.orange, 0.7),
    contrastText: "#ffffff",
    background: getColorWithOpacity(baseColors.orange, 0.15),
    hover: getColorWithOpacity(baseColors.orange, 0.25),
    gradient: getGradient([
      baseColors.orange,
      adjustSaturation(baseColors.orange, 1.3),
      adjustSaturation(baseColors.orange, 0.8),
    ]),
  },
  accent: {
    main: baseColors.redOrange,
    light: adjustSaturation(baseColors.redOrange, 1.2),
    dark: adjustSaturation(baseColors.redOrange, 0.7),
    contrastText: "#ffffff",
    background: getColorWithOpacity(baseColors.redOrange, 0.15),
    hover: getColorWithOpacity(baseColors.redOrange, 0.25),
    gradient: getGradient([
      baseColors.redOrange,
      adjustSaturation(baseColors.redOrange, 1.3),
      adjustSaturation(baseColors.redOrange, 0.8),
    ]),
  },
  neutral: {
    main: baseColors.beige,
    light: adjustSaturation(baseColors.beige, 1.1),
    dark: adjustSaturation(baseColors.beige, 0.9),
    contrastText: baseColors.darkGray,
    background: getColorWithOpacity(baseColors.beige, 0.2),
    hover: getColorWithOpacity(baseColors.beige, 0.3),
    gradient: getGradient([
      baseColors.beige,
      adjustSaturation(baseColors.beige, 1.2),
      adjustSaturation(baseColors.beige, 0.9),
    ]),
  },
  text: {
    primary: baseColors.darkGray,
    secondary: baseColors.mediumGray,
    disabled: "#999999",
  },
  background: {
    default: baseColors.offWhite,
    paper: baseColors.cardGray,
    light: baseColors.lightGray,
    dark: baseColors.cardGray,
    subtle: baseColors.lightGray,
  },
  border: {
    default: "#E5E5E5",
    light: "#F0F0F0",
    medium: "#D0D0D0",
    dark: "#C0C0C0",
  },
  success: {
    main: baseColors.green,
    light: adjustSaturation(baseColors.green, 1.2),
    dark: adjustSaturation(baseColors.green, 0.7),
    gradient: getGradient([
      baseColors.green,
      adjustSaturation(baseColors.green, 1.3),
    ]),
  },
  warning: {
    main: baseColors.orange,
    light: adjustSaturation(baseColors.orange, 1.2),
    dark: adjustSaturation(baseColors.orange, 0.7),
    gradient: getGradient([
      baseColors.orange,
      adjustSaturation(baseColors.orange, 1.3),
    ]),
  },
  error: {
    main: baseColors.redOrange,
    light: adjustSaturation(baseColors.redOrange, 1.2),
    dark: adjustSaturation(baseColors.redOrange, 0.7),
    gradient: getGradient([
      baseColors.redOrange,
      adjustSaturation(baseColors.redOrange, 1.3),
    ]),
  },
};

