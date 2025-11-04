// Utilitário para exportar gráficos
// NOTA: Requer instalação: npm install html2canvas jspdf

// Dynamic imports para evitar erros se os pacotes não estiverem instalados
let html2canvas: any = null;
let jsPDF: any = null;

// Carrega os pacotes dinamicamente
const loadExportLibraries = async () => {
  if (html2canvas && jsPDF) {
    return;
  }
  
  try {
    const html2canvasModule = await import("html2canvas");
    html2canvas = html2canvasModule.default || html2canvasModule;
    
    const jspdfModule = await import("jspdf");
    if (jspdfModule.jsPDF) {
      jsPDF = jspdfModule.jsPDF;
    } else if (jspdfModule.default) {
      if (typeof jspdfModule.default === 'function') {
        jsPDF = jspdfModule.default;
      } else if (jspdfModule.default.jsPDF) {
        jsPDF = jspdfModule.default.jsPDF;
      } else {
        jsPDF = jspdfModule.default;
      }
    } else {
      jsPDF = jspdfModule;
    }
  } catch (error) {
    console.warn("Pacotes de exportação não instalados. Execute: npm install html2canvas jspdf");
  }
};

/**
 * Exporta um gráfico como PNG
 */
export const exportChartAsPNG = async (
  chartContainerId: string,
  filename: string = "grafico"
): Promise<void> => {
  await loadExportLibraries();
  
  if (!html2canvas) {
    throw new Error("html2canvas não está instalado. Execute: npm install html2canvas");
  }

  try {
    const element = document.getElementById(chartContainerId);
    if (!element) {
      throw new Error("Elemento do gráfico não encontrado");
    }

    const canvas = await html2canvas(element, {
      backgroundColor: "#ffffff",
      scale: 2, // Melhor qualidade
      logging: false,
    });

    // Cria link de download
    const link = document.createElement("a");
    link.download = `${filename}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  } catch (error) {
    console.error("Erro ao exportar gráfico como PNG:", error);
    throw new Error("Não foi possível exportar o gráfico como PNG");
  }
};

/**
 * Exporta um gráfico como PDF
 */
export const exportChartAsPDF = async (
  chartContainerId: string,
  filename: string = "grafico",
  title?: string
): Promise<void> => {
  await loadExportLibraries();
  
  if (!html2canvas || !jsPDF) {
    throw new Error("html2canvas ou jspdf não estão instalados. Execute: npm install html2canvas jspdf");
  }

  try {
    const element = document.getElementById(chartContainerId);
    if (!element) {
      throw new Error("Elemento do gráfico não encontrado");
    }

    const canvas = await html2canvas(element, {
      backgroundColor: "#ffffff",
      scale: 2,
      logging: false,
    });

    const imgData = canvas.toDataURL("image/png");
    let pdf;
    if (typeof jsPDF === 'function') {
      pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });
    } else {
      const jsPDFClass = jsPDF.jsPDF || jsPDF;
      pdf = new jsPDFClass({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });
    }

    // Adiciona título se fornecido
    if (title) {
      pdf.setFontSize(16);
      pdf.text(title, 14, 15);
    }

    // Calcula dimensões para caber na página
    const imgWidth = 280; // Largura A4 landscape em mm (menos margens)
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const pageHeight = 190; // Altura útil A4 landscape em mm

    let heightLeft = imgHeight;
    let position = title ? 25 : 10;

    // Adiciona primeira página
    pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    // Adiciona páginas adicionais se necessário
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight + 10;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(`${filename}.pdf`);
  } catch (error) {
    console.error("Erro ao exportar gráfico como PDF:", error);
    throw new Error("Não foi possível exportar o gráfico como PDF");
  }
};

/**
 * Exporta dados do gráfico como CSV
 */
export const exportChartDataAsCSV = (
  data: any[],
  filename: string = "grafico_dados"
): void => {
  if (!data || data.length === 0) {
    throw new Error("Nenhum dado para exportar");
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (value === null || value === undefined) return '';
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Exporta dados do gráfico como JSON
 */
export const exportChartDataAsJSON = (
  data: any[],
  filename: string = "grafico_dados"
): void => {
  if (!data || data.length === 0) {
    throw new Error("Nenhum dado para exportar");
  }

  const jsonContent = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.json`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Exporta um gráfico como SVG (se possível)
 */
export const exportChartAsSVG = (
  chartContainerId: string,
  filename: string = "grafico"
): void => {
  const element = document.getElementById(chartContainerId);
  if (!element) {
    throw new Error("Elemento do gráfico não encontrado");
  }

  const svgElement = element.querySelector('svg');
  if (!svgElement) {
    throw new Error("SVG não encontrado no gráfico");
  }

  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  const link = document.createElement('a');
  link.href = svgUrl;
  link.download = `${filename}.svg`;
  link.click();
  URL.revokeObjectURL(svgUrl);
};

