import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {messages} from './i18n.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const articleAssetVersion=createHash('sha256').update(fs.readFileSync(path.join(root,'styles.css'))).update(fs.readFileSync(path.join(root,'script.js'))).digest('hex').slice(0,12);
const origin='https://jackie-cqz.github.io';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const write=(name,content)=>{const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);};
const href=(locale,name='')=>`${locale==='zh'?'/zh/':'/'}${name}`;
const external=(url,label)=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true"> ↗</span></a>`;
const contributions=JSON.parse(fs.readFileSync(path.join(root,'content/contributions.json'),'utf8'));
const topicCatalog=JSON.parse(fs.readFileSync(path.join(root,'content/topics.json'),'utf8'));
if(!Array.isArray(topicCatalog)||new Set(topicCatalog.map(topic=>topic.id)).size!==topicCatalog.length||topicCatalog.some(topic=>!topic.id||!topic.labels?.en||!topic.labels?.zh))throw new Error('Invalid topic catalog');
if(contributions.author!=='jackie-cqz'||!/^\d{4}-\d{2}-\d{2}$/.test(contributions.checkedAt))throw new Error('Invalid contribution snapshot');
for(const project of contributions.projects) {
  if(project.url!==`https://github.com/${project.repository}`||new Set(project.prs.map(pr=>pr.number)).size!==project.prs.length)throw new Error('Invalid contribution project');
  for(const pr of project.prs) {
    if(!['merged','open','closed','draft'].includes(pr.state)||pr.url!==`${project.url}/pull/${pr.number}`)throw new Error('Invalid contribution PR');
    for(const locale of ['en','zh'])if(!pr.title[locale]||!pr.summary[locale])throw new Error('Missing contribution translation');
  }
}
function inline(value) {
  let result='',cursor=0;
  for(const token of value.matchAll(/`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*/g)) {
    result+=escape(value.slice(cursor,token.index));
    result+=token[1]?`<code>${escape(token[1])}</code>`:token[2]?external(token[3],escape(token[2])):`<strong>${escape(token[4])}</strong>`;
    cursor=token.index+token[0].length;
  }
  return result+escape(value.slice(cursor));
}
function markdown(body,t,sharedIds) {
  const lines=body.trim().split(/\r?\n/),html=[],toc=[],headingIds=[],ids=new Set();
  const cells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(cell=>cell.trim());
  const tableAt=index=>lines[index]?.trim().startsWith('|')&&/^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?$/.test(lines[index+1]?.trim()||'');
  for(let i=0;i<lines.length;) {
    if(!lines[i].trim()){i++;continue;}
    if(lines[i]===':::steps') {
      const groups=[[]];i++;
      while(i<lines.length&&lines[i]!==':::') {
        if(lines[i]==='---')groups.push([]);else if(lines[i].trim())groups.at(-1).push(lines[i]);i++;
      }
      if(i===lines.length||groups.length<2||groups.some(group=>group.length<2))throw new Error('Invalid workflow steps');i++;
      html.push(`<figure class="workflow-figure"><figcaption>${t.workflowDiagram}</figcaption><ol class="workflow-steps">${groups.map(([title,...description],index)=>`<li><span class="workflow-number mono" aria-hidden="true">${String(index+1).padStart(2,'0')}</span><h4>${inline(title)}</h4><p>${inline(description.join(' '))}</p></li>`).join('')}</ol></figure>`);
    } else if(lines[i].startsWith('```')) {
      const language=lines[i++].slice(3).trim()||'text',code=[];
      while(i<lines.length&&!lines[i].startsWith('```'))code.push(lines[i++]);
      if(i===lines.length)throw new Error('Unclosed code block');i++;
      html.push(`<figure class="code-block"><figcaption><span>${escape(language)}</span><button class="copy-code" type="button" hidden>${t.copy}</button></figcaption><pre><code>${escape(code.join('\n'))}</code></pre></figure>`);
    } else if(tableAt(i)) {
      const headers=cells(lines[i]),rows=[];i+=2;
      while(i<lines.length&&lines[i].trim().startsWith('|')) {
        const row=cells(lines[i++]);if(row.length!==headers.length)throw new Error('Inconsistent table columns');rows.push(row);
      }
      html.push(`<div class="table-scroll" role="region" aria-label="${t.tableAria}" tabindex="0"><table><thead><tr>${headers.map(cell=>`<th scope="col">${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if(/^> ?/.test(lines[i])) {
      const quote=[];while(i<lines.length&&/^> ?/.test(lines[i]))quote.push(lines[i++].replace(/^> ?/,''));
      html.push(`<blockquote><span class="quote-label">${t.examplePrompt}</span><p>${inline(quote.join(' '))}</p></blockquote>`);
    } else if(/^#{2,3} /.test(lines[i])) {
      const [,marks,title]=lines[i++].match(/^(#{2,3}) (.+)$/);
      const base=sharedIds?.[headingIds.length]||title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||`section-${headingIds.length+1}`;
      let id=base,n=2;while(ids.has(id))id=`${base}-${n++}`;ids.add(id);headingIds.push(id);
      const number=marks.length===2?String(toc.filter(heading=>heading.level===2).length+1).padStart(2,'0'):'';
      html.push(`<h${marks.length} id="${id}">${number?`<span class="section-number" aria-hidden="true">${number}</span>`:''}<span>${inline(title)}</span></h${marks.length}>`);
      toc.push({id,title,level:marks.length});
    } else if(/^(?:\*{3,}|-{3,})$/.test(lines[i].trim())) {
      html.push('<hr>');i++;
    } else if(lines[i].startsWith('- ')) {
      const items=[];while(i<lines.length&&lines[i].startsWith('- '))items.push(`<li>${inline(lines[i++].slice(2))}</li>`);
      html.push(`<ul>${items.join('')}</ul>`);
    } else {
      const paragraph=[];while(i<lines.length&&lines[i].trim()&&!/^(#{2,3} |```|:::steps$|- |> ?|\*{3,}$|-{3,}$)/.test(lines[i])&&!tableAt(i))paragraph.push(lines[i++]);
      html.push(`<p>${inline(paragraph.join(' '))}</p>`);
    }
  }
  if(sharedIds&&headingIds.length!==sharedIds.length)throw new Error('Translation must keep the same heading structure');
  return {html:html.join('\n'),toc,headingIds};
}
function loadPost(file) {
  const raw=fs.readFileSync(file,'utf8'),parts=raw.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]+)$/);
  if(!parts)throw new Error(`Invalid front matter: ${file}`);
  const meta=JSON.parse(parts[1]),body=parts[2];
  for(const field of ['slug','title','date','topic','summary'])if(typeof meta[field]!=='string'||!meta[field])throw new Error(`Missing ${field}: ${file}`);
  if(meta.subtitle!==undefined&&(typeof meta.subtitle!=='string'||!meta.subtitle.trim()))throw new Error(`Invalid subtitle: ${file}`);
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug))throw new Error('Invalid slug');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)||Number.isNaN(Date.parse(meta.date)))throw new Error('Invalid date');
  if(meta.source&&(typeof meta.source!=='string'||!meta.source.startsWith('https://')||typeof meta.sourceLabel!=='string'||!meta.sourceLabel))throw new Error('Source needs an HTTPS URL and sourceLabel');
  if(meta.sourceLabel&&!meta.source)throw new Error('sourceLabel needs a source URL');
  if(meta.sources&&meta.source)throw new Error('Use sources or source, not both');
  const sources=meta.sources??(meta.source?[{url:meta.source,label:meta.sourceLabel}]:[]);
  if(!Array.isArray(sources)||sources.some(s=>!s||typeof s.url!=='string'||!s.url.startsWith('https://')||typeof s.label!=='string'||!s.label))throw new Error('Invalid implementation references');
  return {...meta,body,sources};
}
const sourceDir=path.join(root,'content/posts');
const pairs=fs.readdirSync(sourceDir).filter(f=>f.endsWith('.md')).sort().map(file=>{
  const en=loadPost(path.join(sourceDir,file)),zh=loadPost(path.join(sourceDir,'zh',file));
  for(const field of ['slug','date','source'])if(en[field]!==zh[field])throw new Error(`Translation mismatch (${field}): ${file}`);
  if(JSON.stringify(en.sources.map(s=>s.url))!==JSON.stringify(zh.sources.map(s=>s.url)))throw new Error(`Translation mismatch (sources): ${file}`);
  const enRender=markdown(en.body,messages.en),zhRender=markdown(zh.body,messages.zh,enRender.headingIds);
  const search=[en.title,en.subtitle||'',en.summary,en.topic,en.body,zh.title,zh.subtitle||'',zh.summary,zh.topic,zh.body].join(' ').toLowerCase();
  const zhCharacters=(zh.body.match(/\p{Script=Han}/gu)||[]).length;
  return {en:{...en,...enRender,topicId:en.topic,search,minutes:Math.max(1,Math.ceil(en.body.split(/\s+/).length/220))},zh:{...zh,...zhRender,topicId:en.topic,search,minutes:Math.max(1,Math.ceil(zhCharacters/380))}};
}).sort((a,b)=>b.en.date.localeCompare(a.en.date)||a.en.slug.localeCompare(b.en.slug));
if(!pairs.length||new Set(pairs.map(p=>p.en.slug)).size!==pairs.length)throw new Error('Empty or duplicate posts');
const sitemapUrls=[];

