'use strict';
(() => {
  const translations = {
    skip: ['跳至正文', 'Skip to content'], navigation: ['主导航', 'Main navigation'],
    navWork: ['作品', 'Work'], navResearch: ['研究兴趣', 'Research'], navAbout: ['关于', 'About'],
    heroDescription: ['让模型走进系统，让智能体持续学习。<br>探索 AI 系统、自主 Agent、机器人与隐私计算的交汇处。', 'Building AI systems that connect reasoning to action.<br>Exploring autonomous agents, robotics, and privacy-preserving computing.'],
    explore: ['探索我的作品', 'Explore my work'], viewGithub: ['在 GitHub 上认识我', 'Find me on GitHub'],
    student: ['北航在读', 'Student at Beihang University'], intern: ['Z.ai 实习中', 'Interning at Z.ai'],
    mapCaption: ['智能，来自连接。', 'Intelligence is connected.'],
    workTitle: ['把想法，做成系统。', 'Ideas, made into systems.'], allRepos: ['全部仓库', 'All repositories'],
    openSource: ['开源项目', 'Open source'], agentSubtitle: ['让多 Agent 协作，看得见、查得清。', 'Multi-agent work, made inspectable.'],
    agentDescription: ['本地优先的多智能体协作工作空间。以 Conductor 编排任务，将上下文、工具证据与产出连接起来，让每次执行都可以被追踪和检查。', 'A local-first multi-agent workspace. A Conductor orchestrates tasks, connecting context, tool evidence, and artifacts so execution can be traced and inspected.'],
    exploreProject: ['查看项目', 'Explore project'], sourceCode: ['源代码', 'Source code'], inDevelopment: ['开发中', 'In development'],
    h3Description: ['面向私有网络的视频生成基础设施：多 GPU 调度、内存媒体管线，以及可控的结果生命周期。把隐私边界写进系统设计。', 'Video generation infrastructure for private networks, with multi-GPU scheduling, in-memory media pipelines, and a controlled result lifecycle. Privacy boundaries built into the system.'],
    jevDescription: ['为 DeepSeek Harness 接入结构化决策工具。将判断变成有类型的结果，结合可配置的执行护栏与 Web UI 结果卡片。', 'Structured decision tools for DeepSeek Harness. Typed judgments meet configurable execution guardrails and Web UI result cards.'],
    researchTitle: ['下一步，想探索什么？', 'Questions I keep coming back to.'], researchAside: ['从一次回答，走向持续的智能。', 'Beyond a single response.'],
    memoryTitle: ['记忆与上下文', 'Memory & context'],
    memoryDescription: ['Agent 如何记住经验，而不只是保留对话？探索支持持续学习与上下文推理的记忆架构。', 'How can agents retain experience? Exploring memory architectures for persistent learning and contextual reasoning.'],
    multiTitle: ['多智能体协作', 'Agent collaboration'],
    multiDescription: ['多个 Agent 如何共同完成复杂工作？关注协作、任务编排，以及可扩展的智能体网络。', 'How can agents work together on complex tasks? Exploring collaboration, orchestration, and scalable agent networks.'],
    evolutionTitle: ['演化与自我改进', 'Evolution & adaptation'],
    evolutionDescription: ['Agent 能否在反馈中改进自己的工作方式？探索自我改进与自主适应的框架。', 'Can agents improve how they work through feedback? Exploring frameworks for self-improvement and autonomous adaptation.'],
    aboutTitle: ['从模型，<br>到真实世界。', 'From models.<br>To the real world.'],
    aboutLead: ['我是 jackie-cqz，北航在读，正在 Z.ai 实习。关注 AI 系统、自主智能体与隐私保护机器学习。', "I'm jackie-cqz, a student at Beihang University, currently interning at Z.ai. I work on AI systems, autonomous agents, and privacy-preserving machine learning."],
    aboutDescription: ['我的实践横跨 LLM Agent 的规划与工具调用、VLM 驱动的机器人操作、强化学习控制，以及面向私有 AI 推理的全同态加密。我关心模型如何成为可靠、可理解的系统。', "I've worked on planning and tool calling for LLM agents, VLM-powered robotic manipulation, reinforcement learning for robot control, and fully homomorphic encryption for private AI inference. I'm interested in making models part of reliable, understandable systems."],
    experienceAgents: ['规划 · 工具调用 · 多智能体协作', 'Planning · Tool calling · Collaboration'],
    experienceRobotics: ['视觉语言模型 · 强化学习控制', 'Vision-language models · RL control'],
    experiencePrivacy: ['全同态加密 · 私有推理', 'Homomorphic encryption · Private inference'],
    contactTitle: ['好的系统，从交流开始。', 'Good systems start with a conversation.'],
    contactDescription: ['更多代码、实验与开源探索，都在 GitHub。', 'More code, experiments, and open-source explorations on GitHub.'],
    backTop: ['回到顶部', 'Back to top']
  };
  const root = document.documentElement;
  const languageButton = document.querySelector('#language');
  const themeButton = document.querySelector('#theme');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let language = 'zh';
  try { if (localStorage.getItem('portfolio-language') === 'en') language = 'en'; } catch {}
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  function updateThemeButton() {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', language === 'zh' ? (dark ? '切换浅色模式' : '切换深色模式') : (dark ? 'Switch to light mode' : 'Switch to dark mode'));
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1c1e1b' : '#f6f5f0';
  }
  function updateLanguage() {
    const index = language === 'en' ? 1 : 0;
    root.lang = language === 'en' ? 'en' : 'zh-CN';
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.dataset.i18n;
      const value = translations[key][index];
      // Only these two authored translations contain a line break; no external HTML is inserted.
      if (key === 'heroDescription' || key === 'aboutTitle') {
        element.replaceChildren(...value.split('<br>').flatMap((line, i) => i ? [document.createElement('br'), document.createTextNode(line)] : [document.createTextNode(line)]));
      } else element.textContent = value;
    });
    document.querySelectorAll('[data-aria-i18n]').forEach(element => element.setAttribute('aria-label', translations[element.dataset.ariaI18n][index]));
    languageButton.textContent = language === 'zh' ? 'EN' : '中文';
    languageButton.setAttribute('aria-label', language === 'zh' ? 'Switch to English' : '切换中文');
    document.querySelector('meta[name="description"]').content = language === 'zh' ? 'jackie-cqz 的研究与工程作品集：AI 系统、自主 Agent、机器人与隐私计算。' : 'Research and engineering by jackie-cqz: AI systems, autonomous agents, robotics, and privacy-preserving computing.';
    updateThemeButton();
  }
  languageButton.addEventListener('click', () => {
    language = language === 'zh' ? 'en' : 'zh'; save('portfolio-language', language); updateLanguage();
  });
  themeButton.addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
    root.dataset.theme = dark ? 'light' : 'dark'; save('portfolio-theme', root.dataset.theme); updateThemeButton();
  });
  systemTheme.addEventListener('change', updateThemeButton);
  updateLanguage();
})();
