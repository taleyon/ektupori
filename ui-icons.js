(() => {
  'use strict';

  const iconMap = {
    '📚':'filePlus','📖':'bookOpen','☑':'listChecks','✍':'clipboardCheck',
    '💼':'briefcase','🎯':'target','🔁':'repeat','🧩':'puzzle','🗓':'calendar',
    '⏱':'clock','▤':'notebook','✎':'notebook','◷':'clock','📕':'bookOpen',
    '📘':'bookOpen','📝':'notebook','📒':'notebook','📅':'calendar','▶':'playSquare',
    '📄':'filePlus','✉':'mail','🌐':'languages','🧮':'calculator','🧠':'brain',
    '📁':'folder','📎':'paperclip','👥':'users','💬':'message','✦':'sparkles',
    '♧':'users','🎓':'graduation','▣':'clipboardCheck','⌁':'activity','▱':'briefcase',
    '৳':'wallet','⌕':'search','◎':'target','◫':'library','↗':'chart','＋':'plus',
    '−':'minus','≡':'listChecks','★':'star','☆':'star'
  };

  const actionMap = {
    'add-pdf':'filePlus',
    'open-latest':'bookOpen',
    'new-task':'listChecks',
    'go-exam':'clipboardCheck',
    'open-calculator':'calculator',
    'focus-translator':'languages',
    'save-highlight':'notebook'
  };

  const pageMap = {
    dashboard:'home',youtube:'playSquare',jobs:'briefcase',goals:'target',
    syllabus:'checkCircle',revisions:'repeat',mistakes:'puzzle',calendar:'calendar',world:'globe',history:'flag',bangladesh:'library',studyrooms:'users',exams:'folder',writers:'bookmark',math:'sigma',chapters:'target',tricks:'sparkles',written:'edit',reports:'flag',memory:'brain',translate:'languages',account:'cloud',affairs:'newspaper',science:'flask',nations:'globe',arts:'bookmark',
    library:'bookOpen',notes:'notebook',todos:'listChecks',exam:'clipboardCheck',
    vocabulary:'book',analysis:'chart',questionbank:'clipboardList',currentaffairs:'newspaper',
    newspapers:'newspaper',formulas:'sigma',aiassistant:'bot',settings:'wrench',
    bdjobs:'briefcase',activity:'clock',subjects:'library',studenthub:'sparkles',university:'graduation',
    labstudio:'flask',assignments:'clipboardList',routine:'calendarClock',
    habits:'sprout',career:'briefcase',finance:'wallet',vault:'folderLock',
    research:'search',studyrooms:'users',classroom:'clipboardList'
  };

  const specialMap = {
    'quick-icon':null,
    'stat-icon':{
      '▤':'book','✎':'notebook','☑':'checkCircle','◷':'clock',
      '💼':'briefcase','📝':'notebook','📅':'calendar','✉':'mail'
    },
    'empty-ico':null,
    'book-cover':'bookOpen',
    'folder-icon':'folder',
    'mcqe-icon':'clipboardList',
    'sr-hero-icon':'users',
    'sr-empty-icon':'message',
    'sr-file-icon':'paperclip'
  };

  const normalize = value => String(value || '')
    .replace(/\uFE0F/g, '')
    .replace(/\s+/g, '')
    .trim();

  function svg(name, extraClass) {
    return '<svg class="app-ui-icon ' + (extraClass || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ep-icon-' + name + '"></use></svg>';
  }

  function getName(el, kind) {
    if (specialMap[kind] && typeof specialMap[kind] === 'string') return specialMap[kind];

    const key = normalize(el.textContent);
    if (specialMap[kind] && typeof specialMap[kind] === 'object' && specialMap[kind][key]) {
      return specialMap[kind][key];
    }

    if (kind === 'book-cover') return 'bookOpen';
    if (kind === 'mcqe-icon') return 'clipboardList';
    if (kind === 'sr-hero-icon') return 'users';
    if (kind === 'sr-empty-icon') return 'message';
    if (kind === 'sr-file-icon') return 'paperclip';
    if (kind === 'folder-icon') return 'folder';

    const host = el.closest('[data-action],[data-page]');
    if (host) {
      const action = host.getAttribute('data-action');
      const page = host.getAttribute('data-page');
      if (action && actionMap[action]) return actionMap[action];
      if (page && pageMap[page]) return pageMap[page];
    }

    return iconMap[key] || null;
  }

  function standardize(el, kind) {
    if (!el || el.querySelector('.app-ui-icon')) return;
    const name = getName(el, kind);
    if (!name) return;

    el.dataset.icon = name;
    el.classList.add('icon-standardized');
    if (kind === 'quick-icon') {
      el.classList.remove('quick-icon-image');
      el.setAttribute('aria-hidden', 'true');
    } else if (kind === 'stat-icon' || kind === 'empty-ico' || kind === 'book-cover' ||
               kind === 'nav-icon' || kind === 'folder-icon' || kind === 'mcqe-icon') {
      el.setAttribute('aria-hidden', 'true');
    }
    el.innerHTML = svg(name);
  }

  function standardizeHeroActions(root) {
    const boxes = [];
    if (root.matches && root.matches('.brand-hero-actions')) boxes.push(root);
    if (root.querySelectorAll) boxes.push(...root.querySelectorAll('.brand-hero-actions'));
    boxes.forEach(actions => {
      actions.querySelectorAll('button img').forEach(img => {
        const button = img.closest('button');
        const name = button && button.dataset.page === 'youtube' ? 'playSquare' : 'bookOpen';
        img.replaceWith(document.createRange().createContextualFragment(svg(name, 'brand-action-icon')));
      });
    });
  }

  function scan(root) {
    if (!root) return;
    const selectors = [
      ['.quick-icon','quick-icon'],
      ['.stat-icon','stat-icon'],
      ['.empty-ico','empty-ico'],
      ['.book-cover span','book-cover'],
      ['.folder-icon','folder-icon'],
      ['.nav-icon:not(.icon-standardized)','nav-icon'],
      ['.mcqe-icon','mcqe-icon'],
      ['.sr-hero-icon','sr-hero-icon'],
      ['.sr-empty-icon','sr-empty-icon'],
      ['.sr-file-icon','sr-file-icon']
    ];

    selectors.forEach(([selector,kind]) => {
      if (root.matches && root.matches(selector)) standardize(root,kind);
      if (root.querySelectorAll) root.querySelectorAll(selector).forEach(el => standardize(el,kind));
    });
    standardizeHeroActions(root);
  }

  function standardizeSidebarCarets(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('.nav-caret').forEach(el => {
      if (el.querySelector('svg')) return;
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"></path></svg>';
    });
  }

  function init() {
    scan(document);
    standardizeSidebarCarets(document);

    // Observe the whole application, not only #content, so icons added by Student Life,
    // Study Rooms, MCQ Studio, readers and dynamically rendered pages share one system.
    const observer = new MutationObserver(records => {
      records.forEach(record => {
        record.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            scan(node);
            standardizeSidebarCarets(node);
          }
        });
      });
    });
    observer.observe(document.body, { childList:true, subtree:true });

    window.addEventListener('ektupori:icons-refresh', () => {
      scan(document);
      standardizeSidebarCarets(document);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else {
    init();
  }
})();