// The list of open records belongs to this tab, independently of navigation.
(() => {
  const panel = document.querySelector('.docs-product-open');
  if (!panel) return;
  const list = panel.querySelector('ul');
  const storageKey = 'sekura.open-projects';
  const current = document.querySelector('#main').dataset.projectId;
  let records = [];
  function reconcile(projects) {
    const titles = new Map(projects.map(({ id, name }) => [id, name]));
    records = records.filter(record => titles.has(record.id)).map(({ id }) => ({ id, name: titles.get(id) }));
  }
  function load() {
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
      if (Array.isArray(stored)) records = stored.filter(record => typeof record?.id === 'string' && typeof record.name === 'string');
      const data = JSON.parse(sessionStorage.getItem('sk-demo-projects'));
      if (Array.isArray(data?.projects)) reconcile(data.projects);
    } catch { /* Private browsing can block storage. */ }
    if (current) {
      const name = document.querySelector('main .sk-page-header__title').textContent.trim();
      records = [{ id: current, name }, ...records.filter(record => record.id !== current)];
    }
    render();
  }
  function render() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(records)); } catch { /* In-memory only. */ }
    panel.hidden = !records.length;
    list.replaceChildren();
    records.forEach(({ id, name }, index) => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'sk-side-nav__item';
      link.href = 'example-detail.html?project=' + encodeURIComponent(id);
      const label = document.createElement('span');
      label.className = 'sk-side-nav__label';
      label.textContent = name;
      link.append(label);
      if (current === id) link.setAttribute('aria-current', 'page');
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'sk-icon-button';
      close.setAttribute('aria-label', 'Close ' + name);
      close.textContent = '×';
      close.addEventListener('click', () => {
        records.splice(index, 1);
        render();
        const next = list.children[Math.min(index, records.length - 1)];
        if (id === current) location.href = next?.querySelector('a').href || 'example-list.html';
        else (next?.querySelector('button') || document.querySelector('#primary-nav a[href="example-list.html"]')).focus();
      });
      row.append(link, close);
      list.append(row);
    });
  }
  document.addEventListener('sk:projects:change', event => { reconcile(event.detail.projects); render(); });
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  load();
})();
