(function () {
  "use strict";

  if (document.documentElement.dataset.theme === "dark") {
    document.body.classList.add("ut-dark");
  }

  var navToggle = document.querySelector(".ut-nav-toggle");
  var navLinks = document.querySelector(".ut-nav-links");

  function setMenu(open) {
    if (!navToggle || !navLinks) return;
    navLinks.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", function () {
      setMenu(navToggle.getAttribute("aria-expanded") !== "true");
    });
    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        var wasOpen = navLinks.classList.contains("open");
        setMenu(false);
        if (wasOpen && window.innerWidth <= 900) navToggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) setMenu(false);
    });
  }

  var themeToggle = document.querySelector(".ut-theme-toggle");
  function applyThemeLabel() {
    if (!themeToggle) return;
    var dark = document.body.classList.contains("ut-dark");
    themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
    themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    themeToggle.textContent = dark ? "Light" : "Dark";
  }
  applyThemeLabel();
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      document.body.classList.toggle("ut-dark");
      document.documentElement.dataset.theme = document.body.classList.contains("ut-dark") ? "dark" : "light";
      try {
        localStorage.setItem("utkarna-theme", document.body.classList.contains("ut-dark") ? "dark" : "light");
      } catch (error) {}
      applyThemeLabel();
    });
  }
})();
/* Accordion JS - Simple toggle */
document.querySelectorAll('.ut-accordion-header').forEach(button => {
  button.addEventListener('click', () => {
    const accordionContent = button.nextElementSibling;
    button.classList.toggle('active');
    if (button.classList.contains('active')) {
      accordionContent.style.maxHeight = accordionContent.scrollHeight + 'px';
    } else {
      accordionContent.style.maxHeight = 0;
    }
  });
});

