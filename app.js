const x0Input = document.querySelector("#x0");
const y0Input = document.querySelector("#y0");
const x1Input = document.querySelector("#x1");
const y1Input = document.querySelector("#y1");
const xInput = document.querySelector("#x");
const resultY = document.querySelector("#resultY");
const resultK = document.querySelector("#resultK");
const resultD = document.querySelector("#resultD");
const resultTable = document.querySelector("#resultTable");
const reportOutput = document.querySelector("#reportOutput");
const status = document.querySelector("#status");
const chartCanvas = document.querySelector("#chartCanvas");
const chartCtx = chartCanvas.getContext("2d");

const calculateBtn = document.querySelector("#calculateBtn");
const resetBtn = document.querySelector("#resetBtn");
const swapBtn = document.querySelector("#swapBtn");
const loadExampleBtn = document.querySelector("#loadExampleBtn");
const copyBtn = document.querySelector("#copyBtn");

const storageKey = "lineare-interpolation-state-v1";

let lastChartData = null;

function formatNumber(value) {
  if (!Number.isFinite(value)) return "-";
  if (Math.abs(value) < 1e-12) return "0";
  return Number(value.toFixed(6)).toString();
}

function setStatus(message, type = "ok") {
  status.textContent = message;
  status.className = `status ${type}`;
}

function parseInput(input) {
  return Number(input.value);
}

function loadState() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (!state || typeof state !== "object") return null;
    return state;
  } catch {
    return null;
  }
}

function saveState() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        x0: x0Input.value,
        y0: y0Input.value,
        x1: x1Input.value,
        y1: y1Input.value,
        x: xInput.value
      })
    );
  } catch {
    // Works without persistence when storage is restricted.
  }
}

function applyState(state) {
  x0Input.value = state?.x0 ?? "";
  y0Input.value = state?.y0 ?? "";
  x1Input.value = state?.x1 ?? "";
  y1Input.value = state?.y1 ?? "";
  xInput.value = state?.x ?? "";
}

function exampleValues() {
  applyState({ x0: 2, y0: 6, x1: 10, y1: 22, x: 7 });
  calculate();
}

function clearOutput() {
  resultY.textContent = "-";
  resultK.textContent = "-";
  resultD.textContent = "-";
  resultTable.innerHTML = "";
  reportOutput.textContent = "";
  chartCtx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
  lastChartData = null;
}

function resizeChartCanvas() {
  const rect = chartCanvas.getBoundingClientRect();
  if (rect.width <= 0) return;

  const dpr = window.devicePixelRatio || 1;
  const displayHeight = Math.max(220, rect.width * 0.38);
  chartCanvas.style.height = `${displayHeight}px`;

  const nextWidth = Math.floor(rect.width * dpr);
  const nextHeight = Math.floor(displayHeight * dpr);
  if (chartCanvas.width !== nextWidth || chartCanvas.height !== nextHeight) {
    chartCanvas.width = nextWidth;
    chartCanvas.height = nextHeight;
  }
}

