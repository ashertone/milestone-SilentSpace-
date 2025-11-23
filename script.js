// ---------- CONFIG ----------
const CSV_FILE_NAME = "urban_noise_levels.csv"; // Kaggle-based CSV (kept in background)
const NOISY_THRESHOLD = 65; // dB >= 65 → Noisy, else Quiet

// Display zones (room-style labels)
const DISPLAY_ZONES = [
  "Quiet Study Area",
  "Window-side Desks",
  "Group Table A",
  "Group Table B",
  "Reference Section",
  "Beanbag Corner",
  "Laptop Bar",
  "Near Entrance",
];

// State
let allZones = [];        // [{ name, decibel, status }]
let decibelPool = [];     // all decibel values from CSV
let currentFilter = "all";
let currentSearch = "";

// DOM elements - dashboard
const zonesGrid = document.getElementById("zonesGrid");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");

const statTotal = document.getElementById("statTotalZones");
const statQuiet = document.getElementById("statQuietZones");
const statNoisy = document.getElementById("statNoisyZones");

// DOM elements - sections & nav
const navLinks = document.querySelectorAll(".nav-link");
const sectionDashboard = document.getElementById("section-dashboard");
const sectionAnalytics = document.getElementById("section-analytics");
const sectionAbout = document.getElementById("section-about");

const sections = {
  dashboard: sectionDashboard,
  analytics: sectionAnalytics,
  about: sectionAbout,
};

// DOM elements - analytics
const analyticsAvgDb = document.getElementById("analyticsAvgDb");
const analyticsQuietCount = document.getElementById("analyticsQuietCount");
const analyticsNoisyCount = document.getElementById("analyticsNoisyCount");
const analyticsQuietPercent = document.getElementById("analyticsQuietPercent");
const analyticsNoisyPercent = document.getElementById("analyticsNoisyPercent");
const analyticsQuietBar = document.getElementById("analyticsQuietBar");
const analyticsNoisyBar = document.getElementById("analyticsNoisyBar");

// ---------- Helpers ----------

function classifyDecibel(db) {
  if (isNaN(db)) return "Quiet";
  return db >= NOISY_THRESHOLD ? "Noisy" : "Quiet";
}

// Detect only the decibel column; we don't care about zone names from CSV
function detectDecibelColumn(headers) {
  const lower = headers.map((h) => h.toLowerCase());
  let decibelIndex = -1;

  lower.forEach((h, i) => {
    if (
      decibelIndex === -1 &&
      (h.includes("decibel") || h === "db" || h === "dB".toLowerCase())
    ) {
      decibelIndex = i;
    }
  });

  return decibelIndex;
}

function randomFromPool() {
  if (!decibelPool.length) return 50; // fallback
  const idx = Math.floor(Math.random() * decibelPool.length);
  return decibelPool[idx];
}

// Build display zones using decibel values from CSV
function assignZonesFromData() {
  if (!decibelPool.length) {
    // fallback: create some dummy values
    decibelPool = [42, 48, 55, 61, 67, 72, 58, 64];
  }

  const zones = DISPLAY_ZONES.map((zoneName) => {
    const db = randomFromPool();
    const status = classifyDecibel(db);
    return { name: zoneName, decibel: db, status };
  });

  allZones = zones;
  renderZones();
  updateAnalytics();
}

// ---------- Rendering (dashboard) ----------

function renderStats(zones) {
  const total = zones.length;
  const quietCount = zones.filter((z) => z.status === "Quiet").length;
  const noisyCount = zones.filter((z) => z.status === "Noisy").length;

  if (statTotal) statTotal.textContent = total;
  if (statQuiet) statQuiet.textContent = quietCount;
  if (statNoisy) statNoisy.textContent = noisyCount;
}

