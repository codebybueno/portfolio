/* =========================================================
   ESTAÇÕES DA RÁDIO AMBIENTE (Streams HTTPS estáveis, sem anúncios)
   Você pode adicionar ou substituir por qualquer stream HTTPS (.mp3 / .aac)
   ========================================================= */
const RADIO_STATIONS = [
  { name: "Lo-Fi Groove", url: "https://ice1.somafm.com/groovesalad-128-mp3" },
  { name: "Ambient Space", url: "https://ice1.somafm.com/spacestation-128-mp3" },
  { name: "Chill Lush", url: "https://ice1.somafm.com/lush-128-mp3" }
];

/* =========================================================
   FALLBACK LOCAL (usado apenas se data/projects.json falhar)
   ========================================================= */
const FALLBACK_DATA = {
  generated_at: null,
  projects: [
    {
      slug: "gapp-cc-cme",
      title: "🏥 GAPP CME",
      category: "producao",
      status: "producao",
      access: "restrito",
      order: 1,
      description:
        "Aplicação central desenvolvida para apoiar a organização, controle e os fluxos de trabalho dentro da Central de Material e Esterilização.",
      url: "https://gappcccme.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/gapp-cc-cme/preview-pc.jpg",
      img_mobile: "./assets/gapp-cc-cme/preview-mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "gerador-zpl",
      title: "🏷️ Gerador ZPL",
      category: "producao",
      status: "producao",
      access: "livre",
      order: 2,
      description:
        "Ferramenta útil para geração e formatação de códigos ZPL (Zebra), facilitando a impressão de etiquetas de identificação.",
      url: "https://geradorzpl.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/gerador-zpl/preview-pc.jpg",
      img_mobile: "./assets/gerador-zpl/preview-mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "doc-flow-generator",
      title: "📄 DocFlow",
      category: "desenvolvimento",
      status: "desenvolvimento",
      access: "livre",
      order: 1,
      description:
        "Ferramenta projetada para automatizar a geração, organização e o fluxo de documentos e relatórios.",
      url: "https://docflowgenerator.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/doc-flow-generator/preview-pc.jpg",
      img_mobile: "./assets/doc-flow-generator/preview-mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "gloster-manager-pro",
      title: "🐦 Gloster Manager Pro",
      category: "desenvolvimento",
      status: "desenvolvimento",
      access: "restrito",
      order: 2,
      description:
        "Sistema de gestão em desenvolvimento para criadores de canários Gloster, focado em controle de plantel, ninhadas e genealogia.",
      url: "",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/gloster-manager-pro/preview-pc.jpg",
      img_mobile: "./assets/gloster-manager-pro/preview-mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "bee-manager-pro",
      title: "🐝 Bee Manager Pro",
      category: "desenvolvimento",
      status: "desenvolvimento",
      access: "restrito",
      order: 3,
      description:
        "Aplicação voltada à meliponicultura (abelhas sem ferrão), auxiliando no acompanhamento de enxames, divisões e manejos.",
      url: "",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/bee-manager-pro/preview-pc.jpg",
      img_mobile: "./assets/bee-manager-pro/preview-mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "the-legend-of-madson",
      title: "👻 The Legend of Madson",
      category: "pessoal",
      status: "desenvolvimento",
      access: "livre",
      order: 1,
      description:
        "Jogo autoral de terror ambientado em um hospital, explorando atmosfera sombria, narrativa e mecânicas interativas.",
      url: "",
      stack: ["Game Dev", "Web"],
      img_pc: "./assets/the-legend-of-madson/preview-pc.jpg",
      img_mobile: "./assets/the-legend-of-madson/preview-mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "secret-room",
      title: "🛋️ Secret Room",
      category: "pessoal",
      status: "desenvolvimento",
      access: "restrito",
      order: 2,
      description:
        "Simulador interativo de um quarto de apartamento com objetos clicáveis, memórias personalizadas e um chat particular oculto.",
      url: "",
      stack: ["Interativo", "Web"],
      img_pc: "./assets/secret-room/preview-pc.jpg",
      img_mobile: "./assets/secret-room/preview-mobile.jpg",
      updated_at: null,
      updates: []
    }
  ]
};

let allProjects = [];
let activeFilter = "all";
let portfolioGeneratedAt = "";

/* =========================================================
   UTILITÁRIOS
   ========================================================= */