function drawInterpolationChart({ x0, y0, x1, y1, x, y, k, d }) {
  resizeChartCanvas();
  const width = chartCanvas.width;
  const height = chartCanvas.height;
  const padding = Math.max(34, Math.floor(width * 0.045));

  chartCtx.setTransform(1, 0, 0, 1, 0, 0);
  chartCtx.clearRect(0, 0, width, height);
  chartCtx.fillStyle = "#ffffff";
  chartCtx.fillRect(0, 0, width, height);

  const maxInputX = Math.max(0, x0, x1, x, 1);
  const maxInputY = Math.max(0, y0, y1, y, 1);
  const minX = 0;
  const maxX = maxInputX * 1.15;
  const minY = 0;
  const maxY = maxInputY * 1.15;

  const toPxX = (value) => padding + ((value - minX) / (maxX - minX)) * (width - padding * 2);
  const toPxY = (value) => height - padding - ((value - minY) / (maxY - minY)) * (height - padding * 2);

  chartCtx.strokeStyle = "rgba(0, 0, 0, 0.12)";
  chartCtx.lineWidth = 1;
  for (let i = 0; i <= 6; i += 1) {
    const gx = padding + (i / 6) * (width - padding * 2);
    const gy = padding + (i / 6) * (height - padding * 2);

    chartCtx.beginPath();
    chartCtx.moveTo(gx, padding);
    chartCtx.lineTo(gx, height - padding);
    chartCtx.stroke();

    chartCtx.beginPath();
    chartCtx.moveTo(padding, gy);
    chartCtx.lineTo(width - padding, gy);
    chartCtx.stroke();
  }

  const axisX = padding;
  const axisY = height - padding;

  chartCtx.strokeStyle = "#000000";
  chartCtx.lineWidth = 1.5;
  chartCtx.beginPath();
  chartCtx.moveTo(padding, axisY);
  chartCtx.lineTo(width - padding, axisY);
  chartCtx.stroke();

  chartCtx.beginPath();
  chartCtx.moveTo(axisX, padding);
  chartCtx.lineTo(axisX, height - padding);
  chartCtx.stroke();

  function collectUniqueValues(values) {
    const unique = [];
    values.forEach((value) => {
      const exists = unique.some((entry) => Math.abs(entry - value) < 1e-9);
      if (!exists) unique.push(value);
    });
    return unique;
  }

  function drawAxisMarksX(values) {
    const sorted = collectUniqueValues(values).sort((a, b) => a - b);
    let lastLabelX = -Infinity;

    chartCtx.textAlign = "center";
    chartCtx.textBaseline = "top";
    chartCtx.font = `${Math.max(13, Math.floor(width * 0.013))}px Consolas, monospace`;
    chartCtx.fillStyle = "#111111";
    chartCtx.strokeStyle = "#111111";
    chartCtx.lineWidth = 1;

    sorted.forEach((value) => {
      const px = toPxX(value);
      if (px < padding || px > width - padding) return;

      chartCtx.beginPath();
      chartCtx.moveTo(px, axisY - 6);
      chartCtx.lineTo(px, axisY + 6);
      chartCtx.stroke();

      const labelY = axisY + 8;
      const label = formatNumber(value);
      const minSpacing = 38;
      const drawY = px - lastLabelX < minSpacing ? labelY + 14 : labelY;
      chartCtx.fillText(label, px, drawY);
      lastLabelX = px;
    });
  }

  function drawAxisMarksY(values) {
    const sorted = collectUniqueValues(values).sort((a, b) => a - b);
    let lastLabelY = Infinity;

    chartCtx.textAlign = "right";
    chartCtx.textBaseline = "middle";
    chartCtx.font = `${Math.max(13, Math.floor(width * 0.013))}px Consolas, monospace`;
    chartCtx.fillStyle = "#111111";
    chartCtx.strokeStyle = "#111111";
    chartCtx.lineWidth = 1;

    sorted.forEach((value) => {
      const py = toPxY(value);
      if (py < padding || py > height - padding) return;

      chartCtx.beginPath();
      chartCtx.moveTo(axisX - 6, py);
      chartCtx.lineTo(axisX + 6, py);
      chartCtx.stroke();

      const labelX = axisX - 10;
      const label = formatNumber(value);
      const minSpacing = 20;
      const drawY = lastLabelY - py < minSpacing ? py - 12 : py;
      chartCtx.fillText(label, labelX, drawY);
      lastLabelY = py;
    });
  }

  drawAxisMarksX([0, x0, x1, x].filter((value) => value >= 0));
  drawAxisMarksY([0, y0, y1, y].filter((value) => value >= 0));

  const lineStartX = 0;
  const lineEndX = maxX;
  const lineStartY = k * lineStartX + d;
  const lineEndY = k * lineEndX + d;

  chartCtx.strokeStyle = "#c12872";
  chartCtx.lineWidth = 3;
  chartCtx.beginPath();
  chartCtx.moveTo(toPxX(lineStartX), toPxY(lineStartY));
  chartCtx.lineTo(toPxX(lineEndX), toPxY(lineEndY));
  chartCtx.stroke();

  function drawPoint(px, py, color, label, coordinates) {
    chartCtx.fillStyle = color;
    chartCtx.beginPath();
    chartCtx.arc(px, py, 7.5, 0, Math.PI * 2);
    chartCtx.fill();

    chartCtx.font = `${Math.max(14, Math.floor(width * 0.014))}px Consolas, monospace`;
    chartCtx.textAlign = "left";
    chartCtx.textBaseline = "bottom";

    const text = `${label} (${coordinates})`;
    const tx = px + 10;
    const ty = py - 10;
    const textWidth = chartCtx.measureText(text).width;

    chartCtx.fillStyle = "rgba(255, 255, 255, 0.92)";
    chartCtx.fillRect(tx - 4, ty - 16, textWidth + 8, 20);

    chartCtx.fillStyle = "#111111";
    chartCtx.fillText(text, tx, ty);
  }

  drawPoint(toPxX(x0), toPxY(y0), "#000000", "P0", `${formatNumber(x0)}|${formatNumber(y0)}`);
  drawPoint(toPxX(x1), toPxY(y1), "#000000", "P1", `${formatNumber(x1)}|${formatNumber(y1)}`);
  drawPoint(toPxX(x), toPxY(y), "#c12872", "P(x)", `${formatNumber(x)}|${formatNumber(y)}`);

  const projectedY = axisY;
  const projectedX = toPxX(x);
  chartCtx.setLineDash([8, 6]);
  chartCtx.strokeStyle = "rgba(193, 40, 114, 0.55)";
  chartCtx.lineWidth = 2;
  chartCtx.beginPath();
  chartCtx.moveTo(projectedX, toPxY(y));
  chartCtx.lineTo(projectedX, projectedY);
  chartCtx.stroke();
  chartCtx.setLineDash([]);

  drawPoint(projectedX, projectedY, "#a91f63", "x", `${formatNumber(x)}|0`);

  chartCtx.fillStyle = "rgba(0, 0, 0, 0.75)";
  chartCtx.font = `${Math.max(12, Math.floor(width * 0.014))}px Consolas, monospace`;
  chartCtx.fillText("Koordinatensystem", 12, Math.max(20, padding * 0.6));
}

