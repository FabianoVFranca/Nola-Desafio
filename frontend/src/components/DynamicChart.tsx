import React from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { chartColors, getColorWithOpacity, palette } from "../theme/colorPalette";

interface DynamicChartProps {
  data: Record<string, any>[] | undefined;
  dimensionKey: string;
  metricKeys: string[];
  chartType?: "bar" | "line" | "pie" | "horizontalBar" | "stackedBar" | "area";
  isComparison?: boolean;
}

const COLORS = chartColors;

const formatYAxis = (value: number) => {
  if (value >= 1000000) {
    return `R$ ${(value / 1000000).toFixed(1)}M`;
  } else if (value >= 1000) {
    return `R$ ${(value / 1000).toFixed(0)}k`;
  }
  return `R$ ${value.toFixed(0)}`;
};

const formatNumberAxis = (value: number, metricKey?: string) => {
  if (metricKey && (metricKey === "tempo_medio_preparo_s" || metricKey === "tempo_medio_entrega_s")) {
    const minutes = value / 60;
    const isInteger = minutes === Math.floor(minutes);
    return isInteger ? `${minutes.toFixed(0)}min` : `${minutes.toFixed(1)}min`;
  }
  
  const isInteger = value === Math.floor(value);
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  } else if (value >= 1000) {
    return `${(value / 1000).toFixed(0)}k`;
  }
  return isInteger ? value.toFixed(0) : value.toFixed(1);
};

const formatTooltipValue = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const formatNumberTooltip = (value: number, metricKey?: string) => {
  if (metricKey && (metricKey === "tempo_medio_preparo_s" || metricKey === "tempo_medio_entrega_s")) {
    const minutes = value / 60;
    const isInteger = minutes === Math.floor(minutes);
    return `${isInteger ? minutes.toFixed(0) : minutes.toFixed(1)} minutos`;
  }
  
  const isInteger = value === Math.floor(value);
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: isInteger ? 0 : 0,
    maximumFractionDigits: isInteger ? 0 : 2,
  }).format(value);
};

const isQuantityMetric = (metricKey: string): boolean => {
  const quantityMetrics = [
    "quantidade",
    "quantidade_media",
    "estoque_baixo",
    "total_produtos",
    "total_de_vendas",
    "total_vendido",
    "quantidade_vendida",
    "tempo_medio_preparo_s",
    "tempo_medio_entrega_s",
  ];
  return quantityMetrics.includes(metricKey);
};

const hasQuantityMetrics = (metricKeys: string[]): boolean => {
  for (let i = 0; i < metricKeys.length; i++) {
    const key = metricKeys[i];
    if (isQuantityMetric(key)) {
      return true;
    }
  }
  return false;
};

