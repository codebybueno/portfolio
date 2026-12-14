/* =========================================================
   CONFIGURAÇÃO DE CONTATO ADAPTATIVO
   Troque pelo seu e-mail principal (ou configure Email Routing
   no domínio codebybueno.com.br para receber no seu Gmail).
   ========================================================= */
const CONTACT_EMAIL = "contato@codebybueno.com.br";
const WHATSAPP_NUMBER = "5511970967963";

const mobileMediaQuery = window.matchMedia("(max-width: 768px)");

function isMobileViewport() {
  return mobileMediaQuery.matches;
}

function buildContactHref(subject, body) {
  if (isMobileViewport()) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(body)}`;
  }
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* =========================================================
   TOAST DE FEEDBACK (Copiar e-mail no desktop)
   ========================================================= */
let toastTimer = null;

function showToast(message) {
  let toast = document.getElementById("ux-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "ux-toast";
    toast.className = "ux-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add("visible");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("visible");
  }, 2600);
}

async function copyEmailToClipboard() {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } else {
      const temp = document.createElement("textarea");
      temp.value = CONTACT_EMAIL;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
    }
    showToast(`📋 E-mail copiado: ${CONTACT_EMAIL}`);
  } catch {
    showToast(`E-mail: ${CONTACT_EMAIL}`);
  }
}

/* =========================================================
   CONTATO INTELIGENTE (Hero + Rodapé)
   ========================================================= */
function updateStaticContactLinks() {
  const isMobile = isMobileViewport();
  const defaultSubject = "Contato via Portfólio (codebybueno)";
  const defaultBody = "Olá Fernando! Vi seu portfólio e gostaria de conversar sobre seus projetos.";

  // 1. Pill de contato no Hero
  const heroLink =
    document.querySelector('a.social-pill[data-smart-contact="hero"]') ||
    document.querySelector('a.social-pill[href*="wa.me"]');

  if (heroLink) {
    heroLink.dataset.smartContact = "hero";
    heroLink.href = buildContactHref(defaultSubject, defaultBody);

    if (isMobile) {
      heroLink.target = "_blank";
      heroLink.rel = "noopener noreferrer";
      heroLink.innerHTML = '<span aria-hidden="true">💬</span><span>WhatsApp</span>';
      heroLink.title = "Conversar pelo WhatsApp";
    } else {
      heroLink.removeAttribute("target");
      heroLink.removeAttribute("rel");
      heroLink.innerHTML = '<span aria-hidden="true">✉️</span><span>E-mail</span>';
      heroLink.title = `Enviar e-mail para ${CONTACT_EMAIL}`;
    }
  }

  // 2. Botão principal no Rodapé + botão Copiar E-mail no Desktop
  const footerLink =
    document.querySelector('a.contact-link[data-smart-contact="footer"]') ||
    document.querySelector('a.contact-link[href*="wa.me"]');

  if (footerLink) {
    footerLink.dataset.smartContact = "footer";
    footerLink.href = buildContactHref(
      "Solicitação de demonstração — Portfólio",
      "Olá Fernando! Gostaria de solicitar uma demonstração dos projetos do seu portfólio."
    );

    const actionsWrapper = footerLink.parentElement;
    let copyBtn = document.getElementById("copy-email-btn");

    if (!copyBtn && actionsWrapper) {
      copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.id = "copy-email-btn";
      copyBtn.className = "copy-email-btn";
      copyBtn.textContent = "📋 Copiar e-mail";
      copyBtn.title = `Copiar ${CONTACT_EMAIL}`;
      copyBtn.addEventListener("click", copyEmailToClipboard);
      actionsWrapper.appendChild(copyBtn);
    }

    if (isMobile) {
      footerLink.target = "_blank";
      footerLink.rel = "noopener noreferrer";
      footerLink.textContent = "💬 Solicitar Demonstração / WhatsApp";
      if (copyBtn) copyBtn.hidden = true;
    } else {
      footerLink.removeAttribute("target");
      footerLink.removeAttribute("rel");
      footerLink.textContent = "✉️ Solicitar Demonstração por E-mail";
      if (copyBtn) copyBtn.hidden = false;
    }
  }
}

/* =========================================================
   CARDS: TRANSFORMA BOTÕES "SOB CONSULTA" EM CONTATO DIRETO
   E CENTRALIZA GRADE APENAS QUANDO HOUVER 1 CARD SOZINHO
   ========================================================= */
function enhanceCardButton(link, projectTitle) {
  const isMobile = isMobileViewport();
  const cleanTitle = projectTitle.replace(/^[\p{Emoji}\p{Extended_Pictographic}\s]+/u, "").trim() || projectTitle;
  const subject = `Demonstração — ${cleanTitle}`;
  const body = `Olá Fernando! Vi o projeto "${cleanTitle}" no seu portfólio e gostaria de saber mais ou ver uma demonstração.`;

  link.href = buildContactHref(subject, body);

  if (isMobile) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "💬 Solicitar demonstração";
    link.title = `Solicitar demonstração de ${cleanTitle} via WhatsApp`;
  } else {
    link.removeAttribute("target");
    link.removeAttribute("rel");
    link.textContent = "✉️ Solicitar demonstração";
    link.title = `Solicitar demonstração de ${cleanTitle} por e-mail`;
  }
}

function enhanceGrids() {
  const grids = document.querySelectorAll(".projects-grid");

  grids.forEach((grid) => {
    const cards = grid.querySelectorAll(":scope > .project-card");
    // Centraliza somente se a seção inteira tiver exatamente 1 card
    grid.classList.toggle("is-single", cards.length === 1);

    cards.forEach((card) => {
      const titleEl = card.querySelector(".card-title");
      const projectTitle = titleEl ? titleEl.textContent.trim() : "Projeto";

      // Converte span desabilitado em link clicável de solicitação
      const disabledSpan = card.querySelector("span.card-cta.cta-disabled");
      if (disabledSpan) {
        const reqLink = document.createElement("a");
        reqLink.className = "card-cta cta-request";
        reqLink.dataset.smartContact = "card";
        reqLink.dataset.projectTitle = projectTitle;
        enhanceCardButton(reqLink, projectTitle);
        disabledSpan.replaceWith(reqLink);
        return;
      }

      // Atualiza links de cards já convertidos caso mude entre mobile/desktop
      const existingReq = card.querySelector('a.card-cta[data-smart-contact="card"]');
      if (existingReq) {
        enhanceCardButton(existingReq, existingReq.dataset.projectTitle || projectTitle);
      }
    });
  });
}

function initContactUX() {
  updateStaticContactLinks();
  enhanceGrids();

  // Observa re-renderizações dos cards (ex: ao clicar nos filtros ou carregar JSON)
  document.querySelectorAll(".projects-grid").forEach((grid) => {
    const observer = new MutationObserver(() => enhanceGrids());
    observer.observe(grid, { childList: true });
  });

  // Atualiza automaticamente se a tela mudar entre desktop e mobile
  mobileMediaQuery.addEventListener("change", () => {
    updateStaticContactLinks();
    enhanceGrids();
  });
}

document.addEventListener("DOMContentLoaded", initContactUX);
