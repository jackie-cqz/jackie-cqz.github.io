'use strict';
(() => {
  const root = document.documentElement;
  const chinese = root.lang === 'zh-CN';
  const ui = chinese ? {
    dark:'深色',light:'浅色',theme:dark=>`切换${dark?'浅色':'深色'}模式`,
    copied:'已复制',copy:'复制',manual:'请手动选择复制',feedCopied:'订阅地址已复制，请粘贴到 RSS 阅读器。',
    feedManual:'请选中订阅地址并手动复制。',count:n=>`${String(n).padStart(2,'0')} 篇文章`
  } : {
    dark:'Dark',light:'Light',theme:dark=>`Switch to ${dark?'light':'dark'} mode`,
    copied:'Copied',copy:'Copy',manual:'Select to copy',feedCopied:'Feed URL copied. Paste it into your feed reader.',
    feedManual:'Select the address and copy it manually.',count:n=>`${String(n).padStart(2,'0')} ${n===1?'ENTRY':'ENTRIES'}`
  };
  const languageSwitch = document.querySelector('#language-switch');
  function syncLanguageLink() {
    const target = new URL(languageSwitch.href);
    target.search = location.search;
    target.hash = location.hash;
    languageSwitch.href = target.href;
  }
  syncLanguageLink();
  languageSwitch.addEventListener('click', () => {
    syncLanguageLink();
    try {localStorage.setItem('blog-language',languageSwitch.dataset.language);} catch {}
  });
  window.addEventListener('hashchange',syncLanguageLink);
  const themeButton = document.querySelector('#theme');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
  function updateTheme() {
    const dark = isDark();
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', ui.theme(dark));
    themeButton.querySelector('.theme-label').textContent = dark ? ui.light : ui.dark;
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
        status.textContent = ui.feedCopied;
        copyFeed.textContent = `${ui.copied} ✓`;
      } catch {
        address.focus();
        address.select();
        status.textContent = ui.feedManual;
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
      document.querySelector('#result-count').textContent = ui.count(visible);
      document.querySelector('#empty-state').hidden = visible !== 0;
      if(saveUrl) {
        const url = new URL(location.href);
        if(topic === 'all') url.searchParams.delete('topic'); else url.searchParams.set('topic', topic);
        if(query) url.searchParams.set('q', input.value.trim()); else url.searchParams.delete('q');
        history.replaceState(null, '', url);
        syncLanguageLink();
      }
    }
    buttons.forEach(button => button.addEventListener('click', () => {topic=button.dataset.topic;filter(true);}));
    input.addEventListener('input', () => filter(true));
    filter(false);
  }
  const article = document.querySelector('.article-body');
  const tocDetails = document.querySelector('.toc-contents');
  if(article && tocDetails) {
    const headings = [...article.querySelectorAll('h2[id],h3[id]')];
    const links = [...tocDetails.querySelectorAll('nav a[href^="#"]')];
    const groups = [...tocDetails.querySelectorAll('.toc-section')];
    const progress = document.querySelector('.reading-progress');
    const desktop = window.matchMedia('(min-width: 1001px)');
    const resizeToc = () => {tocDetails.open = desktop.matches;};
    resizeToc();
    desktop.addEventListener('change', resizeToc);
    root.classList.add('has-reading-tools');
    progress.hidden = false;
    let pending = false, currentId = '';
    function updateReading() {
      pending = false;
      const rect = article.getBoundingClientRect();
      const start = scrollY + rect.top;
      const distance = Math.max(1, rect.height - innerHeight);
      const fraction = Math.max(0, Math.min(1, (scrollY - start) / distance));
      progress.firstElementChild.style.transform = `scaleX(${fraction})`;
      let current = headings[0];
      for(const heading of headings) {
        if(heading.getBoundingClientRect().top <= 140) current = heading;
        else break;
      }
      if(!current || current.id === currentId) return;
      currentId = current.id;
      const active = links.find(link => link.hash === '#'+currentId);
      links.forEach(link => {
        const selected = link === active;
        link.classList.toggle('is-current',selected);
        if(selected) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
      groups.forEach(group => group.classList.toggle('is-active',group === active?.closest('.toc-section')));
    }
    function scheduleReading() {
      if(pending) return;
      pending = true;
      requestAnimationFrame(updateReading);
    }
    tocDetails.addEventListener('click', event => {
      if(!desktop.matches && event.target.closest('nav a[href^="#"]')) tocDetails.open = false;
    });
    window.addEventListener('scroll',scheduleReading,{passive:true});
    window.addEventListener('resize',scheduleReading);
    window.addEventListener('load',scheduleReading,{once:true});
    updateReading();
  }
  document.querySelectorAll('.copy-code').forEach(button => {
    if(!navigator.clipboard) return;
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.closest('.code-block').querySelector('code').textContent);
        button.textContent = ui.copied;
        setTimeout(() => button.textContent=ui.copy, 1800);
      } catch {button.textContent = ui.manual;}
    });
  });
})();