for(const locale of ['en','zh']) {
  const t=messages[locale],posts=pairs.map(p=>p[locale]),other=locale==='en'?'zh':'en';
  const link=name=>href(locale,name),postHref=post=>link(`posts/${post.slug}/`),feedUrl=origin+link('feed.xml');
  const dateLabel=date=>new Intl.DateTimeFormat(locale==='zh'?'zh-CN':'en-GB',{day:'2-digit',month:locale==='zh'?'long':'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${date}T12:00:00Z`));
  const topics=topicCatalog.filter(topic=>posts.some(post=>post.topicId===topic.id)).map(topic=>({id:topic.id,label:topic.labels[locale]}));
  for(const post of posts)if(!topics.some(topic=>topic.id===post.topicId&&topic.label===post.topic))throw new Error('Unknown topic or inconsistent translation');
  const metaLine=post=>`<span class="topic">${escape(post.topic)}</span><span class="meta-separator">/</span><time datetime="${post.date}">${dateLabel(post.date)}</time><span class="meta-separator">/</span><span>${t.minute(post.minutes)}</span>`;
  function header(current,pagePath) {
    return `<a class="skip-link" href="#main">${t.skip}</a><header class="header shell"><a class="brand" href="${link('')}"><span>~/jackie-cqz<span class="brand-subtitle">${escape(t.brand)}</span></span></a><nav aria-label="${t.navigation}">${[['',t.writing,'writing'],['archive.html',t.archive,'archive'],['about.html',t.about,'about']].map(([url,label,id])=>`<a href="${link(url)}"${current===id?' aria-current="page"':''}>${label}</a>`).join('')}</nav><div class="header-actions"><a id="language-switch" class="language-switch" href="${href(other,pagePath)}" hreflang="${messages[other].htmlLang}" lang="${messages[other].htmlLang}" data-language="${other}" aria-label="${t.switchAria}">${t.switchLabel}</a><a class="rss-link" href="${link('subscribe.html')}">RSS <span aria-hidden="true">↗</span></a><button id="theme" type="button" aria-label="${locale==='zh'?'切换深色模式':'Switch to dark mode'}" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span class="theme-label">${locale==='zh'?'深色':'Dark'}</span></button></div></header>`;
  }
  function page({title,description,body,current='writing',pagePath='',article}) {
    const url=origin+link(pagePath);
    const assetSuffix=`?v=${articleAssetVersion}`;
    const ld=article?`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'BlogPosting',headline:article.title,...(article.subtitle?{alternativeHeadline:article.subtitle}:{}),datePublished:article.date,inLanguage:t.htmlLang,author:{'@type':'Person',name:'jackie-cqz'},url,description:article.summary}).replaceAll('<','\\u003c')}</script>`:'';
    return `<!doctype html>\n<html lang="${t.htmlLang}" data-locale="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#ffffff"><title>${escape(title)} · jackie-cqz</title><meta name="description" content="${escape(description)}"><meta property="og:title" content="${escape(title)} · jackie-cqz"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="${article?'article':'website'}"><meta property="og:url" content="${url}"><link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${origin+href('en',pagePath)}"><link rel="alternate" hreflang="zh-CN" href="${origin+href('zh',pagePath)}"><link rel="alternate" hreflang="x-default" href="${origin+href('en',pagePath)}"><link rel="alternate" type="application/rss+xml" title="${escape(t.feedTitle)}" href="${link('feed.xml')}"><link rel="icon" href="/favicon.svg"><script>try{const t=localStorage.getItem('portfolio-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;if(document.documentElement.dataset.locale==='en'&&localStorage.getItem('blog-language')==='zh'&&(location.pathname==='/'||location.pathname==='/index.html'))location.replace('/zh/'+location.search+location.hash);}catch{}</script><link rel="stylesheet" href="/styles.css${assetSuffix}"><script src="/script.js${assetSuffix}" defer></script>${ld}</head><body${article?' class="article-page"':''}>${article?'<div class="reading-progress" hidden aria-hidden="true"><span></span></div>':''}${header(current,pagePath)}<main id="main" class="shell">${body}</main><footer class="footer shell"><span class="footer-signature">~/jackie-cqz <span class="footer-caption">${t.footer}</span></span><div><a href="mailto:jackie.clqn@gmail.com">Email</a><a href="${link('subscribe.html')}">${t.rssFeed}</a><a href="https://github.com/jackie-cqz" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="#main">${t.backTop}</a></div></footer></body></html>\n`;
  }
  const output=(name,html)=>write(`${locale==='zh'?'zh/':''}${name}`,html);
  function filterBar() {
    return `<div class="filter-bar js-controls" hidden><div class="topic-filters" role="group" aria-label="${t.filterLabel}"><button type="button" data-topic="all" aria-pressed="true">${t.allNotes}</button>${topics.map(topic=>`<button type="button" data-topic="${escape(topic.id)}" aria-pressed="false">${escape(topic.label)}</button>`).join('')}</div><label class="search-box"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><span class="sr-only">${t.search}</span><input id="search" type="search" placeholder="${t.searchPlaceholder}" autocomplete="off"></label></div>`;
  }
  const itemAttrs=post=>`class="note-item" data-topic-name="${escape(post.topicId)}" data-search="${escape(post.search)}"`;
  const noteSubtitle=post=>post.subtitle?`<p class="note-subtitle">${escape(post.subtitle)}</p>`:'';
  function noteRow(post,index) {
    return `<article ${itemAttrs(post)}><div class="note-row"><span class="note-number mono">${String(index+1).padStart(2,'0')}</span><div><div class="note-meta">${metaLine(post)}</div><h3><a href="${postHref(post)}">${escape(post.title)}</a></h3>${noteSubtitle(post)}<p>${escape(post.summary)}</p><a class="read-link" href="${postHref(post)}">${t.read} <span aria-hidden="true">↗</span><span class="sr-only">: ${escape(post.title)}</span></a></div></div></article>`;
  }
  function sidebar() {
    return `<aside class="notebook-sidebar" aria-label="${t.sidebarAria}"><section class="sidebar-intro"><p class="eyebrow">${t.sidebarLabel}</p><h2>${t.sidebarHeading1}<br>${t.sidebarHeading2}</h2><p>${t.sidebarIntro}</p><a class="read-link" href="${link('about.html')}">${t.moreAbout}</a></section><section class="sidebar-section"><h2 class="eyebrow">${t.topics}</h2>${topics.map(topic=>`<a class="topic-row" href="${link('')}?topic=${encodeURIComponent(topic.id)}#notes"><span>${escape(topic.label)}</span><span class="mono">${String(posts.filter(p=>p.topicId===topic.id).length).padStart(2,'0')}</span></a>`).join('')}</section><section class="sidebar-section"><h2 class="eyebrow">${t.workshop}</h2><a class="workshop-link" href="https://github.com/jackie-cqz/HarnessMesh" target="_blank" rel="noopener noreferrer"><span>HarnessMesh <span aria-hidden="true">↗</span></span><small>${t.harnessMesh}</small></a><a class="workshop-link" href="https://github.com/jackie-cqz/AgentMeld" target="_blank" rel="noopener noreferrer"><span>AgentMeld <span aria-hidden="true">↗</span></span><small>${t.agentMeld}</small></a><a class="workshop-link" href="https://github.com/jackie-cqz/dsh-jev-plugin" target="_blank" rel="noopener noreferrer"><span>DSH × TypeSafe Jev <span aria-hidden="true">↗</span></span><small>${t.jev}</small></a></section><section class="sidebar-section rss-note"><span class="rss-glyph" aria-hidden="true">RSS</span><h2>${t.quietly}</h2><p>${t.noInbox}</p><a class="read-link" href="${link('subscribe.html')}">${t.subscribeLink}</a></section></aside>`;
  }
  function contributionSections() {
    return `<h2 id="contributions">${t.contributions}</h2>${contributions.projects.map(project=>{
      return `<section class="about-contribution" id="${project.id}" aria-labelledby="${project.id}-title" data-repository="${project.repository}"><p class="contribution-repository mono">${escape(project.repository)}</p><h3 id="${project.id}-title">${external(project.url,escape(project.name))}</h3><p class="contribution-overview">${escape(project.overview[locale])}</p><p>${escape(project.summary[locale])}</p><ul class="contribution-highlights">${project.highlights[locale].map(item=>`<li>${escape(item)}</li>`).join('')}</ul><ul class="contribution-pr-list" aria-label="${escape(project.name)} PRs">${project.prs.map(pr=>`<li><a href="${escape(pr.url)}" target="_blank" rel="noopener noreferrer">PR #${pr.number}</a></li>`).join('')}</ul></section>`;
    }).join('')}`;
  }
  function experienceSection() {
    const noetixUrl=locale==='zh'?'https://www.noetixrobotics.com/':'https://www.noetixrobotics.com/en/';
    return `<section class="about-experience" aria-labelledby="experience"><h2 id="experience">${t.experience}</h2><div class="experience-stack"><article class="experience-card" aria-labelledby="zai-title"><div class="experience-meta"><span class="eyebrow">${t.experienceFocus}</span><span class="experience-meta-right"><span class="experience-period mono">${t.zaiPeriod}</span><span class="experience-kind mono">${t.internship}</span></span></div><h3 id="zai-title">${external('https://open.bigmodel.cn/',`<img class="experience-logo" src="/assets/zai-icon.png" alt="" width="245" height="205"><span>${t.zhipu}</span>`)}</h3><p class="experience-work">${t.autoclawWork}</p><div class="experience-product"><div class="experience-product-heading"><h4>${external('https://autoclaw.zhipuai.cn/','AutoClaw')}</h4><span class="experience-tag mono">Agent Harness</span></div><p>${t.autoclawIntro}</p></div><div class="experience-links">${external('https://open.bigmodel.cn/',t.bigModel)}${external('https://chat.z.ai/',t.zaiChat)}</div></article><article class="experience-card" aria-labelledby="noetix-title"><div class="experience-meta"><span class="eyebrow">${t.noetixFocus}</span><span class="experience-meta-right"><span class="experience-period mono">${t.noetixPeriod}</span><span class="experience-kind mono">${t.noetixKind}</span></span></div><h3 id="noetix-title">${external(noetixUrl,`<img class="experience-logo" src="/assets/noetix-icon.svg" alt="" width="36" height="36"><span>${t.noetix}</span>`)}</h3><p class="experience-work">${t.noetixWork}</p></article></div></section>`;
  }
  const diagram=`<div class="memory-illustration" aria-hidden="true"><span class="diagram-label mono">${locale==='en'?'P2P / ACROSS COMPUTERS':'点对点 / 跨机协作'}</span><div class="session-box"><span class="mono">${locale==='en'?'NODE A · MAC':'节点 A · MAC'}</span><span class="session-lines"><i></i><i></i><i></i></span></div><div class="diagram-flow"><span>↓</span><div class="memory-box"><span class="memory-glyph">⇄</span><span>HarnessMesh</span><small class="mono">mTLS · MCP / ACP</small></div><span>↓</span></div><div class="session-box second"><span class="mono">${locale==='en'?'NODE B · WIN':'节点 B · WIN'}</span><span class="session-lines"><i></i><i></i><i></i></span></div><span class="diagram-bottom mono">${locale==='en'?'TWO COMPUTERS.<br>ONE DELEGATED TASK.':'两台电脑。<br>一次跨机委派。'}</span></div>`;
  const featured=posts.find(p=>p.featured)||posts[0];
  const restPosts=posts.filter(p=>p!==featured);
  const home=`<section class="blog-intro"><p class="eyebrow">${t.notebook}</p><h1>${t.thinking}</h1><div class="intro-bottom"><p>${t.heroLine1}<br>${t.heroLine2}</p><span class="edition mono">${String(posts.length).padStart(2,'0')} ${t.counting}<br>${t.established}</span></div></section><div class="index-layout"><section id="notes" class="notes-column" aria-labelledby="notes-title"><div class="section-title"><h2 id="notes-title">${t.latest}</h2><span id="result-count" class="mono" role="status" aria-live="polite">${t.result(posts.length)}</span></div>${filterBar()}<div class="note-list"><article ${itemAttrs(featured)}><div class="featured-note"><div class="featured-copy"><p class="eyebrow">${t.featured} <span aria-hidden="true">↗</span></p><div class="note-meta"><span class="topic">${escape(featured.topic)}</span><span class="meta-separator">/</span><span>${t.minute(featured.minutes)}</span></div><h3><a href="${postHref(featured)}">${escape(featured.title)}</a></h3>${noteSubtitle(featured)}<p>${escape(featured.summary)}</p><a class="read-link" href="${postHref(featured)}">${t.readFeatured} <span aria-hidden="true">↗</span></a><time class="featured-date mono" datetime="${featured.date}">${dateLabel(featured.date)}</time></div>${diagram}</div></article>${restPosts.map((p,i)=>noteRow(p,i+1)).join('')}</div><p id="empty-state" class="empty-state" hidden>${t.empty}</p><div class="archive-cta"><span class="mono">${t.allPlace}</span><a class="read-link" href="${link('archive.html')}">${t.browse}</a></div></section>${sidebar()}</div>`;
  output('index.html',page({title:t.homeTitle,description:t.homeDescription,body:home}));
  const archive=`<section class="page-intro"><p class="eyebrow">${t.archiveLabel}</p><h1>${t.archiveTitle}</h1><p>${t.archiveIntro}</p></section><div class="index-layout"><section id="notes" class="notes-column" aria-labelledby="notes-title"><div class="section-title"><h2 id="notes-title">${t.allNotes}</h2><span id="result-count" class="mono" role="status" aria-live="polite">${t.result(posts.length)}</span></div>${filterBar()}<div class="note-list">${posts.map((p,i)=>noteRow(p,i)).join('')}</div><p id="empty-state" class="empty-state" hidden>${t.empty}</p></section>${sidebar()}</div>`;
  output('archive.html',page({title:t.archive,description:t.archiveDescription,body:archive,current:'archive',pagePath:'archive.html'}));
  const about=`<section class="page-intro"><p class="eyebrow">${t.aboutLabel}</p><h1>${t.aboutTitle}</h1><p>${t.aboutIntro}</p></section><div class="about-layout"><div class="prose"><p>${t.aboutLead}</p><h2>${t.aboutPurpose}</h2><p>${t.aboutPurposeBody}</p>${experienceSection()}${contributionSections()}<h2 id="projects">${t.projects}</h2><div class="about-project-grid"><article><h3>${external('https://github.com/jackie-cqz/HarnessMesh','HarnessMesh')}</h3><p>${t.harnessMeshLong}</p></article><article><h3>${external('https://github.com/jackie-cqz/AgentMeld','AgentMeld')}</h3><p>${t.agentMeldLong}</p></article><article><h3>${external('https://github.com/jackie-cqz/dsh-jev-plugin','DSH × TypeSafe Jev')}</h3><p>${t.jevLong}</p></article></div><h2>${t.elsewhere}</h2><p>${t.coffeeChat} <a href="mailto:jackie.clqn@gmail.com">jackie.clqn@gmail.com</a>${locale==='en'?' ':''}${t.coffeeTopics}</p><p>${t.elsewhereBefore} ${external('https://github.com/jackie-cqz','GitHub')}${t.elsewhereAfter} <a href="${link('subscribe.html')}">${t.rssFeed}</a>${locale==='en'?'.':'关注新笔记。'}</p></div><aside class="about-margin"><nav class="about-section-nav" aria-label="${t.aboutNavigationAria}"><p class="eyebrow">${t.aboutNavigation}</p><a href="#experience">${t.experience}<span aria-hidden="true">↗</span></a><a href="#contributions">${t.contributions}<span aria-hidden="true">↗</span></a><a href="#projects">${t.projects}<span aria-hidden="true">↗</span></a></nav><p class="eyebrow">${t.threads}</p><ul>${t.interests.map(interest=>`<li>${interest}</li>`).join('')}</ul></aside></div>`;
  output('about.html',page({title:t.about,description:t.aboutDescription,body:about,current:'about',pagePath:'about.html'}));
  for(const post of posts) {
    const candidates=posts.filter(p=>p.slug!==post.slug);
    const related=[...candidates.filter(p=>p.topicId===post.topicId),...candidates.filter(p=>p.topicId!==post.topicId)].slice(0,2);
    const titleMarkup=locale==='zh'?post.title.split('，').map((part,index,parts)=>`<span class="title-phrase">${escape(part)}${index<parts.length-1?'，':''}</span>`).join(''):escape(post.title);
    const sourceBadge=post.sources.length?`<span class="source-label">${t.sourceNote}</span>`:'';
    const sourceEnd=post.sources.length?`<div class="implementation-references"><p>${t.implementation}</p><ul class="implementation-links">${post.sources.map(source=>`<li>${external(source.url,escape(source.label))}</li>`).join('')}</ul></div>`:'';
    const tocGroups=[];
    for(const heading of post.toc) {
      if(heading.level===2)tocGroups.push({...heading,children:[]});
      else tocGroups.at(-1)?.children.push(heading);
    }
    const tocLinks=tocGroups.map((group,index)=>`<li class="toc-section"><a class="toc-section-link" href="#${group.id}"><span class="toc-number" aria-hidden="true">${String(index+1).padStart(2,'0')}</span><span>${escape(group.title)}</span></a>${group.children.length?`<ul class="toc-subsections">${group.children.map(heading=>`<li><a href="#${heading.id}">${escape(heading.title)}</a></li>`).join('')}</ul>`:''}</li>`).join('');
    const sourceAside=post.sources.length?`<div class="toc-sources"><p class="eyebrow">${t.followCode}</p><div>${post.sources.map(source=>external(source.url,escape(source.label))).join('')}</div></div>`:'';
    const tocAside=(tocGroups.length||sourceAside)?`<aside class="toc">${tocGroups.length?`<details class="toc-contents" open><summary><span>${t.toc}</span><span class="toc-count">${t.sectionCount(tocGroups.length)}</span><svg class="toc-chevron" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></summary><nav aria-label="${t.tocAria}"><ol class="toc-list">${tocLinks}</ol></nav></details>`:''}${sourceAside}</aside>`:'';
    const article=`<div class="article-top"><a class="back-link" href="${link('')}#notes">← ${t.allNotes}</a><span class="mono">${t.engineeringNote}</span></div><header class="article-header"><div class="note-meta">${metaLine(post)}</div><h1>${titleMarkup}</h1>${post.subtitle?`<p class="article-subtitle">${escape(post.subtitle)}</p>`:''}<p class="article-deck">${escape(post.summary)}</p><div class="article-byline"><span class="author-mark" aria-hidden="true">jc</span><span>${t.written} <a href="${link('about.html')}">jackie-cqz</a></span>${sourceBadge}</div></header><div class="reading-layout"><article class="prose article-body">${post.html}<div class="article-end">${sourceEnd}</div></article>${tocAside}</div><section class="related-notes" aria-labelledby="related-title"><div class="section-title"><h2 id="related-title">${t.related}</h2><a class="read-link" href="${link('archive.html')}">${t.allNotes} ↗</a></div><div class="related-grid">${related.map(p=>`<article><span class="topic">${escape(p.topic)}</span><h3><a href="${postHref(p)}">${escape(p.title)}</a></h3><span class="mono">${t.minute(p.minutes)} ↗</span></article>`).join('')}</div></section>`;
    output(`posts/${post.slug}/index.html`,page({title:post.subtitle?`${post.title} — ${post.subtitle}`:post.title,description:post.summary,body:article,pagePath:`posts/${post.slug}/`,article:post}));
  }
  const subscribe=`<section class="page-intro"><p class="eyebrow">${t.subscribeLabel}</p><h1>${t.quietly}</h1><p>${t.subscribeIntro}</p></section><div class="subscription-layout"><section class="subscription-guide" aria-labelledby="subscribe-title"><h2 id="subscribe-title">${t.oneAddress}</h2><p>${t.rssIntro}</p><div class="feed-address-panel"><label class="eyebrow" for="feed-url">${t.rssUrl}</label><div class="feed-address-controls"><input id="feed-url" type="url" value="${feedUrl}" readonly spellcheck="false"><button id="copy-feed" type="button" hidden>${t.copyFeed} <span aria-hidden="true">↗</span></button></div><p id="feed-copy-status" role="status" aria-live="polite">${t.pasteFeed}</p></div><ol class="subscription-steps">${t.steps.map(([title,body])=>`<li><strong>${title}</strong><span>${body}</span></li>`).join('')}</ol><details class="rss-explanation"><summary>${t.whyXml}</summary><p>${t.xmlExplanation}</p><a class="read-link" href="${feedUrl}">${t.rawXml}</a></details></section><aside class="feed-preview" aria-labelledby="feed-preview-title"><p class="eyebrow">${t.insideFeed}</p><h2 id="feed-preview-title">${t.latest}</h2><ul>${posts.map(post=>`<li><time class="mono" datetime="${post.date}">${dateLabel(post.date)}</time><a href="${postHref(post)}">${escape(post.title)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul><a class="read-link" href="${link('archive.html')}">${t.browse}</a></aside></div>`;
  output('subscribe.html',page({title:t.subscribeTitle,description:t.subscribeDescription,body:subscribe,current:'feed',pagePath:'subscribe.html'}));
  output('404.html',page({title:t.missingTitle,description:t.missingBody,current:'',pagePath:'404.html',body:`<section class="page-intro not-found"><p class="eyebrow">${t.missingLabel}</p><h1>${t.missingHeading}</h1><p>${t.missingBody}</p><a class="read-link" href="${link('')}">${t.backNotebook}</a></section>`}));
  const xmlEscape=value=>escape(value).replaceAll('&#39;','&apos;');
  output('feed.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xmlEscape(t.feedTitle)}</title><link>${origin+link('')}</link><description>${xmlEscape(t.feedDescription)}</description><language>${t.htmlLang}</language><lastBuildDate>${new Date(posts[0].date+'T12:00:00Z').toUTCString()}</lastBuildDate><atom:link href="${feedUrl}" rel="self" type="application/rss+xml"/>${posts.map(p=>`<item><title>${xmlEscape(p.title)}</title><link>${origin+postHref(p)}</link><guid isPermaLink="true">${origin+postHref(p)}</guid><pubDate>${new Date(p.date+'T12:00:00Z').toUTCString()}</pubDate><category>${xmlEscape(p.topic)}</category><description>${xmlEscape(p.summary)}</description></item>`).join('')}</channel></rss>\n`);
  sitemapUrls.push(...['','archive.html','about.html','subscribe.html',...posts.map(p=>`posts/${p.slug}/`)].map(url=>origin+link(url)));
}
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapUrls.map(url=>`<url><loc>${url}</loc></url>`).join('')}</urlset>\n`);
write('robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
write('.nojekyll','');
console.log(`Built ${pairs.length} bilingual notes, ${2*(5+pairs.length)} HTML pages, two RSS feeds, and sitemap.`);