function withCacheBuster(url, version) {
  if (!url || !version) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}v=${encodeURIComponent(version)}`;
}

function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRelativeDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return "Atualizado hoje";
  if (diffDays === 1) return "Atualizado ontem";
  if (diffDays < 7) return `Atualizado há ${diffDays} dias`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) {
    return `Atualizado há ${diffWeeks} ${diffWeeks === 1 ? "semana" : "semanas"}`;
  }

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return `Atualizado há ${diffMonths} ${diffMonths === 1 ? "mês" : "meses"}`;
  }

  return `Atualizado em ${date.toLocaleDateString("pt-BR")}`;
}

function formatShortDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

/* =========================================================
   RÁDIO DISCRETA NO TOPO (Sempre pausada por padrão)
   ========================================================= */
function initRadio() {
  const toggleBtn = document.getElementById("radio-toggle");
  const nextBtn = document.getElementById("radio-next");
  const iconEl = document.getElementById("radio-icon");
  const labelEl = document.getElementById("radio-label");

  if (!toggleBtn || RADIO_STATIONS.length === 0) return;

  const audio = new Audio();
  audio.preload = "none";
  audio.volume = 0.35;

  let stationIdx = Number(localStorage.getItem("portfolio-radio-station") || 0) % RADIO_STATIONS.length;
  let isPlaying = false;

  function updateUI(stateText = null) {
    toggleBtn.classList.toggle("is-playing", isPlaying);
    toggleBtn.setAttribute("aria-pressed", String(isPlaying));
    nextBtn.hidden = !isPlaying;

    if (stateText) {
      labelEl.textContent = stateText;
      return;
    }

    if (isPlaying) {
      iconEl.textContent = "⏸";
      labelEl.textContent = RADIO_STATIONS[stationIdx].name;
      toggleBtn.title = `Pausar rádio (${RADIO_STATIONS[stationIdx].name})`;
    } else {
      iconEl.textContent = "🎧";
      labelEl.textContent = "Rádio";
      toggleBtn.title = "Tocar rádio ambiente (lo-fi / instrumental)";
    }
  }

  async function startStream() {
    const station = RADIO_STATIONS[stationIdx];
    audio.src = station.url;
    labelEl.textContent = "Conectando...";

    try {
      await audio.play();
      isPlaying = true;
      localStorage.setItem("portfolio-radio-station", String(stationIdx));
      updateUI();
    } catch (err) {
      isPlaying = false;
      updateUI("Indisponível");
      setTimeout(() => updateUI(), 2500);
    }
  }

  function stopStream() {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    isPlaying = false;
    updateUI();
  }

  toggleBtn.addEventListener("click", () => {
    if (isPlaying) {
      stopStream();
    } else {
      startStream();
    }
  });

  nextBtn.addEventListener("click", () => {
    stationIdx = (stationIdx + 1) % RADIO_STATIONS.length;
    if (isPlaying) {
      startStream();
    }
  });

  audio.addEventListener("error", () => {
    if (isPlaying) {
      isPlaying = false;
      updateUI("Offline");
      setTimeout(() => updateUI(), 2500);
    }
  });

  updateUI();
}

/* =========================================================
   GERENCIAMENTO DE TEMA (Sistema + Toggle + localStorage)
   ========================================================= */
function applyTheme(theme, persist = false) {
  document.documentElement.setAttribute("data-theme", theme);
  const icon = document.getElementById("theme-icon");
  const label = document.getElementById("theme-label");
  const meta = document.getElementById("theme-color-meta");

  const isDark = theme === "dark";
  if (icon) icon.textContent = isDark ? "🌙" : "☀️";
  if (label) label.textContent = isDark ? "Escuro" : "Claro";
  if (meta) meta.setAttribute("content", isDark ? "#0f172a" : "#f8fafc");

  if (persist) {
    localStorage.setItem("portfolio-theme", theme);
  }
}

function initTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current, false);

  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const next =
        document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!localStorage.getItem("portfolio-theme")) {
      applyTheme(e.matches ? "dark" : "light", false);
    }
  });
}

/* =========================================================
   LIGHTBOX (Tela Cheia)
   ========================================================= */
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const lightboxRawLink = document.getElementById("lightbox-open-raw");
const lightboxCloseBtn = document.getElementById("lightbox-close");

function openLightbox(src, caption) {
  lightboxImg.src = src;
  lightboxImg.alt = caption;
  lightboxCaption.textContent = caption;
  lightboxRawLink.href = src;

  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function initLightbox() {
  lightboxCloseBtn.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("open")) {
      closeLightbox();
    }
  });
}

/* =========================================================
   RENDERIZAÇÃO DOS CARDS
   ========================================================= */
function createProjectCard(project) {
  const category = project.category || project.status || "producao";
  const isProd = project.status === "producao";
  const isPersonal = category === "pessoal";
  const isFree = project.access === "livre";

  let statusBadge = '<span class="badge badge-prod">🟢 EM PRODUÇÃO</span>';
  if (isPersonal && !isProd) {
    statusBadge = '<span class="badge badge-lab">🎮 LAB / EM DEV</span>';
  } else if (isPersonal && isProd) {
    statusBadge = '<span class="badge badge-lab">✨ PROJETO PESSOAL</span>';
  } else if (!isProd) {
    statusBadge = '<span class="badge badge-dev">🚧 DESENVOLVIMENTO</span>';
  }

  const accessBadge = isFree
    ? '<span class="badge badge-public">🌐 ACESSO LIVRE</span>'
    : '<span class="badge badge-lock">🔒 RESTRITO</span>';

  const ctaLabel = isFree
    ? isPersonal
      ? "🎮 Explorar Projeto"
      : "🚀 Testar Ferramenta"
    : "🔗 Abrir Aplicação";
  const ctaClass = isFree ? "card-cta cta-free" : "card-cta";

  const stackHtml = (project.stack || ["Python", "Streamlit"])
    .map((tech) => `<span class="stack-pill">${escapeHtml(tech)}</span>`)
    .join("");

  const updatedText = formatRelativeDate(project.updated_at);
  const updatedHtml = updatedText
    ? `<span class="updated-badge">🕒 ${escapeHtml(updatedText)}</span>`
    : "";

  const updatesList = Array.isArray(project.updates) ? project.updates.slice(0, 3) : [];
  const updatesHtml =
    updatesList.length > 0
      ? `
      <details class="card-updates">
        <summary>Últimas atualizações (${updatesList.length})</summary>
        <ul>
          ${updatesList
            .map(
              (u) =>
                `<li>${escapeHtml(u.message)} ${
                  u.date ? `<span class="commit-date">(${formatShortDate(u.date)})</span>` : ""
                }</li>`
            )
            .join("")}
        </ul>
      </details>
    `
      : "";

  const ctaHtml = project.url
    ? `<a href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer" class="${ctaClass}">${ctaLabel}</a>`
    : `<span class="card-cta cta-disabled">🔒 Demonstração sob consulta</span>`;

  const card = document.createElement("article");
  card.className = "project-card";

  card.innerHTML = `
    <div class="badge-row">${statusBadge}${accessBadge}</div>
    <h3 class="card-title">${escapeHtml(project.title)}</h3>

    <div class="preview-tabs" role="tablist">
      <button type="button" class="tab-btn" role="tab" aria-selected="true" data-view="pc">
        🖥️ PC
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="false" data-view="mobile">
        📱 Mobile
      </button>
    </div>

    <div class="preview-box">
      <img class="preview-img" loading="lazy" hidden alt="Prévia de ${escapeHtml(project.title)}" />
      <span class="preview-zoom-hint" hidden>🔍 Ampliar</span>
      <div class="img-fallback">
        <span class="img-fallback-icon" aria-hidden="true">🖼️</span>
        <span class="img-fallback-title">Prévia em breve</span>
        <span class="img-fallback-sub">Captura de tela ainda não publicada</span>
      </div>
    </div>

    <p class="card-desc">${escapeHtml(project.description)}</p>

    <div class="card-meta">
      <div class="stack-list">${stackHtml}</div>
      ${updatedHtml}
    </div>

    ${updatesHtml}
    ${ctaHtml}
  `;

  const imgEl = card.querySelector(".preview-img");
  const zoomHint = card.querySelector(".preview-zoom-hint");
  const fallbackEl = card.querySelector(".img-fallback");
  const fallbackTitleEl = card.querySelector(".img-fallback-title");
  const tabBtns = card.querySelectorAll(".tab-btn");

  let currentView = "pc";
  let loadToken = 0;

  function showFallback(view) {
    imgEl.hidden = true;
    zoomHint.hidden = true;
    fallbackTitleEl.textContent =
      view === "pc" ? "Prévia PC em breve" : "Prévia Mobile em breve";
    fallbackEl.hidden = false;
  }

  function showImage() {
    fallbackEl.hidden = true;
    imgEl.hidden = false;
    zoomHint.hidden = false;
  }

  function loadPreview(view) {
    currentView = view;
    const token = ++loadToken;
    const rawUrl = view === "pc" ? project.img_pc : project.img_mobile;

    showFallback(view);

    if (!rawUrl) {
      imgEl.removeAttribute("src");
      return;
    }

    const version = project.updated_at || portfolioGeneratedAt;
    const src = withCacheBuster(rawUrl, version);

    imgEl.onload = () => {
      if (token !== loadToken) return;
      if (imgEl.naturalWidth > 0) showImage();
    };
    imgEl.onerror = () => {
      if (token !== loadToken) return;
      showFallback(view);
    };

    if (imgEl.getAttribute("src") === src && imgEl.complete && imgEl.naturalWidth > 0) {
      showImage();
      return;
    }

    imgEl.src = src;
  }

  imgEl.addEventListener("click", () => {
    if (!imgEl.hidden && imgEl.src) {
      const label = `${project.title} — ${currentView === "pc" ? "Versão PC" : "Versão Mobile"}`;
      openLightbox(imgEl.src, label);
    }
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.getAttribute("aria-selected") === "true") return;
      tabBtns.forEach((b) => b.setAttribute("aria-selected", "false"));
      btn.setAttribute("aria-selected", "true");
      loadPreview(btn.dataset.view);
    });
  });

  loadPreview("pc");

  return card;
}

