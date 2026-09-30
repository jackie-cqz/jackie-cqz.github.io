'use strict';
(() => {
  const root = document.documentElement;
  const themeButton = document.querySelector('#theme');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  function isDark() {
    return root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
  }

  function updateThemeButton() {
    const dark = isDark();
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1c1e1b' : '#f6f5f0';
  }

  themeButton.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
    updateThemeButton();
  });

  systemTheme.addEventListener('change', updateThemeButton);
  updateThemeButton();
})();