const DynamicChart: React.FC<DynamicChartProps> = ({
  data,
  dimensionKey,
  metricKeys,
  chartType = "bar",
  isComparison = false,
}) => {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return <p>Nenhum dado encontrado para esta consulta.</p>;
  }

  if (!dimensionKey || !metricKeys || metricKeys.length === 0) {
    return <p>Configuração do gráfico inválida.</p>;
  }

  const metricKey = metricKeys[0];
  
  let hasComparisonMetrics = false;
  if (isComparison) {
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      if (item[`${metricKey}_period1`] !== undefined || 
          item[`${metricKey}_period2`] !== undefined ||
          item[`${metricKey}_comparison`] !== undefined) {
        hasComparisonMetrics = true;
        break;
      }
    }
  }
  
  let metricsToDisplay: string[] = [];
  if (hasComparisonMetrics) {
    let hasPeriod1 = false;
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      if (item[`${metricKey}_period1`] !== undefined) {
        hasPeriod1 = true;
        break;
      }
    }
    if (hasPeriod1) {
      metricsToDisplay.push(`${metricKey}_period1`);
      metricsToDisplay.push(`${metricKey}_period2`);
    }
    
    let hasComparison = false;
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      if (item[`${metricKey}_comparison`] !== undefined) {
        hasComparison = true;
        break;
      }
    }
    if (hasComparison) {
      metricsToDisplay.push(metricKey);
      metricsToDisplay.push(`${metricKey}_comparison`);
    }
  } else {
    if (metricKeys.length > 1) {
      for (let i = 0; i < metricKeys.length; i++) {
        metricsToDisplay.push(metricKeys[i]);
      }
    } else {
      metricsToDisplay.push(metricKey);
    }
  }

  const useNumberFormatting = hasQuantityMetrics(metricsToDisplay);

  const renderChart = () => {
    switch (chartType) {
      case "horizontalBar":
        return (
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={getColorWithOpacity(palette.primary.main, 0.1)} />
            <XAxis
              type="number"
              tickFormatter={(value) => useNumberFormatting ? formatNumberAxis(value, metricKey) : formatYAxis(value)}
              tick={{ fontSize: 12, fill: palette.text.primary }}
            />
            <YAxis
              type="category"
              dataKey={dimensionKey}
              width={0}
              tick={false}
              axisLine={false}
            />
            <Tooltip
              formatter={(value: number, name: string, props: any) => {
                const isQuantity = isQuantityMetric(metricKey);
                const formattedValue = isQuantity ? formatNumberTooltip(value, metricKey) : formatTooltipValue(value);
                return [formattedValue, metricKey === "quantidade_vendida" ? "Quantidade Vendida" : metricKey];
              }}
              labelFormatter={(label: string, payload: any[]) => {
                if (payload && payload.length > 0) {
                  const entry = payload[0]?.payload;
                  return entry?.[dimensionKey] || label;
                }
                return label;
              }}
              contentStyle={{
                backgroundColor: palette.background.paper,
                border: `2px solid ${palette.border.default}`,
                borderRadius: "8px",
                padding: "12px 16px",
                fontSize: "14px",
                fontWeight: 500,
                boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              }}
            />
            <Legend />
            <Bar
              dataKey={metricKey}
              fill={COLORS[0]}
              name={metricKey === "quantidade_vendida" ? "Quantidade Vendida" : metricKey}
              radius={[0, 8, 8, 0]}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        );

      case "pie": {
        let totalValue = 0;
        for (let i = 0; i < data.length; i++) {
          const entry = data[i];
          const value = entry[metricKey] || 0;
          totalValue += value;
        }
        return (
          <PieChart>
            <Pie
              data={data}
              dataKey={metricKey}
              nameKey={dimensionKey}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              label={false}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>
            <Legend />
            <Tooltip
              formatter={(value: number, name: string, props: any) => {
                const isQuantity = isQuantityMetric(metricKey);
                const formattedValue = isQuantity ? formatNumberTooltip(value) : formatTooltipValue(value);
                const percentage = totalValue > 0 ? ((value / totalValue) * 100).toFixed(1) : '0.0';
                return [`${formattedValue} (${percentage}%)`, name];
              }}
              labelFormatter={(label: string) => label}
              contentStyle={{
                backgroundColor: palette.background.paper,
                border: `1px solid ${palette.border.light}`,
                borderRadius: "4px",
                padding: "8px 12px",
                fontSize: "14px",
                fontWeight: 500,
              }}
            />
          </PieChart>
        );
      }

      case "line":
        const isHourDimension = dimensionKey === "hora";
        const xAxisProps = isHourDimension
          ? {
              dataKey: dimensionKey,
              tick: { fontSize: 11, fill: palette.text.secondary },
              type: "category" as const,
              interval: 0,
              angle: -45,
              textAnchor: "end",
              height: 80,
            }
          : {
              dataKey: dimensionKey,
              tick: { fontSize: 12, fill: palette.text.secondary },
            };
        
        return (
          <LineChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: isHourDimension ? 80 : 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={getColorWithOpacity(palette.primary.main, 0.1)} />
            <XAxis
              {...xAxisProps}
            />
            <YAxis
              tickFormatter={(value) => useNumberFormatting ? formatNumberAxis(value, metricsToDisplay[0]) : formatYAxis(value)}
              tick={{ fontSize: 12, fill: palette.text.secondary }}
              width={80}
            />
            <Tooltip
              formatter={(value: number, name: string) => {
                const metricName = name || metricsToDisplay[0];
                const isQuantity = isQuantityMetric(metricName);
                return isQuantity ? formatNumberTooltip(value, metricName) : formatTooltipValue(value);
              }}
              contentStyle={{
                backgroundColor: palette.background.paper,
                border: `1px solid ${palette.border.light}`,
                borderRadius: "4px",
              }}
            />
            <Legend
              wrapperStyle={{ paddingTop: "20px" }}
              formatter={(value: string) => {
                if (value.includes("_period1")) return value.replace("_period1", " - Período 1");
                if (value.includes("_period2")) return value.replace("_period2", " - Período 2");
                if (value.includes("_comparison")) return value.replace("_comparison", " - Comparação");
                return value;
              }}
            />
            {metricsToDisplay.map((key: string, index: number) => {
              const baseColor = COLORS[index % COLORS.length];
              return (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={baseColor}
                  strokeWidth={3}
                  dot={{ fill: baseColor, r: 5, strokeWidth: 2, stroke: baseColor }}
                  activeDot={{ r: 7, fill: baseColor }}
                  name={key.includes("_period1") ? "Período 1" : key.includes("_period2") ? "Período 2" : key.includes("_comparison") ? "Comparação" : key}
                />
              );
            })}
          </LineChart>
        );

      case "stackedBar":
        return (
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={getColorWithOpacity(palette.primary.main, 0.1)} />
            <XAxis
              dataKey={dimensionKey}
              tick={{ fontSize: 12, fill: palette.text.primary }}
            />
            <YAxis
              tickFormatter={(value) => useNumberFormatting ? formatNumberAxis(value, metricKeys[0]) : formatYAxis(value)}
              tick={{ fontSize: 12, fill: palette.text.primary }}
              width={80}
            />
            <Tooltip
              formatter={(value: number, name: string) => {
                const metricName = name || metricKeys[0];
                const isQuantity = name ? isQuantityMetric(name) : hasQuantityMetrics(metricKeys);
                return isQuantity ? formatNumberTooltip(value, metricName) : formatTooltipValue(value);
              }}
              contentStyle={{
                backgroundColor: palette.background.paper,
                border: `2px solid ${palette.border.default}`,
                borderRadius: "8px",
                padding: "12px 16px",
                fontSize: "14px",
                fontWeight: 500,
              }}
            />
            <Legend
              wrapperStyle={{ paddingTop: "20px" }}
            />
            {metricKeys.map((key: string, index: number) => (
              <Bar
                key={key}
                dataKey={key}
                stackId="a"
                fill={COLORS[index % COLORS.length]}
                name={key === "faturamento_total" ? "Faturamento Total" : key}
                radius={index === metricKeys.length - 1 ? [8, 8, 0, 0] : [0, 0, 0, 0]}
              />
            ))}
          </BarChart>
        );

      case "area":
        return (
          <AreaChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={getColorWithOpacity(palette.primary.main, 0.1)} />
            <XAxis
              dataKey={dimensionKey}
              tick={{ fontSize: 12, fill: palette.text.primary }}
            />
            <YAxis
              tickFormatter={(value) => useNumberFormatting ? formatNumberAxis(value, metricKeys[0]) : formatYAxis(value)}
              tick={{ fontSize: 12, fill: palette.text.primary }}
              width={80}
            />
            <Tooltip
              formatter={(value: number, name: string) => {
                const metricName = name || metricKeys[0];
                const isQuantity = name ? isQuantityMetric(name) : hasQuantityMetrics(metricKeys);
                return isQuantity ? formatNumberTooltip(value, metricName) : formatTooltipValue(value);
              }}
              contentStyle={{
                backgroundColor: palette.background.paper,
                border: `2px solid ${palette.border.default}`,
                borderRadius: "8px",
                padding: "12px 16px",
                fontSize: "14px",
                fontWeight: 500,
              }}
            />
            <Legend
              wrapperStyle={{ paddingTop: "20px" }}
            />
            {metricKeys.map((key: string, index: number) => {
              const baseColor = COLORS[index % COLORS.length];
              return (
                <Area
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stackId={metricKeys.length > 1 ? "1" : undefined}
                  stroke={baseColor}
                  fill={baseColor}
                  fillOpacity={0.7}
                  strokeWidth={2}
                  name={key === "faturamento_total" ? "Faturamento Total" : key}
                />
              );
            })}
          </AreaChart>
        );

      case "bar":
      default:
        return (
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={getColorWithOpacity(palette.primary.main, 0.1)} />
            <XAxis
              dataKey={dimensionKey}
              tick={false}
              axisLine={false}
              label={{ value: '', position: 'insideBottom' }}
            />
            <YAxis
              tickFormatter={(value) => useNumberFormatting ? formatNumberAxis(value, metricsToDisplay[0]) : formatYAxis(value)}
              tick={{ fontSize: 12, fill: palette.text.secondary }}
              width={80}
            />
            <Tooltip
              formatter={(value: number, name: string, props: any) => {
                const metricName = name || metricsToDisplay[0];
                const isQuantity = name ? isQuantityMetric(name) : hasQuantityMetrics(metricKeys);
                const formattedValue = isQuantity ? formatNumberTooltip(value, metricName) : formatTooltipValue(value);
                const payload = props.payload?.[0]?.payload;
                
                // Determina o nome da métrica
                const getMetricName = (metricKey: string) => {
                  if (metricKey === "faturamento_total") return "Faturamento Total";
                  if (metricKey === "total_de_vendas") return "Total de Vendas";
                  if (metricKey === "ticket_medio") return "Ticket Médio";
                  if (metricKey === "quantidade_vendida") return "Quantidade Vendida";
                  if (metricKey === "quantidade") return "Quantidade";
                  if (metricKey === "quantidade_media") return "Quantidade Média";
                  if (metricKey === "estoque_baixo") return "Produtos com Estoque Baixo";
                  if (metricKey === "total_produtos") return "Total de Produtos";
                  if (metricKey === "receita_total") return "Receita Total";
                  if (metricKey === "cmv_total") return "CMV Total";
                  if (metricKey === "lucro_total") return "Lucro Total";
                  if (metricKey === "margem_percentual") return "Margem Percentual";
                  return metricKey;
                };
                
                const metricDisplayName = name ? getMetricName(name) : getMetricName(metricKeys[0]);
                
                if (payload?.tipo_loja) {
                  const tipoLoja = payload.tipo_loja;
                  const storesOfSameType: any[] = [];
                for (let i = 0; i < data.length; i++) {
                  const d = data[i];
                  if (d?.tipo_loja === tipoLoja) {
                    storesOfSameType.push(d);
                  }
                }
                const sortedStoresOfType = storesOfSameType.slice();
                sortedStoresOfType.sort((a: any, b: any) => {
                  const bValue = b?.faturamento_total || 0;
                  const aValue = a?.faturamento_total || 0;
                  return bValue - aValue;
                });
                  const isBestOfType = sortedStoresOfType.length > 0 && payload.loja === sortedStoresOfType[0]?.loja;
                  const isWorstOfType = sortedStoresOfType.length > 1 && payload.loja === sortedStoresOfType[sortedStoresOfType.length - 1]?.loja;
                  
                  let indicator = '';
                  if (isBestOfType && sortedStoresOfType.length > 1) {
                    indicator = ' (Melhor do tipo)';
                  } else if (isWorstOfType && sortedStoresOfType.length > 1) {
                    indicator = ' (Pior do tipo)';
                  }
                  
                  return [`${formattedValue}${indicator}`, `Tipo: ${tipoLoja}`];
                }
                
                if (data.length === 2 && chartType === "bar" && data[0] && !data[0]?.tipo_loja && metricsToDisplay.length === 1) {
                  const isBest = props.payload?.[0]?.payload === data[0];
                  const indicator = isBest ? " 🟢 (Melhor)" : " 🔴 (Pior)";
                  return [formattedValue + indicator, metricDisplayName];
                }
                
                return [formattedValue, metricDisplayName];
              }}
              labelFormatter={(label: string, payload: any[]) => {
                if (payload && payload.length > 0) {
                  const storeData = payload[0]?.payload;
                  if (storeData?.tipo_loja) {
                    return `${storeData.loja} [${storeData.tipo_loja}]`;
                  }
                  return storeData?.loja || label;
                }
                return label;
              }}
              contentStyle={{
                backgroundColor: palette.background.paper,
                border: `1px solid ${palette.border.light}`,
                borderRadius: "4px",
              }}
            />
            {(() => {
              let hasTypeInfo = false;
              for (let i = 0; i < data.length; i++) {
                const d = data[i];
                if (d?.tipo_loja) {
                  hasTypeInfo = true;
                  break;
                }
              }
              if (hasTypeInfo) {
                const typeSet = new Set<string>();
                for (let i = 0; i < data.length; i++) {
                  const d = data[i];
                  const tipo = d?.tipo_loja;
                  if (tipo) {
                    typeSet.add(tipo);
                  }
                }
                const uniqueTypes: string[] = [];
                typeSet.forEach((tipo) => {
                  uniqueTypes.push(tipo);
                });
                const typeColorMap: Record<string, string> = {};
                for (let idx = 0; idx < uniqueTypes.length; idx++) {
                  const tipo = uniqueTypes[idx];
                  typeColorMap[tipo] = COLORS[idx % COLORS.length];
                }
                
                return (
                  <Legend
                    wrapperStyle={{ paddingTop: "20px" }}
                    content={({ payload }) => (
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', flexWrap: 'wrap' }}>
                        {uniqueTypes.map((tipo, idx) => {
                          const color = typeColorMap[tipo as string];
                          return (
                            <div key={tipo} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div 
                                style={{ 
                                  width: '16px', 
                                  height: '16px', 
                                  backgroundColor: color,
                                  borderRadius: '2px'
                                }} 
                              />
                              <span style={{ fontSize: '14px', color: palette.text.secondary }}>
                                {tipo}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  />
                );
              }
              
              return (
                <Legend
                  wrapperStyle={{ paddingTop: "20px" }}
                  formatter={(value: string) => {
                    if (value === "faturamento_total") return "Faturamento Total";
                    if (value === "total_de_vendas") return "Total de Vendas";
                    if (value === "ticket_medio") return "Ticket Médio";
                    if (value === "quantidade_vendida") return "Quantidade Vendida";
                    if (value === "quantidade") return "Quantidade";
                    if (value === "quantidade_media") return "Quantidade Média";
                    if (value === "estoque_baixo") return "Produtos com Estoque Baixo";
                    if (value === "total_produtos") return "Total de Produtos";
                    if (value === "receita_total") return "Receita Total";
                    if (value === "cmv_total") return "CMV Total";
                    if (value === "lucro_total") return "Lucro Total";
                    if (value === "margem_percentual") return "Margem Percentual";
                    if (value === "tempo_medio_preparo_s") return "Tempo Médio de Preparo";
                    if (value === "tempo_medio_entrega_s") return "Tempo Médio de Entrega";
                    return value;
                  }}
                />
              );
            })()}
            {metricsToDisplay.map((key: string, index: number) => {
              const getMetricName = (metricKey: string) => {
                if (metricKey === "faturamento_total") return "Faturamento Total";
                if (metricKey === "total_de_vendas") return "Total de Vendas";
                if (metricKey === "ticket_medio") return "Ticket Médio";
                if (metricKey === "quantidade_vendida") return "Quantidade Vendida";
                if (metricKey === "quantidade") return "Quantidade";
                if (metricKey === "quantidade_media") return "Quantidade Média";
                if (metricKey === "estoque_baixo") return "Produtos com Estoque Baixo";
                if (metricKey === "total_produtos") return "Total de Produtos";
                if (metricKey === "receita_total") return "Receita Total";
                if (metricKey === "cmv_total") return "CMV Total";
                if (metricKey === "lucro_total") return "Lucro Total";
                if (metricKey === "margem_percentual") return "Margem Percentual";
                if (metricKey === "tempo_medio_preparo_s") return "Tempo Médio de Preparo";
                if (metricKey === "tempo_medio_entrega_s") return "Tempo Médio de Entrega";
                return metricKey;
              };

              const useIndividualColors = data.length > 1 && chartType === "bar" && metricsToDisplay.length === 1;
              
              if (useIndividualColors) {
                let hasTypeInfo = false;
                for (let i = 0; i < data.length; i++) {
                  const d = data[i];
                  if (d?.tipo_loja) {
                    hasTypeInfo = true;
                    break;
                  }
                }
                const isBestWorstComparison = data.length === 2 && !hasTypeInfo;
                
                const bestColor = palette.success.main;
                const worstColor = palette.error.main;
                
                const uniqueTypes: string[] = [];
                if (hasTypeInfo) {
                  const typeSet = new Set<string>();
                  for (let i = 0; i < data.length; i++) {
                    const d = data[i];
                    const tipo = d?.tipo_loja;
                    if (tipo) {
                      typeSet.add(tipo);
                    }
                  }
                  typeSet.forEach((tipo) => {
                    uniqueTypes.push(tipo);
                  });
                }
                const typeColorMap: Record<string, string> = {};
                for (let idx = 0; idx < uniqueTypes.length; idx++) {
                  const tipo = uniqueTypes[idx];
                  typeColorMap[tipo] = COLORS[idx % COLORS.length];
                }
                
                return (
                  <Bar
                    key={key}
                    dataKey={key}
                    name={getMetricName(key)}
                    radius={[8, 8, 0, 0]}
                  >
                    {data.map((entry, entryIndex) => {
                      let color: string;
                      if (isBestWorstComparison) {
                        color = entryIndex === 0 ? bestColor : worstColor;
                      } else if (hasTypeInfo) {
                        const entryTipo = entry?.tipo_loja || '';
                        color = typeColorMap[entryTipo] || COLORS[entryIndex % COLORS.length];
                      } else {
                        color = COLORS[entryIndex % COLORS.length];
                      }
                      return (
                        <Cell
                          key={`cell-${entryIndex}-${entry[dimensionKey]}`}
                          fill={color}
                        />
                      );
                    })}
                  </Bar>
                );
              }
              
              return (
                <Bar
                  key={key}
                  dataKey={key}
                  fill={COLORS[index % COLORS.length]}
                  name={getMetricName(key)}
                  radius={[8, 8, 0, 0]}
                />
              );
            })}
          </BarChart>
        );
    }
  };

  return (
    <ResponsiveContainer width="100%" height={400}>
      {renderChart()}
    </ResponsiveContainer>
  );
};

export default DynamicChart;