function redrawChart() {
  if (lastChartData) {
    drawInterpolationChart(lastChartData);
  }
}

function validateNumbers(values) {
  const hasInvalid = values.some((value) => !Number.isFinite(value));
  if (hasInvalid) {
    setStatus("Bitte alle Felder mit gueltigen Zahlen ausfuellen.", "error");
    clearOutput();
    return false;
  }

  const [x0, y0, x1] = values;
  if (x0 === x1) {
    setStatus("x0 und x1 duerfen nicht gleich sein (Division durch 0).", "error");
    clearOutput();
    return false;
  }

  if (x1 < x0) {
    setStatus("Hinweis: x1 ist kleiner als x0. Rechnung ist trotzdem korrekt.", "warn");
  } else {
    setStatus("Berechnung erfolgreich.", "ok");
  }

  if (Math.abs(y0) > 1e12 || Math.abs(x1) > 1e12) {
    setStatus("Warnung: Sehr grosse Werte koennen zu Rundungsfehlern fuehren.", "warn");
  }

  return true;
}

function calculate() {
  const x0 = parseInput(x0Input);
  const y0 = parseInput(y0Input);
  const x1 = parseInput(x1Input);
  const y1 = parseInput(y1Input);
  const x = parseInput(xInput);

  const values = [x0, y0, x1, y1, x];
  if (!validateNumbers(values)) return;

  const k = (y1 - y0) / (x1 - x0);
  const d = y0 - k * x0;
  const y = y0 + (x - x0) * k;

  resultY.textContent = formatNumber(y);
  resultK.textContent = formatNumber(k);
  resultD.textContent = formatNumber(d);

  lastChartData = { x0, y0, x1, y1, x, y, k, d };
  renderTable({ x0, x1, k, d });
  renderReport({ x0, y0, x1, y1, x, y, k, d });
  drawInterpolationChart(lastChartData);
  saveState();
}

function renderTable({ x0, x1, k, d }) {
  resultTable.innerHTML = "";
  const steps = 10;
  const delta = (x1 - x0) / steps;

  for (let i = 0; i <= steps; i += 1) {
    const x = x0 + delta * i;
    const y = k * x + d;
    const row = document.createElement("tr");
    row.innerHTML = `<td>${i + 1}</td><td>${formatNumber(x)}</td><td>${formatNumber(y)}</td>`;
    resultTable.appendChild(row);
  }
}

function renderReport({ x0, y0, x1, y1, x, y, k, d }) {
  reportOutput.textContent = [
    "Lineare Interpolation",
    "",
    `P0 = (${formatNumber(x0)}, ${formatNumber(y0)})`,
    `P1 = (${formatNumber(x1)}, ${formatNumber(y1)})`,
    `Gesucht bei x = ${formatNumber(x)}`,
    "",
    "Steigung:",
    `k = (y1 - y0) / (x1 - x0) = (${formatNumber(y1)} - ${formatNumber(y0)}) / (${formatNumber(x1)} - ${formatNumber(x0)}) = ${formatNumber(k)}`,
    "",
    "Geradengleichung:",
    `y = k * x + d`,
    `d = y0 - k * x0 = ${formatNumber(y0)} - ${formatNumber(k)} * ${formatNumber(x0)} = ${formatNumber(d)}`,
    "",
    "Interpolierter Wert:",
    `y(${formatNumber(x)}) = ${formatNumber(y)}`
  ].join("\n");
}

function resetInputs() {
  applyState({ x0: "", y0: "", x1: "", y1: "", x: "" });
  clearOutput();
  setStatus("Eingaben zurueckgesetzt.", "ok");
  saveState();
}

function swapPoints() {
  const tmpX = x0Input.value;
  const tmpY = y0Input.value;
  x0Input.value = x1Input.value;
  y0Input.value = y1Input.value;
  x1Input.value = tmpX;
  y1Input.value = tmpY;
  calculate();
}

calculateBtn.addEventListener("click", calculate);
resetBtn.addEventListener("click", resetInputs);
swapBtn.addEventListener("click", swapPoints);
loadExampleBtn.addEventListener("click", exampleValues);

copyBtn.addEventListener("click", async () => {
  const content = reportOutput.textContent.trim();
  if (!content) {
    setStatus("Es gibt noch keine Ausgabe zum Kopieren.", "warn");
    return;
  }

  try {
    await navigator.clipboard.writeText(content);
    setStatus("Textausgabe wurde in die Zwischenablage kopiert.", "ok");
  } catch {
    setStatus("Kopieren war nicht moeglich. Browserberechtigung pruefen.", "error");
  }
});

[x0Input, y0Input, x1Input, y1Input, xInput].forEach((input) => {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") calculate();
  });
  input.addEventListener("input", () => {
    saveState();
    calculate();
  });
});

window.addEventListener("resize", redrawChart);

applyState(loadState());
if (!x0Input.value && !y0Input.value && !x1Input.value && !y1Input.value && !xInput.value) {
  exampleValues();
} else {
  calculate();
}
