const SUGGEST_DISMISSED_KEY = "langSuggestDismissed";
const DESKTOP_QUERY = "(min-width: 1024px)";

// Idioma a sugerir según el idioma principal del navegador, o null si no hace falta.
// En la página en español se sugiere inglés a cualquier navegador que no esté en español;
// en la página en inglés solo se sugiere español a navegadores en español.
function suggestLanguage(pageLang, browserLangs, dismissed) {
  const primary = String((browserLangs || [])[0] || "").toLowerCase();
  if (dismissed || !primary) return null;
  const browserIsSpanish = primary.startsWith("es");
  if (pageLang === "es") return browserIsSpanish ? null : "en";
  return browserIsSpanish ? "es" : null;
}

// La barra fija de WhatsApp (celular) no repite botones que ya están en pantalla.
function ctaBarVisible({ heroCta, contact }) {
  return !heroCta && !contact;
}

// Estado del menú tras un evento: "toggle", "escape", "navigate" u "outside".
function nextMenuOpen(isOpen, event) {
  return event === "toggle" ? !isOpen : false;
}

function readDismissed() {
  try {
    return localStorage.getItem(SUGGEST_DISMISSED_KEY) === "1";
  } catch (error) {
    return false;
  }
}

function storeDismissed() {
  try {
    localStorage.setItem(SUGGEST_DISMISSED_KEY, "1");
  } catch (error) {
    // Almacenamiento bloqueado (modo privado): el aviso puede volver a salir.
  }
}

function setupLangSuggest() {
  const banner = document.querySelector(".lang-suggest");
  if (!banner) return;
  const browserLangs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
  const target = suggestLanguage(document.documentElement.lang, browserLangs, readDismissed());
  if (target !== banner.dataset.suggestLang) return;
  banner.hidden = false;
  banner.querySelector(".lang-suggest-close").addEventListener("click", () => {
    banner.hidden = true;
    storeDismissed();
  });
}

function setupMenu() {
  const header = document.querySelector(".nav");
  const button = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (!header || !button || !menu) return;
  let open = false;

  const update = (event) => {
    open = nextMenuOpen(open, event);
    header.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-locked", open);
    button.setAttribute("aria-expanded", String(open));
  };

  button.addEventListener("click", () => update("toggle"));
  menu.addEventListener("click", (event) => {
    if (open && event.target.closest("a")) update("navigate");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) {
      update("escape");
      button.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (open && !header.contains(event.target)) update("outside");
  });
  // Al pasar a escritorio el menú vuelve a la barra: se cierra la hoja.
  window.matchMedia(DESKTOP_QUERY).addEventListener("change", (event) => {
    if (event.matches && open) update("outside");
  });
}

// La barra sale cuando el botón del hero ya pasó y se esconde mientras el cierre está en pantalla.
function setupCtaBar() {
  const bar = document.querySelector(".actionbar");
  const heroCta = document.getElementById("hero-cta");
  const contact = document.getElementById("contacto");
  if (!bar) return;
  if (!heroCta || !contact || !("IntersectionObserver" in window)) {
    bar.dataset.bar = "always";
    return;
  }
  const seen = { heroCta: true, contact: false };
  const show = (visible) => {
    if (!visible && bar.contains(document.activeElement)) return;
    bar.dataset.bar = visible ? "shown" : "hidden";
    bar.inert = !visible;
  };
  show(false);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const key = entry.target === heroCta ? "heroCta" : "contact";
      // El botón del hero cuenta como visible mientras no haya salido por arriba.
      seen[key] = key === "heroCta" ? entry.isIntersecting || entry.boundingClientRect.top > 0 : entry.isIntersecting;
    });
    show(ctaBarVisible(seen));
  });
  observer.observe(heroCta);
  observer.observe(contact);
}

// El enlace del menú de la sección que está a media pantalla queda marcado mientras se recorre la página.
// Una sección sin enlace propio (Trabajo, después de Visas) marca el enlace de la anterior.
function setupNavCurrent() {
  if (!("IntersectionObserver" in window)) return;
  const linkOf = new Map();
  let last = null;
  document.querySelectorAll("main > section[id]").forEach((section) => {
    last = document.querySelector(`.nav__links a[href="#${section.id}"]`) || last;
    if (last) linkOf.set(section, last);
  });
  const onScreen = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) onScreen.add(entry.target);
      else onScreen.delete(entry.target);
    });
    const current = new Set([...onScreen].map((section) => linkOf.get(section)));
    new Set(linkOf.values()).forEach((link) => {
      if (current.has(link)) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-49% 0px -50% 0px" });
  linkOf.forEach((_, section) => observer.observe(section));
}

function init() {
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  setupMenu();
  setupCtaBar();
  setupNavCurrent();
  setupLangSuggest();
}

if (typeof module !== "undefined") {
  module.exports = { ctaBarVisible, nextMenuOpen, suggestLanguage };
} else {
  document.addEventListener("DOMContentLoaded", init);
}
