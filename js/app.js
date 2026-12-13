/* =========================================================
   FALLBACK LOCAL (usado apenas se data/projects.json falhar)
   ========================================================= */
const FALLBACK_DATA = {
  generated_at: null,
  projects: [
    {
      slug: "gapp",
      title: "🏥 GAPP CME",
      status: "producao",
      access: "restrito",
      description:
        "Aplicação central desenvolvida para apoiar a organização, controle e os fluxos de trabalho dentro da Central de Material e Esterilização.",
      url: "https://gappcccme.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/gapp.jpg",
      img_mobile: "./assets/gapp_mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "cmepedidos",
      title: "📋 CME Pedidos",
      status: "producao",
      access: "restrito",
      description:
        "Sistema voltado para agilizar o controle, registro e o gerenciamento de pedidos de materiais e insumos.",
      url: "https://cmepedidos.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/cmepedidos.jpg",
      img_mobile: "./assets/cmepedidos_mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "solicitacao",
      title: "🏢 Solicitação de Unidades",
      status: "producao",
      access: "restrito",
      description:
        "Interface intuitiva projetada para facilitar as solicitações de materiais vindas das diversas unidades do hospital para a CME.",
      url: "https://solicitacaounidades.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/solicitacao.jpg",
      img_mobile: "./assets/solicitacao_mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "zpl",
      title: "🏷️ Gerador ZPL",
      status: "producao",
      access: "livre",
      description:
        "Ferramenta útil para geração e formatação de códigos ZPL (Zebra), facilitando a impressão de etiquetas de identificação.",
      url: "https://geradorzpl.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/zpl.jpg",
      img_mobile: "./assets/zpl_mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "track",
      title: "🔍 Track CME",
      status: "desenvolvimento",
      access: "restrito",
      description:
        "Sistema focado no rastreamento e acompanhamento detalhado de itens e processos dentro da CME, aumentando o controle operacional.",
      url: "https://trackcme.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/track.jpg",
      img_mobile: "./assets/track_mobile.jpg",
      updated_at: null,
      updates: []
    },
    {
      slug: "docflow",
      title: "📄 DocFlow",
      status: "desenvolvimento",
      access: "livre",
      description:
        "Ferramenta projetada para automatizar a geração, organização e o fluxo de documentos e relatórios institucionais.",
      url: "https://docflowgenerator.streamlit.app/",
      stack: ["Python", "Streamlit"],
      img_pc: "./assets/docflow.jpg",
      img_mobile: "./assets/docflow_mobile.jpg",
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
  const isProd = project.status === "producao";
  const isFree = project.access === "livre";

  const statusBadge = isProd
    ? '<span class="badge badge-prod">🟢 EM PRODUÇÃO</span>'
    : '<span class="badge badge-dev">🚧 DESENVOLVIMENTO</span>';

  const accessBadge = isFree
    ? '<span class="badge badge-public">🌐 ACESSO LIVRE</span>'
    : '<span class="badge badge-lock">🔒 RESTRITO</span>';

  const ctaLabel = isFree ? "🚀 Testar Ferramenta" : "🔗 Abrir Aplicação";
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
      <img class="preview-img" loading="lazy" alt="Prévia de ${escapeHtml(project.title)}" />
      <span class="preview-zoom-hint">🔍 Ampliar</span>
      <div class="img-fallback" hidden>
        <span class="img-fallback-icon">📷</span>
        <span>Prévia em breve</span>
      </div>
    </div>

    <p class="card-desc">${escapeHtml(project.description)}</p>

    <div class="card-meta">
      <div class="stack-list">${stackHtml}</div>
      ${updatedHtml}
    </div>

    ${updatesHtml}

    ${
      project.url
        ? `<a href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer" class="${ctaClass}">${ctaLabel}</a>`
        : `<span class="card-cta" style="opacity:0.6;cursor:default;">🔒 Demonstração sob consulta</span>`
    }
  `;

  const imgEl = card.querySelector(".preview-img");
  const zoomHint = card.querySelector(".preview-zoom-hint");
  const fallbackEl = card.querySelector(".img-fallback");
  const tabBtns = card.querySelectorAll(".tab-btn");

  let currentView = "pc";

  function showFallback() {
    imgEl.hidden = true;
    zoomHint.hidden = true;
    fallbackEl.hidden = false;
  }

  function loadPreview(view) {
    currentView = view;
    const rawUrl = view === "pc" ? project.img_pc : project.img_mobile;

    if (!rawUrl) {
      showFallback();
      return;
    }

    const version = project.updated_at || portfolioGeneratedAt;
    fallbackEl.hidden = true;
    imgEl.hidden = false;
    zoomHint.hidden = false;
    imgEl.src = withCacheBuster(rawUrl, version);
  }

  imgEl.addEventListener("error", showFallback);

  imgEl.addEventListener("click", () => {
    if (!imgEl.hidden && imgEl.src) {
      const label = `${project.title} — ${currentView === "pc" ? "Versão PC" : "Versão Mobile"}`;
      openLightbox(imgEl.src, label);
    }
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => b.setAttribute("aria-selected", "false"));
      btn.setAttribute("aria-selected", "true");
      loadPreview(btn.dataset.view);
    });
  });

  loadPreview("pc");

  return card;
}

/* =========================================================
   FILTRAGEM & RENDERIZAÇÃO GERAL
   ========================================================= */
function updateFilterCounts() {
  document.getElementById("count-all").textContent = allProjects.length;
  document.getElementById("count-producao").textContent = allProjects.filter(
    (p) => p.status === "producao"
  ).length;
  document.getElementById("count-desenvolvimento").textContent = allProjects.filter(
    (p) => p.status === "desenvolvimento"
  ).length;
  document.getElementById("count-livre").textContent = allProjects.filter(
    (p) => p.access === "livre"
  ).length;
}

function renderProjects() {
  const filtered = allProjects.filter((p) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "producao") return p.status === "producao";
    if (activeFilter === "desenvolvimento") return p.status === "desenvolvimento";
    if (activeFilter === "livre") return p.access === "livre";
    return true;
  });

  const prodList = filtered.filter((p) => p.status === "producao");
  const devList = filtered.filter((p) => p.status === "desenvolvimento");

  const sectionProd = document.getElementById("section-producao");
  const sectionDev = document.getElementById("section-desenvolvimento");
  const dividerSections = document.getElementById("divider-sections");
  const emptyState = document.getElementById("empty-state");

  const gridProd = document.getElementById("grid-producao");
  const gridDev = document.getElementById("grid-desenvolvimento");

  gridProd.innerHTML = "";
  gridDev.innerHTML = "";

  prodList.forEach((p) => gridProd.appendChild(createProjectCard(p)));
  devList.forEach((p) => gridDev.appendChild(createProjectCard(p)));

  sectionProd.hidden = prodList.length === 0;
  sectionDev.hidden = devList.length === 0;
  dividerSections.hidden = prodList.length === 0 || devList.length === 0;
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
  initLightbox();
  initFilters();
  loadPortfolioData();
});
