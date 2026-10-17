import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://jackie-cqz.github.io';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const write = (name, content) => { const file = path.join(root, name); fs.mkdirSync(path.dirname(file), {recursive:true}); fs.writeFileSync(file, content); };
const dateLabel = date => new Intl.DateTimeFormat('en-GB', {day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${date}T12:00:00Z`));
const external = (url, label) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true"> ↗</span></a>`;
function inline(value) {
  let result = '', cursor = 0;
  const tokens = /`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*/g;
  for (const token of value.matchAll(tokens)) {
    result += escape(value.slice(cursor, token.index));
    result += token[1] ? `<code>${escape(token[1])}</code>` : token[2] ? external(token[3], escape(token[2])) : `<strong>${escape(token[4])}</strong>`;
    cursor = token.index + token[0].length;
  }
  return result + escape(value.slice(cursor));
}
function markdown(body) {
  const lines = body.trim().split(/\r?\n/), html = [], toc = [], ids = new Set();
  for (let i=0; i<lines.length;) {
    if (!lines[i].trim()) {i++; continue;}
    if (lines[i].startsWith('```')) {
      const language = lines[i++].slice(3).trim() || 'text', code=[];
      while(i<lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      if(i===lines.length) throw new Error('Unclosed code block');
      i++;
      html.push(`<figure class="code-block"><figcaption><span>${escape(language)}</span><button class="copy-code" type="button" hidden>Copy</button></figcaption><pre><code>${escape(code.join('\n'))}</code></pre></figure>`);
    } else if (/^#{2,3} /.test(lines[i])) {
      const [,marks,title] = lines[i++].match(/^(#{2,3}) (.+)$/), base=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      let id=base,n=2;while(ids.has(id))id=`${base}-${n++}`;ids.add(id);
      html.push(`<h${marks.length} id="${id}">${inline(title)}</h${marks.length}>`);
      if(marks.length===2)toc.push({id,title});
    } else if(lines[i].startsWith('- ')) {
      const items=[];while(i<lines.length && lines[i].startsWith('- '))items.push(`<li>${inline(lines[i++].slice(2))}</li>`);
      html.push(`<ul>${items.join('')}</ul>`);
    } else {
      const paragraph=[];while(i<lines.length && lines[i].trim() && !/^(#{2,3} |```|- )/.test(lines[i]))paragraph.push(lines[i++]);
      html.push(`<p>${inline(paragraph.join(' '))}</p>`);
    }
  }
  return {html:html.join('\n'),toc};
}
const posts = fs.readdirSync(path.join(root,'content/posts')).filter(f=>f.endsWith('.md')).sort().map(file => {
  const raw=fs.readFileSync(path.join(root,'content/posts',file),'utf8');
  const parts=raw.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]+)$/);
  if(!parts)throw new Error(`Invalid front matter: ${file}`);
  const meta=JSON.parse(parts[1]),body=parts[2];
  for(const field of ['slug','title','date','topic','summary'])if(typeof meta[field]!=='string'||!meta[field])throw new Error(`Missing ${field}: ${file}`);
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug))throw new Error('Invalid slug');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(meta.date) || Number.isNaN(Date.parse(meta.date)))throw new Error('Invalid date');
  if(meta.source && (typeof meta.source!=='string' || !meta.source.startsWith('https://') || typeof meta.sourceLabel!=='string' || !meta.sourceLabel))throw new Error('Source needs an HTTPS URL and a sourceLabel');
  if(meta.sourceLabel && !meta.source)throw new Error('sourceLabel needs a source URL');
  return {...meta,body,...markdown(body),minutes:Math.max(1,Math.ceil(body.split(/\s+/).length/220))};
}).sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
if(!posts.length || new Set(posts.map(p=>p.slug)).size!==posts.length)throw new Error('Empty or duplicate posts');
const topics=[...new Set(posts.map(p=>p.topic))];
const postHref=(post,prefix='')=>`${prefix}posts/${post.slug}/`;
const metaLine=post=>`<span class="topic">${escape(post.topic)}</span><span class="meta-separator">/</span><time datetime="${post.date}">${dateLabel(post.date)}</time><span class="meta-separator">/</span><span>${post.minutes} min read</span>`;
function header(prefix,current) {
  return `<a class="skip-link" href="#main">Skip to content</a>
  <header class="header shell"><a class="brand" href="${prefix}index.html"><span class="brand-mark" aria-hidden="true">j<span>.</span></span><span>jackie-cqz<span class="brand-subtitle">FIELD NOTES ON SOFTWARE &amp; AI</span></span></a><nav aria-label="Main navigation">${[['index.html','Writing','writing'],['archive.html','Archive','archive'],['about.html','About','about']].map(([href,label,id])=>`<a href="${prefix}${href}"${current===id?' aria-current="page"':''}>${label}</a>`).join('')}</nav><div class="header-actions"><a class="rss-link" href="${prefix}feed.xml">RSS <span aria-hidden="true">↗</span></a><button id="theme" type="button" aria-label="Switch to dark mode" aria-pressed="false"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="theme-label">Dark</span></button></div></header>`;
}
function page({title,description,body,prefix='',current='writing',url='/',article}) {
  const ld=article?`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'BlogPosting',headline:article.title,datePublished:article.date,author:{'@type':'Person',name:'jackie-cqz'},url:origin+url,description:article.summary}).replaceAll('<','\\u003c')}</script>`:'';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#f8f7f3"><title>${escape(title)} · jackie-cqz</title><meta name="description" content="${escape(description)}"><meta property="og:title" content="${escape(title)} · jackie-cqz"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="${article?'article':'website'}"><meta property="og:url" content="${origin+url}"><link rel="canonical" href="${origin+url}"><link rel="alternate" type="application/rss+xml" title="jackie-cqz — Field Notes" href="${prefix}feed.xml"><link rel="icon" href="${prefix}favicon.svg"><script>try{const t=localStorage.getItem('portfolio-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;}catch{}</script><link rel="stylesheet" href="${prefix}styles.css"><script src="${prefix}script.js" defer></script>${ld}</head>
<body>${header(prefix,current)}<main id="main" class="shell">${body}</main><footer class="footer shell"><span class="footer-signature">jackie-cqz<span>.</span> <span class="footer-caption">A notebook, always in progress.</span></span><div><a href="${prefix}feed.xml">RSS feed</a><a href="https://github.com/jackie-cqz" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="#main">Back to top ↑</a></div></footer></body></html>\n`;
}
function filterBar() {
  return `<div class="filter-bar js-controls" hidden><div class="topic-filters" role="group" aria-label="Filter notes by topic"><button type="button" data-topic="all" aria-pressed="true">All notes</button>${topics.map(t=>`<button type="button" data-topic="${escape(t)}" aria-pressed="false">${escape(t)}</button>`).join('')}</div><label class="search-box"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><span class="sr-only">Search notes</span><input id="search" type="search" placeholder="Search notes…" autocomplete="off"></label></div>`;
}
function itemAttrs(post) {return `class="note-item" data-topic-name="${escape(post.topic)}" data-search="${escape(`${post.title} ${post.summary} ${post.topic} ${post.body}`.toLowerCase())}"`;}
function noteRow(post,index,prefix='') {
  return `<article ${itemAttrs(post)}><div class="note-row"><span class="note-number mono">${String(index+1).padStart(2,'0')}</span><div><div class="note-meta">${metaLine(post)}</div><h3><a href="${postHref(post,prefix)}">${escape(post.title)}</a></h3><p>${escape(post.summary)}</p><a class="read-link" href="${postHref(post,prefix)}">Read note <span aria-hidden="true">↗</span><span class="sr-only">: ${escape(post.title)}</span></a></div></div></article>`;
}
function sidebar(prefix='') {
  return `<aside class="notebook-sidebar" aria-label="About the notebook"><section class="sidebar-intro"><p class="eyebrow"><span class="orange-dot"></span> THE NOTEBOOK</p><h2>Code. Context.<br>Things learned.</h2><p>I'm jackie-cqz. This is where I write about agent memory, developer tools, and the details that make AI systems work.</p><a class="read-link" href="${prefix}about.html">A little more about me ↗</a></section><section class="sidebar-section"><h2 class="eyebrow">EXPLORE BY TOPIC</h2>${topics.map(t=>`<a class="topic-row" href="${prefix}index.html?topic=${encodeURIComponent(t)}#notes"><span>${escape(t)}</span><span class="mono">${String(posts.filter(p=>p.topic===t).length).padStart(2,'0')}</span></a>`).join('')}</section><section class="sidebar-section"><h2 class="eyebrow">IN THE WORKSHOP</h2><a class="workshop-link" href="https://github.com/jackie-cqz/AgentMeld" target="_blank" rel="noopener noreferrer"><span>AgentMeld <span aria-hidden="true">↗</span></span><small>Inspectable multi-agent work.</small></a><a class="workshop-link" href="https://github.com/jackie-cqz/dsh-jev-plugin" target="_blank" rel="noopener noreferrer"><span>DSH × TypeSafe Jev <span aria-hidden="true">↗</span></span><small>Typed decisions for agents.</small></a></section><section class="sidebar-section rss-note"><span class="rss-glyph" aria-hidden="true">◔</span><h2>Keep up, quietly.</h2><p>A feed for your reader. No inbox required.</p><a class="read-link" href="${prefix}feed.xml">Subscribe via RSS ↗</a></section></aside>`;
}
const diagram=`<div class="memory-illustration" aria-hidden="true"><span class="diagram-label mono">CONTEXT / ACROSS SESSIONS</span><div class="session-box"><span class="mono">SESSION A</span><span class="session-lines"><i></i><i></i><i></i></span></div><div class="diagram-flow"><span>↓</span><div class="memory-box"><span class="memory-glyph">≋</span><span>Memory</span><small class="mono">PERSIST · RETRIEVE</small></div><span>↓</span></div><div class="session-box second"><span class="mono">SESSION B</span><span class="session-lines"><i></i><i></i><i></i></span></div><span class="diagram-bottom mono">A NEW CONVERSATION.<br>A CONTINUING THREAD.</span></div>`;
const featured=posts[0];
const home=`<section class="blog-intro"><p class="eyebrow"><span class="orange-dot"></span> AN ENGINEERING NOTEBOOK</p><h1>Thinking in systems<span class="accent">.</span></h1><div class="intro-bottom"><p>Notes on AI agents, memory, and the craft of building software.<br>Small details. Longer threads.</p><span class="edition mono">${String(posts.length).padStart(2,'0')} NOTES &amp; COUNTING<br>EST. 2026</span></div></section><div class="index-layout"><section id="notes" class="notes-column" aria-labelledby="notes-title"><div class="section-title"><h2 id="notes-title">The latest notes</h2><span id="result-count" class="mono" role="status" aria-live="polite">${String(posts.length).padStart(2,'0')} ENTRIES</span></div>${filterBar()}<div class="note-list"><article ${itemAttrs(featured)}><div class="featured-note"><div class="featured-copy"><p class="eyebrow">FEATURED NOTE <span aria-hidden="true">↗</span></p><div class="note-meta"><span class="topic">${escape(featured.topic)}</span><span class="meta-separator">/</span><span>${featured.minutes} min read</span></div><h3><a href="${postHref(featured)}">${escape(featured.title)}</a></h3><p>${escape(featured.summary)}</p><a class="read-link" href="${postHref(featured)}">Read the note <span aria-hidden="true">↗</span></a><time class="featured-date mono" datetime="${featured.date}">${dateLabel(featured.date)}</time></div>${diagram}</div></article>${posts.slice(1).map((p,i)=>noteRow(p,i+1)).join('')}</div><p id="empty-state" class="empty-state" hidden>No notes match this search. Try another topic or a shorter phrase.</p><div class="archive-cta"><span class="mono">EVERY NOTE, IN ONE PLACE.</span><a class="read-link" href="archive.html">Browse the archive ↗</a></div></section>${sidebar()}</div>`;
write('index.html',page({title:'Field Notes',description:'An engineering notebook on AI agents, memory, and developer tools by jackie-cqz.',body:home}));
const archive=`<section class="page-intro"><p class="eyebrow">THE FULL INDEX</p><h1>The archive<span class="accent">.</span></h1><p>Every note, collected by date. Follow a topic or find a thread.</p></section><div class="index-layout"><section id="notes" class="notes-column" aria-labelledby="notes-title"><div class="section-title"><h2 id="notes-title">All notes</h2><span id="result-count" class="mono" role="status" aria-live="polite">${String(posts.length).padStart(2,'0')} ENTRIES</span></div>${filterBar()}<div class="note-list">${posts.map((p,i)=>noteRow(p,i)).join('')}</div><p id="empty-state" class="empty-state" hidden>No notes match this search. Try another topic or a shorter phrase.</p></section>${sidebar()}</div>`;
write('archive.html',page({title:'Archive',description:'Browse all engineering notes by date and topic.',body:archive,current:'archive',url:'/archive.html'}));
const about=`<section class="page-intro"><p class="eyebrow">BEHIND THE NOTEBOOK</p><h1>Hello, I'm jackie-cqz<span class="accent">.</span></h1><p>Building things. Taking notes. Following the interesting questions.</p></section><div class="about-layout"><div class="prose"><p>I work on AI systems, autonomous agents, and privacy-preserving machine learning. My interests span agent memory and collaboration, vision-language models, robotics, and the engineering that connects models to working systems.</p><h2>What this notebook is for</h2><p>A place to explain a design decision, follow a bug across a boundary, or understand the small details behind a useful feature. The initial notes examine public, merged contributions. Each links to its implementation and separates recorded validation from broader engineering observations.</p><h2>Open-source contributions</h2><div class="about-contribution"><h3>${external('https://github.com/oceanbase/powercontext','PowerContext')}</h3><p>Contributor to the ZCode CLI and Windows desktop integration: prompt capture, MCP access, setup and diagnostics, and Memory/Handoff workflows.</p>${external('https://github.com/oceanbase/powercontext/pull/1752','PR #1752 · Merged')}</div><div class="about-contribution"><h3>${external('https://github.com/esengine/DeepSeek-Reasonix','DeepSeek-Reasonix')}</h3><p>Contributed configurable terminal themes and provider/plugin model-grouping fixes across the desktop and CLI interfaces.</p>${external('https://github.com/esengine/DeepSeek-Reasonix/pull/7210','PR #7210 · Merged')} <span class="meta-separator">/</span> ${external('https://github.com/esengine/DeepSeek-Reasonix/pull/8097','PR #8097 · Merged')}</div><h2>Personal projects</h2><div class="about-project-grid"><article><h3>${external('https://github.com/jackie-cqz/AgentMeld','AgentMeld')}</h3><p>A local-first workspace for multi-agent collaboration and inspectable execution.</p></article><article><h3>${external('https://github.com/jackie-cqz/dsh-jev-plugin','DSH × TypeSafe Jev')}</h3><p>Typed decision tools and configurable guardrails for DeepSeek Harness.</p></article></div><h2>Elsewhere</h2><p>Find the code and public work on ${external('https://github.com/jackie-cqz','GitHub')}, or follow new notes through the <a href="feed.xml">RSS feed</a>.</p></div><aside class="about-margin"><span class="large-asterisk" aria-hidden="true">✳</span><p class="eyebrow">CURRENT THREADS</p><ul><li>Persistent agent memory</li><li>Multi-agent collaboration</li><li>Reliable developer tools</li><li>Private AI systems</li></ul></aside></div>`;
write('about.html',page({title:'About',description:'About the engineering notebook, open-source contributions, and projects by jackie-cqz.',body:about,current:'about',url:'/about.html'}));
for(const post of posts) {
  const related=posts.filter(p=>p.slug!==post.slug).slice(0,2);
  const sourceBadge=post.source?'<span class="source-label">Source-based note</span>':'';
  const sourceEnd=post.source?`<p>Implementation reference: ${external(post.source,escape(post.sourceLabel))}. This note describes the linked change; it is not a claim about every current version.</p>`:'';
  const sourceAside=post.source?`<a class="source-reference" href="${escape(post.source)}" target="_blank" rel="noopener noreferrer"><span class="eyebrow">FOLLOW THE CODE</span>${escape(post.sourceLabel)} ↗</a>`:'';
  const article=`<div class="article-top"><a class="back-link" href="../../index.html#notes">← All notes</a><span class="mono">ENGINEERING NOTE</span></div><header class="article-header"><div class="note-meta">${metaLine(post)}</div><h1>${escape(post.title)}</h1><p class="article-deck">${escape(post.summary)}</p><div class="article-byline"><span>Written by <a href="../../about.html">jackie-cqz</a></span>${sourceBadge}</div></header><div class="reading-layout"><article class="prose article-body">${post.html}<div class="article-end"><span class="end-mark" aria-hidden="true">✳</span>${sourceEnd}</div></article><aside class="toc"><nav aria-label="On this page"><p class="eyebrow">IN THIS NOTE</p>${post.toc.map(t=>`<a href="#${t.id}">${escape(t.title)}</a>`).join('')}</nav>${sourceAside}</aside></div><section class="related-notes" aria-labelledby="related-title"><div class="section-title"><h2 id="related-title">Follow another thread</h2><a class="read-link" href="../../archive.html">All notes ↗</a></div><div class="related-grid">${related.map(p=>`<article><span class="topic">${escape(p.topic)}</span><h3><a href="${postHref(p,'../../')}">${escape(p.title)}</a></h3><span class="mono">${p.minutes} MIN READ ↗</span></article>`).join('')}</div></section>`;
  write(`posts/${post.slug}/index.html`,page({title:post.title,description:post.summary,body:article,prefix:'../../',url:`/posts/${post.slug}/`,article:post}));
}
const xmlEscape=value=>escape(value).replaceAll('&#39;','&apos;');
write('feed.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>jackie-cqz — Field Notes</title><link>${origin}/</link><description>Notes on AI agents, memory, and developer tools.</description><language>en</language><lastBuildDate>${new Date(posts[0].date+'T12:00:00Z').toUTCString()}</lastBuildDate><atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml"/>${posts.map(p=>`<item><title>${xmlEscape(p.title)}</title><link>${origin}/posts/${p.slug}/</link><guid isPermaLink="true">${origin}/posts/${p.slug}/</guid><pubDate>${new Date(p.date+'T12:00:00Z').toUTCString()}</pubDate><category>${xmlEscape(p.topic)}</category><description>${xmlEscape(p.summary)}</description></item>`).join('')}</channel></rss>\n`);
const urls=['/','/archive.html','/about.html',...posts.map(p=>`/posts/${p.slug}/`)];
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url=>`<url><loc>${origin}${url}</loc></url>`).join('')}</urlset>\n`);
write('robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
write('404.html',page({title:'Note not found',description:'This page could not be found.',current:'',prefix:'/',url:'/404.html',body:'<section class="page-intro not-found"><p class="eyebrow">404 / A LOOSE THREAD</p><h1>This page got away.</h1><p>The note may have moved, or the address might be incomplete.</p><a class="read-link" href="/">Back to the notebook ↗</a></section>'}));
write('.nojekyll','');
console.log(`Built ${posts.length} notes, home, archive, about, 404, RSS, and sitemap.`);
