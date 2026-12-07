const CITIES = [
  { name: "Bengaluru", lat: 12.9716, lon: 77.5946 },
  { name: "Hubballi", lat: 15.3647, lon: 75.124 },
  { name: "Delhi", lat: 28.6139, lon: 77.2090 },
];

const aqiLabel = ["Good", "Fair", "Moderate", "Poor", "Very Poor", "Hazardous"];
const aqiColor = ["#4ade80", "#a3e635", "#fbbf24", "#fb923c", "#f87171", "#ef4444"];

async function load() {
  const cards = document.getElementById("cards");
  cards.innerHTML = "";
  let lastUpdate = "";
  for (const c of CITIES) {
    const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
    const aUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${c.lat}&longitude=${c.lon}&current=pm2_5,us_aqi`;
    try {
      const [w, a] = await Promise.all([
        fetch(wUrl).then(r => r.json()),
        fetch(aUrl).then(r => r.json()).catch(() => null),
      ]);
      const cur = w.current;
      const aqi = a?.current?.us_aqi;
      const idx = aqi == null ? -1 : Math.min(5, Math.floor(aqi / 51));
      cards.insertAdjacentHTML("beforeend", `
        <div class="card">
          <h2>${c.name}</h2>
          <div class="big">${Math.round(cur.temperature_2m)}°C</div>
          <div class="meta">Humidity ${cur.relative_humidity_2m}% · Wind ${Math.round(cur.wind_speed_10m)} km/h</div>
          <div class="meta">Today: ${Math.round(w.daily.temperature_2m_min[0])}° / ${Math.round(w.daily.temperature_2m_max[0])}°</div>
          <div class="meta" style="margin-top:.4rem">AQI ${aqi == null ? "n/a" : Math.round(aqi)} ${idx >= 0 ? `· ${aqiLabel[idx]}` : ""}</div>
        </div>`);
      lastUpdate = new Date().toLocaleTimeString();
    } catch (e) {
      cards.insertAdjacentHTML("beforeend", `<div class="card"><h2>${c.name}</h2><div class="meta">failed to load</div></div>`);
    }
  }
  document.getElementById("updated").textContent = "updated " + lastUpdate;
}

async function loadCharts() {
  const lat = CITIES[0].lat, lon = CITIES[0].lon;
  const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m&forecast_hours=24&timezone=auto`).then(r => r.json());
  new Chart(document.getElementById("tempChart"), {
    type: "line",
    data: {
      labels: w.hourly.time.map(t => t.slice(11)),
      datasets: [{ label: "°C", data: w.hourly.temperature_2m.map(v => Math.round(v)), borderColor: "#38bdf8", backgroundColor: "rgba(56,189,248,.15)", fill: true, tension: .3 }]
    },
    options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: "#64748b", maxTicksLimit: 8 } }, y: { ticks: { color: "#64748b" } } } }
  });
  const a = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=pm2_5&past_hours=24&timezone=auto`).then(r => r.json());
  new Chart(document.getElementById("aqChart"), {
    type: "line",
    data: {
      labels: a.hourly.time.map(t => t.slice(11)),
      datasets: [{ label: "µg/m³", data: a.hourly.pm2_5.map(v => Math.round(v)), borderColor: "#fbbf24", backgroundColor: "rgba(251,191,36,.15)", fill: true, tension: .3 }]
    },
    options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: "#64748b", maxTicksLimit: 8 } }, y: { ticks: { color: "#64748b" } } } }
  });
}

load();
loadCharts();
setInterval(load, 5 * 60 * 1000);
