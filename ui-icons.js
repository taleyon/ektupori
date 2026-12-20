(() => {
  'use strict';

  const iconMap = {
    '📚':'filePlus', '📖':'bookOpen', '☑':'listChecks', '✍':'clipboardCheck',
    '💼':'briefcase', '🎯':'target', '🔁':'repeat', '🧩':'puzzle',
    '🗓':'calendar', '⏱':'clock', '▤':'book', '✎':'notebook',
    '◷':'clock', '📕':'bookOpen', '📘':'bookOpen', '📝':'notebook',
    '📒':'notebook', '📅':'calendar', '▶':'playSquare', '📄':'filePlus'
  };

  const actionMap = {
    'add-pdf':'filePlus',
    'open-latest':'bookOpen',
    'new-task':'listChecks',
    'go-exam':'clipboardCheck',
    'open-calculator':'calculator'
  };

  const pageMap = {
    'youtube':'playSquare',
    'jobs':'briefcase',
    'goals':'target',
    'syllabus':'checkCircle',
    'revisions':'repeat',
    'mistakes':'puzzle',
    'calendar':'calendar',
    'library':'bookOpen',
    'notes':'notebook',
    'questionbank':'library',
    'analysis':'chart'
  };

  const toneMap = {
    filePlus:'green',
    bookOpen:'blue',
    listChecks:'teal',
    clipboardCheck:'amber',
    playSquare:'rose',
    briefcase:'violet',
    target:'amber',
    checkCircle:'green',
    repeat:'blue',
    puzzle:'rose',
    calendar:'indigo',
    notebook:'violet',
    clock:'amber',
    book:'blue',
    calculator:'teal',
    library:'blue',
    chart:'indigo'
  };

  const normalize = value => String(value || '')
    .replace(/\uFE0F/g, '')
    .replace(/\s+/g, '')
    .trim();

  function svg(name, extraClass) {
    return '<svg class="app-ui-icon ' + (extraClass || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ep-icon-' + name + '"></use></svg>';
  }

  function getName(el, kind) {
    if (kind === 'stat-icon') {
      const key = normalize(el.textContent);
      return ({'▤':'book','✎':'notebook','☑':'checkCircle','◷':'clock','💼':'briefcase','📝':'notebook','📅':'calendar','✉':'mail'})[key] || null;
    }

    if (kind === 'book-cover') return 'bookOpen';

    const host = el.closest('[data-action],[data-page]');
    if (host) {
      const action = host.getAttribute('data-action');
      const page = host.getAttribute('data-page');
      if (action && actionMap[action]) return actionMap[action];
      if (page && pageMap[page]) return pageMap[page];
    }

    if (el.querySelector('img') || el.classList.contains('quick-icon-image')) {
      return 'playSquare';
    }

    const key = normalize(el.textContent);
    return iconMap[key] || null;
  }

  function standardize(el, kind) {
    if (!el || el.querySelector('.app-ui-icon')) return;
    const name = getName(el, kind);
    if (!name) return;

    el.dataset.icon = name;
    el.dataset.tone = toneMap[name] || 'green';
    if (kind === 'quick-icon') {
      el.classList.remove('quick-icon-image');
      el.setAttribute('aria-hidden', 'true');
    } else if (kind === 'stat-icon' || kind === 'empty-ico') {
      el.setAttribute('aria-hidden', 'true');
    } else if (kind === 'book-cover') {
      el.setAttribute('aria-hidden', 'true');
    }

    el.innerHTML = svg(name);
  }

  function standardizeHeroActions(root) {
    (root.matches && root.matches('.brand-hero-actions') ? [root] : [])
      .concat(root.querySelectorAll ? Array.from(root.querySelectorAll('.brand-hero-actions')) : [])
      .forEach(actions => {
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
      ['.book-cover span','book-cover']
    ];

    selectors.forEach(([selector,kind]) => {
      if (root.matches && root.matches(selector)) standardize(root, kind);
      if (root.querySelectorAll) root.querySelectorAll(selector).forEach(el => standardize(el, kind));
    });
    standardizeHeroActions(root);
  }

  function standardizeSidebarCarets() {
    document.querySelectorAll('.nav-caret').forEach(el => {
      if (el.querySelector('svg')) return;
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"></path></svg>';
    });
  }

  function init() {
    const content = document.getElementById('content');
    scan(document);
    standardizeSidebarCarets();
    if (content) {
      const observer = new MutationObserver(records => {
        records.forEach(record => {
          record.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) scan(node);
          });
        });
      });
      observer.observe(content, { childList:true, subtree:true });
    }
    window.addEventListener('ektupori:icons-refresh', () => scan(document.getElementById('content')));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else {
    init();
  }
})();