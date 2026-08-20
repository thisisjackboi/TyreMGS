// components/charts.js — Chart.js wrappers

const CHART_DEFAULTS = {
  fontFamily: "'Inter', system-ui, sans-serif",
  color: '#7A7870',
  gridColor: '#E5E2DC',
  primaryColor: '#7C6F5B',
  successColor: '#2E7D5B',
  warningColor: '#B87333',
  dangerColor: '#C0392B',
  infoColor: '#2563EB',
};

function applyDefaults() {
  if (!window.Chart) return;
  Chart.defaults.font.family = CHART_DEFAULTS.fontFamily;
  Chart.defaults.font.size = 12;
  Chart.defaults.color = CHART_DEFAULTS.color;
  Chart.defaults.plugins.legend.position = 'bottom';
  Chart.defaults.plugins.legend.labels.boxWidth = 12;
  Chart.defaults.plugins.legend.labels.padding = 16;
  Chart.defaults.plugins.tooltip.backgroundColor = '#fff';
  Chart.defaults.plugins.tooltip.titleColor = '#1A1915';
  Chart.defaults.plugins.tooltip.bodyColor = '#4A4840';
  Chart.defaults.plugins.tooltip.borderColor = '#E5E2DC';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 6;
  Chart.defaults.plugins.tooltip.displayColors = false;
}

let chartsInitialized = false;
export function initCharts() {
  if (!chartsInitialized) {
    applyDefaults();
    chartsInitialized = true;
  }
}

const activeCharts = {};

function destroyChart(id) {
  if (activeCharts[id]) {
    activeCharts[id].destroy();
    delete activeCharts[id];
  }
}

// Daily sales trend — line chart
export function renderSalesTrendChart(canvasId, labels, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx || !window.Chart) return;
  initCharts();

  activeCharts[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Daily Sales (₹)',
        data,
        borderColor: CHART_DEFAULTS.primaryColor,
        backgroundColor: 'rgba(124,111,91,0.07)',
        borderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 5,
        fill: true,
        tension: 0.35,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 3,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          grid: { color: CHART_DEFAULTS.gridColor, drawBorder: false },
          ticks: { maxRotation: 45, font: { size: 11 } },
        },
        y: {
          grid: { color: CHART_DEFAULTS.gridColor, drawBorder: false },
          ticks: {
            font: { size: 11 },
            callback: v => '₹' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v),
          },
          beginAtZero: true,
        },
      },
    },
  });
}

// Outlet-wise bar chart
export function renderOutletBarChart(canvasId, labels, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx || !window.Chart) return;
  initCharts();

  const colors = [
    CHART_DEFAULTS.primaryColor,
    CHART_DEFAULTS.successColor,
    CHART_DEFAULTS.infoColor,
    CHART_DEFAULTS.warningColor,
  ];

  activeCharts[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Total Sales (₹)',
        data,
        backgroundColor: labels.map((_, i) => colors[i % colors.length] + 'CC'),
        borderColor: labels.map((_, i) => colors[i % colors.length]),
        borderWidth: 1.5,
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 2.5,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 } },
        },
        y: {
          grid: { color: CHART_DEFAULTS.gridColor, drawBorder: false },
          ticks: {
            font: { size: 11 },
            callback: v => '₹' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v),
          },
          beginAtZero: true,
        },
      },
    },
  });
}

// Category donut chart
export function renderCategoryChart(canvasId, labels, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx || !window.Chart) return;
  initCharts();

  const palette = [
    '#7C6F5B', '#2E7D5B', '#2563EB', '#B87333', '#8B5CF6',
    '#C0392B', '#059669', '#D97706', '#6366F1', '#0891B2',
  ];

  activeCharts[canvasId] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: palette.slice(0, labels.length).map(c => c + 'D0'),
        borderColor: palette.slice(0, labels.length),
        borderWidth: 1.5,
        hoverOffset: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 1.6,
      plugins: {
        legend: { position: 'right', labels: { font: { size: 11 } } },
      },
      cutout: '68%',
    },
  });
}

// Payment mode bar chart
export function renderPaymentChart(canvasId, labels, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx || !window.Chart) return;
  initCharts();

  activeCharts[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Amount (₹)',
        data,
        backgroundColor: ['#7C6F5B99', '#2E7D5B99', '#2563EB99', '#B8733399'],
        borderColor: ['#7C6F5B', '#2E7D5B', '#2563EB', '#B87333'],
        borderWidth: 1.5,
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 2,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 11 } } },
        y: {
          grid: { color: CHART_DEFAULTS.gridColor, drawBorder: false },
          ticks: {
            font: { size: 11 },
            callback: v => '₹' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v),
          },
          beginAtZero: true,
        },
      },
    },
  });
}