function renderZones() {
  if (!zonesGrid) return;

  zonesGrid.innerHTML = "";

  const filtered = allZones.filter((zone) => {
    if (currentFilter === "quiet" && zone.status !== "Quiet") return false;
    if (currentFilter === "noisy" && zone.status !== "Noisy") return false;

    if (currentSearch.trim() !== "") {
      const term = currentSearch.toLowerCase();
      if (!zone.name.toLowerCase().includes(term)) return false;
    }
    return true;
  });

  renderStats(allZones);

  if (filtered.length === 0) {
    if (emptyState) emptyState.classList.remove("hidden");
    return;
  }

  if (emptyState) emptyState.classList.add("hidden");

  filtered.forEach((zone) => {
    const card = document.createElement("article");
    card.className = "zone-card " + (zone.status === "Noisy" ? "noisy" : "quiet");

    const inner = document.createElement("div");
    inner.className = "zone-card-inner";

    const name = document.createElement("h2");
    name.className = "zone-name";
    name.textContent = zone.name;

    const decibel = document.createElement("p");
    decibel.className = "zone-decibel";
    decibel.textContent = `${zone.decibel.toFixed(1)} dB`;

    const badgeRow = document.createElement("div");
    badgeRow.className = "badge-row";

    const badge = document.createElement("span");
    badge.className =
      "status-badge " + (zone.status === "Noisy" ? "status-noisy" : "status-quiet");

    const dot = document.createElement("span");
    dot.className = "status-dot";

    const label = document.createElement("span");
    label.textContent = zone.status === "Noisy" ? "Noisy zone" : "Quiet zone";

    badge.appendChild(dot);
    badge.appendChild(label);

    const hint = document.createElement("p");
    hint.className = "zone-hint";
    if (zone.status === "Quiet") {
      hint.textContent = "Great for deep focus, notes, and quiet revision.";
    } else {
      hint.textContent = "Use for group work, chatting, or casual study.";
    }

    badgeRow.appendChild(badge);

    inner.appendChild(name);
    inner.appendChild(decibel);
    inner.appendChild(badgeRow);
    inner.appendChild(hint);
    card.appendChild(inner);
    zonesGrid.appendChild(card);
  });
}

// ---------- Analytics rendering ----------

function updateAnalytics() {
  if (!allZones.length) return;

  const total = allZones.length;
  const sumDb = allZones.reduce((sum, z) => sum + z.decibel, 0);
  const avgDb = sumDb / total;
  const quietCount = allZones.filter((z) => z.status === "Quiet").length;
  const noisyCount = total - quietCount;

  const quietPercent = Math.round((quietCount / total) * 100);
  const noisyPercent = 100 - quietPercent;

  if (analyticsAvgDb) analyticsAvgDb.textContent = `${avgDb.toFixed(1)} dB`;
  if (analyticsQuietCount) analyticsQuietCount.textContent = quietCount;
  if (analyticsNoisyCount) analyticsNoisyCount.textContent = noisyCount;
  if (analyticsQuietPercent) analyticsQuietPercent.textContent = `${quietPercent}% quiet`;
  if (analyticsNoisyPercent) analyticsNoisyPercent.textContent = `${noisyPercent}% noisy`;

  if (analyticsQuietBar) analyticsQuietBar.style.width = `${quietPercent}%`;
  if (analyticsNoisyBar) analyticsNoisyBar.style.width = `${noisyPercent}%`;
}

// ---------- CSV loading (background only) ----------

function parseCsvData(csvText) {
  const result = Papa.parse(csvText, {
    skipEmptyLines: true,
  });

  if (result.errors && result.errors.length > 0) {
    console.error(result.errors);
    assignZonesFromData();
    return;
  }

  const rows = result.data;
  if (!rows.length) {
    assignZonesFromData();
    return;
  }

  const headers = rows[0];
  const decibelIndex = detectDecibelColumn(headers);

  if (decibelIndex === -1) {
    console.warn("Could not detect decibel column. Using fallback values.");
    assignZonesFromData();
    return;
  }

  const pool = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length <= decibelIndex) continue;

    const dbRaw = row[decibelIndex];
    const db = parseFloat(dbRaw);
    if (!isNaN(db)) {
      pool.push(db);
    }
  }

  decibelPool = pool;
  assignZonesFromData();
}

function loadDefaultCsv() {
  fetch(CSV_FILE_NAME)
    .then((res) => {
      if (!res.ok) throw new Error("Cannot load default CSV.");
      return res.text();
    })
    .then((text) => {
      parseCsvData(text);
    })
    .catch((err) => {
      console.warn(err);
      assignZonesFromData(); // fallback
    });
}

// ---------- Section switching ----------

function switchSection(name) {
  // sections visibility
  Object.values(sections).forEach((sec) => {
    if (!sec) return;
    sec.classList.remove("active-section");
  });
  const target = sections[name] || sections.dashboard;
  if (target) target.classList.add("active-section");

  // nav link active state
  navLinks.forEach((link) => {
    if (link.dataset.section === name) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const section = link.dataset.section;
    if (!section) return;
    switchSection(section);
  });
});

// ---------- Event listeners: filters + search ----------

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderZones();
    updateAnalytics();
  });
});

if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    currentSearch = e.target.value;
    renderZones();
    updateAnalytics();
  });
}

// ---------- Init ----------

document.addEventListener("DOMContentLoaded", () => {
  // silently load CSV in the background
  loadDefaultCsv();
  // start on dashboard tab
  switchSection("dashboard");
});