/* =========================================================
   FILTRAGEM & RENDERIZAÇÃO GERAL (3 SEÇÕES)
   ========================================================= */
function getCategory(p) {
  return p.category || p.status || "producao";
}

function updateFilterCounts() {
  document.getElementById("count-all").textContent = allProjects.length;
  document.getElementById("count-producao").textContent = allProjects.filter(
    (p) => getCategory(p) === "producao"
  ).length;
  document.getElementById("count-desenvolvimento").textContent = allProjects.filter(
    (p) => getCategory(p) === "desenvolvimento"
  ).length;
  document.getElementById("count-pessoal").textContent = allProjects.filter(
    (p) => getCategory(p) === "pessoal"
  ).length;
  document.getElementById("count-livre").textContent = allProjects.filter(
    (p) => p.access === "livre"
  ).length;
}

function renderProjects() {
  const filtered = allProjects.filter((p) => {
    const cat = getCategory(p);
    if (activeFilter === "all") return true;
    if (activeFilter === "livre") return p.access === "livre";
    return cat === activeFilter;
  });

  const prodList = filtered.filter((p) => getCategory(p) === "producao");
  const devList = filtered.filter((p) => getCategory(p) === "desenvolvimento");
  const personalList = filtered.filter((p) => getCategory(p) === "pessoal");

  const sectionProd = document.getElementById("section-producao");
  const sectionDev = document.getElementById("section-desenvolvimento");
  const sectionPersonal = document.getElementById("section-pessoal");
  const divider1 = document.getElementById("divider-1");
  const divider2 = document.getElementById("divider-2");
  const emptyState = document.getElementById("empty-state");

  const gridProd = document.getElementById("grid-producao");
  const gridDev = document.getElementById("grid-desenvolvimento");
  const gridPersonal = document.getElementById("grid-pessoal");

  gridProd.innerHTML = "";
  gridDev.innerHTML = "";
  gridPersonal.innerHTML = "";

  prodList.forEach((p) => gridProd.appendChild(createProjectCard(p)));
  devList.forEach((p) => gridDev.appendChild(createProjectCard(p)));
  personalList.forEach((p) => gridPersonal.appendChild(createProjectCard(p)));

  const hasProd = prodList.length > 0;
  const hasDev = devList.length > 0;
  const hasPersonal = personalList.length > 0;

  sectionProd.hidden = !hasProd;
  sectionDev.hidden = !hasDev;
  sectionPersonal.hidden = !hasPersonal;

  divider1.hidden = !(hasProd && (hasDev || hasPersonal));
  divider2.hidden = !(hasDev && hasPersonal);
  emptyState.hidden = filtered.length > 0;
}

function initFilters() {
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderProjects();
    });
  });
}

/* =========================================================
   CARREGAMENTO DOS DADOS (data/projects.json)
   ========================================================= */
async function loadPortfolioData() {
  let data = FALLBACK_DATA;

  try {
    const response = await fetch("./data/projects.json", { cache: "no-cache" });
    if (response.ok) {
      const json = await response.json();
      if (json && Array.isArray(json.projects) && json.projects.length > 0) {
        data = json;
      }
    }
  } catch (err) {
    console.warn("Usando lista local de projetos (fallback):", err);
  }

  portfolioGeneratedAt = data.generated_at || "";
  allProjects = data.projects;
  updateFilterCounts();
  renderProjects();

  const syncInfo = document.getElementById("sync-info");
  if (syncInfo && data.generated_at) {
    const dt = new Date(data.generated_at);
    if (!Number.isNaN(dt.getTime())) {
      syncInfo.textContent = `Sincronizado automaticamente em ${dt.toLocaleString("pt-BR")}`;
    }
  }
}

/* =========================================================
   INICIALIZAÇÃO
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initRadio();
  initLightbox();
  initFilters();
  loadPortfolioData();
});
