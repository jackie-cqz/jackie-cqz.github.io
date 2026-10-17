'use strict';
(() => {
  const root = document.documentElement;
  const themeButton = document.querySelector('#theme');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
  function updateTheme() {
    const dark = isDark();
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    themeButton.querySelector('.theme-label').textContent = dark ? 'Light' : 'Dark';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1b1e1b' : '#f8f7f3';
  }
  themeButton.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try {localStorage.setItem('portfolio-theme', root.dataset.theme);} catch {}
    updateTheme();
  });
  systemTheme.addEventListener('change', updateTheme);
  updateTheme();

  const copyFeed = document.querySelector('#copy-feed');
  if(copyFeed && navigator.clipboard) {
    copyFeed.hidden = false;
    copyFeed.addEventListener('click', async () => {
      const address = document.querySelector('#feed-url');
      const status = document.querySelector('#feed-copy-status');
      try {
        await navigator.clipboard.writeText(address.value);
        status.textContent = 'Feed URL copied. Paste it into your feed reader.';
        copyFeed.textContent = 'Copied ✓';
      } catch {
        address.focus();
        address.select();
        status.textContent = 'Select the address and copy it manually.';
      }
    });
  }

  const items = [...document.querySelectorAll('.note-item')];
  if(items.length) {
    const input = document.querySelector('#search');
    const buttons = [...document.querySelectorAll('[data-topic]')];
    const params = new URLSearchParams(location.search);
    let topic = params.get('topic') || 'all';
    if(!buttons.some(b => b.dataset.topic === topic)) topic = 'all';
    input.value = params.get('q') || '';
    document.querySelectorAll('.js-controls').forEach(e => e.hidden = false);
    function filter(saveUrl) {
      const query = input.value.trim().toLowerCase();
      let visible = 0;
      items.forEach(item => {
        const show = (topic === 'all' || item.dataset.topicName === topic) && item.dataset.search.includes(query);
        item.hidden = !show;
        if(show) visible++;
      });
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.topic === topic)));
      document.querySelector('#result-count').textContent = `${String(visible).padStart(2, '0')} ${visible === 1 ? 'ENTRY' : 'ENTRIES'}`;
      document.querySelector('#empty-state').hidden = visible !== 0;
      if(saveUrl) {
        const url = new URL(location.href);
        if(topic === 'all') url.searchParams.delete('topic'); else url.searchParams.set('topic', topic);
        if(query) url.searchParams.set('q', input.value.trim()); else url.searchParams.delete('q');
        history.replaceState(null, '', url);
      }
    }
    buttons.forEach(button => button.addEventListener('click', () => {topic=button.dataset.topic;filter(true);}));
    input.addEventListener('input', () => filter(true));
    filter(false);
  }
  document.querySelectorAll('.copy-code').forEach(button => {
    if(!navigator.clipboard) return;
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.closest('.code-block').querySelector('code').textContent);
        button.textContent = 'Copied';
        setTimeout(() => button.textContent='Copy', 1800);
      } catch {button.textContent = 'Select to copy';}
    });
  });
})();
