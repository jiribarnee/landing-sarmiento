const API = "https://api.coingecko.com/api/v3";

const COINS = ["bitcoin", "ethereum", "solana", "ripple", "tether"];

const BTC_ROBADOS = 4100;
const FECHA_CULPABLE = new Date("2026-09-08T12:00:00Z"); 

let btcPrice = null; 

const usd = (n) =>
  n.toLocaleString("es-AR", { style: "currency", currency: "USD", maximumFractionDigits: n < 2 ? 4 : 2 });

const millones = (n) =>
  "US$ " + (n / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 }) + " M";

const compact = (n) =>
  "US$ " + n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 });

const pct = (n) => {
  if (n == null) return "<span>-</span>";
  const cls = n >= 0 ? "up" : "down";
  const arrow = n >= 0 ? "▲" : "▼";
  return `<span class="${cls}">${arrow} ${Math.abs(n).toFixed(2)}%</span>`;
};

async function loadPrices() {
  const tbody = document.getElementById("coins");
  try {
    const url = `${API}/coins/markets?vs_currency=usd&ids=${COINS.join(",")}&price_change_percentage=24h,7d`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();

    tbody.innerHTML = data
      .map(
        (c) => `
        <tr>
          <td>${c.market_cap_rank}</td>
          <td><img src="${c.image}" alt="" />${c.name}<span class="sym">${c.symbol}</span></td>
          <td>${usd(c.current_price)}</td>
          <td>${pct(c.price_change_percentage_24h_in_currency)}</td>
          <td>${pct(c.price_change_percentage_7d_in_currency)}</td>
          <td>${compact(c.market_cap)}</td>
        </tr>`
      )
      .join("");

    const btc = data.find((c) => c.id === "bitcoin");
    if (btc) {
      btcPrice = btc.current_price;
      const total = BTC_ROBADOS * btcPrice;
      document.getElementById("hero-now").textContent = compact(total);
      document.getElementById("value-now").textContent = millones(total);
      document.getElementById("price-now").textContent = `4.100 BTC × ${usd(btcPrice)} (precio actual)`;
      updateCalc();
    }

    document.getElementById("updated").textContent =
      "Última actualización: " + new Date().toLocaleTimeString("es-AR");
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="6">No se pudieron cargar los precios (la API gratuita tiene límite de pedidos). Probá de nuevo en un minuto.</td></tr>`;
    document.getElementById("value-now").textContent = "Sin datos";
  }
}

function updateCalc() {
  const cantidad = parseFloat(document.getElementById("btc").value) || 0;
  document.getElementById("btc-result").textContent =
    btcPrice ? "= " + usd(cantidad * btcPrice) : "";
}
document.getElementById("btc").addEventListener("input", updateCalc);

async function loadChart() {
  const svg = document.getElementById("chart");
  try {
    const res = await fetch(`${API}/coins/bitcoin/market_chart?vs_currency=usd&days=365&interval=daily`);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const { prices } = await res.json(); 

    const W = 800, H = 300, PAD = 20;
    const times = prices.map((p) => p[0]);
    const values = prices.map((p) => p[1]);
    const tMin = Math.min(...times), tMax = Math.max(...times);
    const vMin = Math.min(...values), vMax = Math.max(...values);

    const x = (t) => PAD + ((t - tMin) / (tMax - tMin)) * (W - PAD * 2);
    const y = (v) => H - PAD - ((v - vMin) / (vMax - vMin)) * (H - PAD * 2);

    const line = prices.map(([t, v], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const area = `${line} L${x(tMax)},${H - PAD} L${x(tMin)},${H - PAD} Z`;
    const mx = x(FECHA_CULPABLE.getTime());

    svg.innerHTML = `
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#00ff9c" stop-opacity=".35"/>
          <stop offset="100%" stop-color="#00ff9c" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${area}" fill="url(#g)"/>
      <path d="${line}" fill="none" stroke="#00ff9c" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
      ${mx >= PAD && mx <= W - PAD ? `
        <line x1="${mx}" y1="${PAD}" x2="${mx}" y2="${H - PAD}" stroke="#f85149" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>` : ""}
    `;

    const change = ((values[values.length - 1] - values[0]) / values[0]) * 100;
    document.getElementById("btc-change").innerHTML =
      `Máx. ${usd(vMax)} · Mín. ${usd(vMin)} · Variación en el año: ${pct(change)}`;
  } catch (err) {
    console.error(err);
    svg.innerHTML = `<text x="20" y="150" fill="#8b949e" font-size="16">No se pudo cargar el gráfico.</text>`;
  }
}

loadPrices();
loadChart();
setInterval(loadPrices, 60000); 

(function typeTitle() {
  const h1 = document.querySelector(".hero h1");
  const full = h1.textContent;
  h1.textContent = "";
  let i = 0;
  const timer = setInterval(() => {
    h1.textContent = full.slice(0, ++i);
    if (i >= full.length) clearInterval(timer);
  }, 45);
})();
