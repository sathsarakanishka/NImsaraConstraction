(() => {
  const api = window.nimsara;
  const state = { user: null, page: 'dashboard', settings: {}, search: '', cart: [], paymentTouched: false, modal: null, loadId: 0, report: null, reportStart: '', reportEnd: '' };
  const app = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  let toastTimer;

  const iconPaths = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="4" rx="1"/><rect x="14" y="10" width="7" height="11" rx="1"/><rect x="3" y="13" width="7" height="8" rx="1"/>',
    dispatch: '<path d="M3 5h11v12H3z"/><path d="M14 9h4l3 3v5h-7z"/><circle cx="7.5" cy="19" r="2"/><circle cx="17.5" cy="19" r="2"/>',
    sales: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/><path d="M8 4V2m8 2V2"/>',
    customers: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    stock: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    vehicle: '<path d="M3 6h12v12H3z"/><path d="M15 10h4l3 3v5h-7z"/><circle cx="7.5" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
    expense: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    report: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/><path d="M15 9h4v4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1A1.7 1.7 0 0 0 4.2 12h-.2a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2v-.2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    box: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/><path d="M18 12h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    fuel: '<path d="M3 22V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17M3 10h14M7 7h6"/><path d="M17 8h2l2 3v7a2 2 0 0 1-4 0v-4"/>',
    wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h.01"/><path d="M6 5V3h11"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    alert: '<path d="M10.3 3.7 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18m-2 0-.8 14H5.8L5 6m3 0V4h8v2m-7 4v6m4-6v6"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
    pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.8L7.2 10.3a16 16 0 0 0 6 6l1.8-1.8a2 2 0 0 1 1.8-.6l3 .5a2 2 0 0 1 2.2 2.5Z"/>',
    clipboard: '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2m-6 5h6m-6 4h6m-6 4h4"/>',
    badge: '<circle cx="12" cy="8" r="6"/><path d="m8.2 13-1.2 9 5-3 5 3-1.2-9"/>',
    dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    wallet2: '<path d="M20 8V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h16v10a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6"/><path d="M16 14h.01"/>'
  };

  function svg(name, cls = '') { return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.box}</svg>`; }
  function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function fmt(cents) { const value = Number(cents || 0) / 100; return `LKR ${new Intl.NumberFormat('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`; }
  function qty(value) { return new Intl.NumberFormat('en-LK', { maximumFractionDigits: 3 }).format(Number(value || 0)); }
  function dateText(value) { if (!value) return '—'; const d = new Date(`${String(value).slice(0, 10)}T00:00:00`); return Number.isNaN(d.getTime()) ? esc(value) : d.toLocaleDateString('en-LK', { day: '2-digit', month: 'short', year: 'numeric' }); }
  function dateTime(value) { if (!value) return '—'; const d = new Date(value); return Number.isNaN(d.getTime()) ? esc(value) : d.toLocaleString('en-LK', { timeZone: 'Asia/Colombo', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function businessToday() { const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()); const values = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value])); return `${values.year}-${values.month}-${values.day}`; }
  function monthStart() { return `${businessToday().slice(0, 7)}-01`; }
  function can(permission) { return Boolean(state.user?.permissions?.includes(permission)); }
  function titleFor(page) { return ({ dashboard: 'Dashboard', dispatch: 'New dispatch', sales: 'Dispatch history', customers: 'Customers', stock: 'Stock & production', vehicles: 'Fleet', expenses: 'Expenses', reports: 'Reports', settings: 'Settings', search: 'Search' })[page] || 'Dashboard'; }
  function toast(message, kind = 'success') {
    const host = document.getElementById('toasts'); host.innerHTML = `<div class="toast ${esc(kind)}">${kind === 'error' ? svg('alert') : svg('check')}<span>${esc(message)}</span></div>`;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { host.innerHTML = ''; }, 3700);
  }
  function failure(error) { toast(error?.message || 'Something went wrong. Please try again.', 'error'); }
  function pageHeading(title, subtitle, action = '') { return `<header class="page-head"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="head-actions">${action}</div></header>`; }
  function emptyState(title, copy, button = '') { return `<div class="empty-state"><div class="empty-icon">${svg('box')}</div><strong>${esc(title)}</strong><p>${esc(copy)}</p>${button}</div>`; }
  function statusPill(status) { const label = String(status || '').toLowerCase(); return `<span class="status status-${esc(label)}">${esc(String(status || '').replaceAll('_', ' '))}</span>`; }
  function topTitle() { return ({ dashboard: 'Good day', dispatch: 'Sales & dispatch', sales: 'Sales & dispatch', customers: 'Customer book', stock: 'Materials & inventory', vehicles: 'Fleet directory', expenses: 'Operating costs', reports: 'Business reports', settings: 'Business setup', search: 'Workspace search' })[state.page] || 'Workspace'; }

  async function start() {
    try {
      const status = await api.setupStatus();
      if (status.needed) { renderAuth(true); return; }
      const result = await api.session();
      if (result?.user) { state.user = result.user; state.settings = await api.settings(); renderShell(); }
      else renderAuth(false);
    } catch (error) { renderAuth(false, error.message); }
  }
  function renderAuth(setup, errorMessage = '') {
    state.user = null;
    app.innerHTML = `<main class="login-screen">
      <section class="login-art"><div class="login-brand"><div class="brand-mark">N</div><div><div class="brand-title">NIMSARA</div><div class="brand-subtitle">CONSTRUCTION</div></div></div>
        <div class="login-copy"><div class="login-eyebrow">Business management · Sri Lanka</div><h1>Built for the work that moves us forward.</h1><p>Keep dispatches, aggregate stock, customer balances and daily costs together in one clear workspace.</p></div>
        <div class="login-foot">Quality aggregates · Stronger buildings</div></section>
      <section class="login-panel"><form class="login-form" id="auth-form"><div class="eyebrow">Nimsara Construction Desk</div><h2>${setup ? 'Create your owner account' : 'Welcome back'}</h2>
        <p>${setup ? 'Start with a private owner sign-in. There is no default password.' : 'Sign in to continue to your local business workspace.'}</p>
        ${errorMessage ? `<div class="modal-alert">${esc(errorMessage)}</div>` : ''}
        ${setup ? `<div class="field"><label for="auth-name">Your name <span class="required">*</span></label><input id="auth-name" name="name" autocomplete="name" required maxlength="100" value="${esc(state.settings.ownerName || '')}" placeholder="Owner name" /></div>` : ''}
        <div class="field"><label for="auth-username">Username <span class="required">*</span></label><input id="auth-username" name="username" autocomplete="username" required maxlength="40" placeholder="Your username" /></div>
        <div class="field"><label for="auth-password">${setup ? 'Create password' : 'Password'} <span class="required">*</span></label><input id="auth-password" name="password" type="password" autocomplete="${setup ? 'new-password' : 'current-password'}" minlength="8" required maxlength="200" placeholder="${setup ? 'At least 8 characters' : 'Enter your password'}" /></div>
        ${setup ? `<div class="field"><label for="auth-confirm">Confirm password <span class="required">*</span></label><input id="auth-confirm" name="confirm" type="password" autocomplete="new-password" minlength="8" required maxlength="200" placeholder="Enter it once more" /></div>` : ''}
        <div class="form-actions"><button class="button button-primary" type="submit" style="width:100%;height:43px">${setup ? 'Create owner account' : 'Sign in'} ${svg('arrow')}</button></div>
        <div class="login-note">${setup ? 'Your password is securely hashed on this computer. Business records stay in your Windows user data folder.' : 'This workspace works offline. Your account and business data are stored on this computer.'}</div>
      </form></section></main>`;
    const form = document.getElementById('auth-form');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const button = form.querySelector('button[type=submit]'); button.disabled = true;
      try {
        let result;
        if (setup) {
          if (data.password !== data.confirm) throw new Error('The passwords do not match.');
          result = await api.createOwner(data);
        } else result = await api.login(data);
        state.user = result.user; state.settings = await api.settings(); state.page = 'dashboard'; renderShell();
      } catch (error) { failure(error); button.disabled = false; }
    });
  }

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: 'dashboard', access: 'dashboard.read' },
    { id: 'dispatch', label: 'New dispatch', icon: 'dispatch', access: 'sales.write' },
    { id: 'sales', label: 'Dispatch history', icon: 'sales', access: 'sales.read' },
    { id: 'customers', label: 'Customers', icon: 'customers', access: 'customers.read' },
    { id: 'stock', label: 'Stock & production', icon: 'stock', access: 'stock.read' },
    { id: 'vehicles', label: 'Fleet', icon: 'vehicle', access: 'vehicles.read' },
    { id: 'expenses', label: 'Expenses', icon: 'expense', access: 'expenses.read' },
    { id: 'reports', label: 'Reports', icon: 'report', access: 'reports.read' },
    { id: 'settings', label: 'Settings', icon: 'settings', access: 'settings.read' }
  ];
  function renderShell() {
    if (!state.user) return renderAuth(false);
    const initials = state.user.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
    const nav = navItems.filter(item => can(item.access)).map(item => `<button class="nav-button ${state.page === item.id ? 'active' : ''}" data-page="${item.id}" title="${esc(item.label)}">${svg(item.icon)}<span class="nav-label">${esc(item.label)}</span></button>`).join('');
    app.innerHTML = `<div class="app-shell"><aside class="sidebar"><div class="sidebar-brand"><div class="brand-mark">N</div><div class="brand-lockup"><div class="brand-title">NIMSARA</div><div class="brand-subtitle">CONSTRUCTION</div></div></div>
      <div class="plant-tag">Stone crusher desk</div><nav class="nav-list" aria-label="Main navigation">${nav}</nav><div class="sidebar-spacer"></div>
      <div class="sidebar-bottom"><div class="profile-chip"><div class="avatar">${esc(initials)}</div><div class="profile-copy"><div class="profile-name">${esc(state.user.name)}</div><div class="profile-role">${esc(state.user.roleName)}</div></div><button class="profile-menu" data-action="account-menu" aria-label="Account options">${svg('dots')}</button></div></div></aside>
      <main class="main-column"><header class="topbar"><div class="crumb"><span>${esc(state.settings.businessName || 'Nimsara Construction')}</span>${svg('chevron')}<strong>${esc(topTitle())}</strong></div><div class="topbar-right"><label class="search-wrap" aria-label="Search workspace">${svg('search')}<input class="search-input" id="global-search" placeholder="Search records" value="${esc(state.search)}" /></label><div class="date-badge">${svg('calendar')}<span>${new Date().toLocaleDateString('en-LK', { timeZone: 'Asia/Colombo', weekday: 'short', day: '2-digit', month: 'short' })}</span></div><span class="online-badge" title="Records are saved on this computer">Offline ready</span></div></header>
      <section class="page-scroll"><div class="page page-content"><div class="empty-state"><div class="skeleton" style="width:120px;height:14px"></div></div></div></section></main></div>`;
    renderPage();
  }
  function navigate(page) {
    const item = navItems.find(row => row.id === page);
    if (item && !can(item.access)) { failure(new Error('Your account does not have access to that section.')); return; }
    state.page = page; if (page !== 'search') state.search = ''; renderShell();
  }

  async function renderPage() {
    const currentLoad = ++state.loadId;
    const host = document.querySelector('.page-content'); if (!host) return;
    try {
      const html = await pageHtml(state.page);
      if (currentLoad !== state.loadId) return;
      host.innerHTML = html;
      if (state.page === 'dispatch') renderCart();
    } catch (error) { if (currentLoad === state.loadId) { host.innerHTML = `${pageHeading(titleFor(state.page), 'A problem occurred while loading this section.')}<div class="panel">${emptyState('Could not load this section', error.message)}</div>`; } }
  }
  async function pageHtml(page) {
    switch (page) {
      case 'dashboard': return dashboardHtml();
      case 'dispatch': return dispatchHtml();
      case 'sales': return salesHtml();
      case 'customers': return customersHtml();
      case 'stock': return stockHtml();
      case 'vehicles': return vehiclesHtml();
      case 'expenses': return expensesHtml();
      case 'reports': return reportsHtml();
      case 'settings': return settingsHtml();
      case 'search': return searchHtml();
      default: return dashboardHtml();
    }
  }

  async function dashboardHtml() {
    const d = await api.dashboard();
    const recentRows = d.recent.length ? d.recent.map(row => `<tr><td><div class="table-primary">${esc(row.invoice_no)}</div><div class="table-secondary">${dateTime(row.created_at)}</div></td><td><div class="table-primary">${esc(row.customer_display || row.customer_name)}</div><div class="table-secondary">${esc(row.vehicle_registration || 'No vehicle recorded')}</div></td><td class="num">${fmt(row.total_cents)}</td><td>${statusPill(row.status)}</td><td class="num"><button class="button button-icon" data-action="invoice-detail" data-id="${esc(row.id)}" aria-label="View dispatch">${svg('chevron')}</button></td></tr>`).join('') : `<tr><td colspan="5">${emptyState('No dispatches recorded today', 'Create the first dispatch when a customer collects material.', can('sales.write') ? `<button class="button button-secondary button-sm" data-page="dispatch">Start a dispatch ${svg('arrow')}</button>` : '' )}</td></tr>`;
    const low = d.lowItems.length ? d.lowItems.map(row => `<div class="stock-alert"><div><strong>${esc(row.name)}</strong><span>${esc(row.sku)} · Reorder level ${qty(row.reorder_level)} ${esc(row.unit)}</span></div><div class="stock-number">${qty(row.on_hand)} ${esc(row.unit)}</div></div>`).join('') : `<div class="empty-state" style="min-height:115px"><strong>Stock alerts are clear</strong><p>Set a reorder level on a product to receive low stock reminders here.</p></div>`;
    const quick = [
      can('sales.write') ? ['dispatch', 'dispatch', 'New dispatch', 'Record a customer collection'] : null,
      can('stock.write') ? ['stock', 'stock', 'Log production', 'Add crushed material to stock'] : null,
      can('customers.write') ? ['customers', 'customers', 'Add customer', 'Save a contact for later'] : null
    ].filter(Boolean).map(([page, ico, title, copy]) => `<button class="quick-row" data-quick="${page}" data-label="${esc(title)}"><span class="icon-box">${svg(ico)}</span><span><strong>${esc(title)}</strong><span>${esc(copy)}</span></span><span class="arrow">${svg('chevron')}</span></button>`).join('');
    return `${pageHeading('Good day', `Here is your plant activity for ${dateText(d.date)}.`, can('sales.write') ? `<button class="button button-gold" data-page="dispatch">${svg('plus')} New dispatch</button>` : '')}
      <div class="grid stat-grid">
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Sales today</span><span class="stat-icon">${svg('sales')}</span></div><div class="stat-value">${fmt(d.salesCents)}</div><div class="stat-foot">From ${d.trips} dispatch${d.trips === 1 ? '' : 'es'} recorded today</div></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Payments received</span><span class="stat-icon">${svg('wallet')}</span></div><div class="stat-value">${fmt(d.receivedCents)}</div><div class="stat-foot">Collected against today’s dispatches</div></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Outstanding balance</span><span class="stat-icon">${svg('clock')}</span></div><div class="stat-value">${fmt(d.dueCents)}</div><div class="stat-foot">Across all open customer accounts</div></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Low stock materials</span><span class="stat-icon">${svg('alert')}</span></div><div class="stat-value">${d.lowStock}</div><div class="stat-foot">Products at or below their reorder level</div></article>
      </div>
      <div class="grid dashboard-grid"><section class="panel"><div class="panel-head"><div><h2>Recent dispatches</h2><p>Latest sales and material collections</p></div>${can('sales.read') ? `<button class="subtle-link" data-page="sales">View all ${svg('arrow')}</button>` : ''}</div><div class="table-wrap"><table><thead><tr><th>Receipt</th><th>Customer & vehicle</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>${recentRows}</tbody></table></div></section>
        <div class="grid"><section class="panel"><div class="panel-head"><div><h2>Quick actions</h2><p>Common work in the crusher yard</p></div></div><div class="quick-list">${quick || '<div class="notice">Your role does not have quick actions enabled.</div>'}</div></section>
        <section class="panel"><div class="panel-head"><div><h2>Stock watch</h2><p>Materials that need attention</p></div>${can('stock.read') ? `<button class="subtle-link" data-page="stock">Inventory ${svg('arrow')}</button>` : ''}</div>${low}</section></div></div>`;
  }

  function cartTotals() {
    const subtotal = state.cart.reduce((sum, item) => sum + Math.round(Number(item.unitPrice) * 100 * Number(item.quantity)), 0);
    const discount = Math.max(0, Math.min(subtotal, Math.round(Number(document.getElementById('dispatch-discount')?.value || 0) * 100)));
    const taxPercent = Number(state.settings.taxPercent || 0);
    const tax = Math.round((subtotal - discount) * taxPercent / 100);
    return { subtotal, discount, tax, total: subtotal - discount + tax };
  }
  function renderCart() {
    const host = document.getElementById('cart-list'); if (!host) return;
    const editablePrice = ['owner', 'developer', 'manager'].includes(state.user.role);
    if (!state.cart.length) host.innerHTML = `<div class="cart-empty">Add one or more products from the material list to start this dispatch.</div>`;
    else host.innerHTML = state.cart.map((item, index) => `<div class="cart-item"><div><div class="cart-item-name">${esc(item.name)}</div><div class="cart-item-meta">${esc(item.sku)} · ${editablePrice ? `<input class="qty-control" style="width:88px" type="number" min="0.01" step="0.01" value="${(Number(item.unitPrice)).toFixed(2)}" data-cart-price="${index}" aria-label="Price per ${esc(item.unit)}" /> / ${esc(item.unit)}` : `${fmt(Math.round(Number(item.unitPrice) * 100))} / ${esc(item.unit)}`}</div></div><div class="cart-controls"><input class="qty-control" type="number" min="0.001" step="0.001" max="${esc(item.on_hand)}" value="${esc(item.quantity)}" data-cart-qty="${index}" aria-label="Quantity of ${esc(item.name)}" /><button class="cart-remove" data-remove-cart="${index}" aria-label="Remove ${esc(item.name)}">${svg('trash')}</button></div><div class="cart-line-total">${fmt(Math.round(Number(item.unitPrice) * 100 * Number(item.quantity)))}</div></div>`).join('');
    const totals = cartTotals();
    const sum = document.getElementById('cart-totals');
    if (sum) sum.innerHTML = `<div class="total-row"><span>Products</span><strong>${fmt(totals.subtotal)}</strong></div><div class="total-row"><span>Discount</span><strong>− ${fmt(totals.discount)}</strong></div>${Number(state.settings.taxPercent) > 0 ? `<div class="total-row"><span>Tax (${esc(state.settings.taxPercent)}%)</span><strong>${fmt(totals.tax)}</strong></div>` : ''}<div class="total-row grand"><span>Total</span><strong>${fmt(totals.total)}</strong></div>`;
    const paid = document.getElementById('dispatch-paid');
    if (paid && !state.paymentTouched) paid.value = (totals.total / 100).toFixed(2);
    const save = document.getElementById('dispatch-submit');
    if (save) save.disabled = !state.cart.length;
  }
  async function dispatchHtml() {
    const [products, customers, vehicles] = await Promise.all([api.products(), api.customers(), api.vehicles()]);
    state.products = products;
    const activeProducts = products.filter(item => item.on_hand > 0);
    const tiles = activeProducts.length ? activeProducts.map(product => `<button type="button" class="product-tile" data-add-product="${esc(product.id)}" ${product.price_cents <= 0 ? 'disabled title="Set a sale price in the catalogue first"' : ''}><span class="product-tile-top"><span class="product-glyph">${svg('stock')}</span><span class="status status-production">${qty(product.on_hand)} ${esc(product.unit)}</span></span><span class="product-tile-name">${esc(product.name)}</span><span class="product-tile-foot"><span>${esc(product.sku)} · in stock</span><span class="product-price">${product.price_cents ? fmt(product.price_cents) : 'Set price'}</span></span></button>`).join('') : emptyState('No materials ready to dispatch', 'Log production or receive a stock adjustment first. Set a sale price in the catalogue before the first sale.', can('stock.write') ? `<button class="button button-secondary button-sm" data-page="stock">Open stock & production ${svg('arrow')}</button>` : '');
    return `${pageHeading('New dispatch', 'Create a gate ticket, update stock and record the payment in one step.', can('sales.read') ? `<button class="button button-secondary" data-page="sales">${svg('history')} Dispatch history</button>` : '')}
      <div class="dispatch-layout"><section class="panel dispatch-products"><div class="panel-head"><div><h2>Available materials</h2><p>One product unit is used throughout stock and dispatch records.</p></div><span class="status status-active">${products.length} listed</span></div><div class="product-grid">${tiles}</div></section>
      <form class="panel dispatch-form" id="dispatch-form"><div class="panel-head"><div><h2>Dispatch details</h2><p>Invoice amounts and product prices are saved at the time of sale.</p></div>${svg('clipboard')}</div>
        <div class="form-grid"><div class="field span-2"><label for="dispatch-customer">Customer</label><select id="dispatch-customer" name="customerId"><option value="">Walk-in customer</option>${customers.map(c => `<option value="${esc(c.id)}">${esc(c.name)}${c.phone ? ` · ${esc(c.phone)}` : ''}</option>`).join('')}</select></div>
        <div class="field span-2"><label for="dispatch-vehicle">Vehicle</label><select id="dispatch-vehicle" name="vehicleId"><option value="">Enter registration below</option>${vehicles.map(v => `<option value="${esc(v.id)}">${esc(v.registration)}${v.description ? ` · ${esc(v.description)}` : ''}</option>`).join('')}</select></div>
        <div class="field span-2"><label for="dispatch-registration">Other vehicle / tipper registration</label><input id="dispatch-registration" name="vehicleRegistration" maxlength="24" placeholder="Optional" /></div></div>
        <div class="panel-head" style="margin:17px 0 5px"><div><h2>Dispatch items</h2></div></div><div id="cart-list"></div><div class="cart-totals" id="cart-totals"></div>
        <div class="dispatch-bottom"><div class="form-grid">${['owner','developer','manager'].includes(state.user.role) ? `<div class="field"><label for="dispatch-discount">Discount (LKR)</label><input id="dispatch-discount" name="discount" type="number" min="0" step="0.01" value="0" /></div>` : '<input type="hidden" name="discount" value="0" />'}${can('payments.write') ? `<div class="field"><label for="dispatch-paid">Received now (LKR)</label><input id="dispatch-paid" name="paidNow" type="number" min="0" step="0.01" value="0.00" /></div>` : '<input type="hidden" name="paidNow" value="0" /><div class="field"><label>Payment collection</label><div class="notice">This role cannot accept payment. A cashier can collect the balance from dispatch history.</div></div>'}
        ${can('payments.write') ? `<div class="field"><label for="dispatch-method">Payment method</label><select id="dispatch-method" name="method"><option>Cash</option><option>Bank transfer</option><option>Card</option><option>Cheque</option></select></div><div class="field"><label for="dispatch-reference">Reference</label><input id="dispatch-reference" name="reference" maxlength="80" placeholder="Optional" /></div>` : '<input type="hidden" name="method" value="Cash" />'}
        <div class="field span-2"><label for="dispatch-notes">Dispatch notes</label><input id="dispatch-notes" name="notes" maxlength="500" placeholder="Optional notes for this ticket" /></div></div>
        <p class="helper-text">${Number(state.settings.taxPercent) ? `Tax is set to ${esc(state.settings.taxPercent)}%. ` : 'Tax is currently set to 0%. '}No unit conversions are applied. Amount left unpaid appears in the customer balance.</p>
        <button type="submit" id="dispatch-submit" class="button button-primary dispatch-submit" ${state.cart.length ? '' : 'disabled'}>${svg('check')} Save dispatch & receipt</button></div></form></div>`;
  }

  async function salesHtml() {
    const rows = await api.sales({ search: state.search });
    const body = rows.length ? rows.map(row => `<tr><td><div class="table-primary">${esc(row.invoice_no)}</div><div class="table-secondary">${dateText(row.business_date)}</div></td><td><div class="table-primary">${esc(row.customer_display || row.customer_name)}</div><div class="table-secondary">${esc(row.vehicle_registration || 'No vehicle')}</div></td><td class="num">${fmt(row.total_cents)}</td><td class="num">${fmt(row.total_cents - row.paid_cents)}</td><td>${statusPill(row.status)}</td><td><div class="row-actions"><button class="button button-secondary button-sm" data-action="invoice-detail" data-id="${esc(row.id)}">Open</button></div></td></tr>`).join('') : `<tr><td colspan="6">${emptyState(state.search ? 'No dispatches match that search' : 'No dispatches yet', 'Completed sales and material collections will appear here.', can('sales.write') ? `<button class="button button-secondary button-sm" data-page="dispatch">Create first dispatch ${svg('arrow')}</button>` : '')}</td></tr>`;
    return `${pageHeading('Dispatch history', 'Find gate tickets, review balances and print receipts.', can('sales.write') ? `<button class="button button-gold" data-page="dispatch">${svg('plus')} New dispatch</button>` : '')}<div class="toolbar"><div class="toolbar-left"><label class="inline-search">${svg('search')}<input data-local-search placeholder="Search receipt, customer or vehicle" value="${esc(state.search)}" /></label></div><div class="toolbar-right"><span class="user-role-copy">${rows.length} recent records</span></div></div><section class="content-card table-card"><div class="table-wrap"><table><thead><tr><th>Receipt & date</th><th>Customer & vehicle</th><th class="num">Total</th><th class="num">Balance</th><th>Status</th><th></th></tr></thead><tbody>${body}</tbody></table></div><div class="pagination-info">Showing up to 400 most recent dispatches</div></section>`;
  }

  async function customersHtml() {
    const rows = await api.customers({ search: state.search });
    const body = rows.length ? rows.map(row => `<tr><td><div class="table-primary">${esc(row.name)}</div><div class="table-secondary">${esc(row.company || 'Individual customer')}</div></td><td>${esc(row.phone || '—')}</td><td>${esc(row.address || '—')}</td><td class="num">${Number(row.credit_limit_cents) ? fmt(row.credit_limit_cents) : 'Not set'}</td><td class="num">${fmt(row.balance_cents)}</td><td class="num">${row.trip_count}</td><td><div class="row-actions"><button class="button button-secondary button-sm" data-action="customer-history" data-id="${esc(row.id)}">History</button>${can('customers.write') ? `<button class="button button-icon" data-action="customer-edit" data-id="${esc(row.id)}" aria-label="Edit customer">${svg('edit')}</button><button class="button button-icon" data-action="customer-archive" data-id="${esc(row.id)}" aria-label="Archive customer">${svg('trash')}</button>` : ''}</div></td></tr>`).join('') : `<tr><td colspan="7">${emptyState(state.search ? 'No customers found' : 'Your customer book is empty', 'Save customer details here to find their dispatches and outstanding balances later.', can('customers.write') ? `<button class="button button-secondary button-sm" data-action="customer-add">${svg('plus')} Add customer</button>` : '')}</td></tr>`;
    return `${pageHeading('Customers', 'Contact details, dispatch history and account balances.', can('customers.write') ? `<button class="button button-gold" data-action="customer-add">${svg('plus')} Add customer</button>` : '')}
      <div class="toolbar"><div class="toolbar-left"><label class="inline-search">${svg('search')}<input data-local-search placeholder="Search name, company or phone" value="${esc(state.search)}" /></label></div><div class="toolbar-right"><span class="user-role-copy">${rows.length} active customers</span></div></div>
      <section class="content-card table-card"><div class="table-wrap"><table><thead><tr><th>Customer</th><th>Phone</th><th>Address</th><th class="num">Credit limit</th><th class="num">Balance due</th><th class="num">Trips</th><th></th></tr></thead><tbody>${body}</tbody></table></div></section>`;
  }

  async function stockHtml() {
    const [products, movements] = await Promise.all([api.products({ search: state.search }), api.movements()]);
    const body = products.length ? products.map(row => `<tr><td><div class="table-primary">${esc(row.name)}</div><div class="table-secondary">${esc(row.sku)}</div></td><td>${esc(row.unit)}</td><td class="num">${qty(row.on_hand)} ${esc(row.unit)}</td><td class="num">${fmt(row.price_cents)}</td><td class="num">${Number(row.reorder_level) ? `${qty(row.reorder_level)} ${esc(row.unit)}` : 'Not set'}</td><td>${Number(row.reorder_level) && row.on_hand <= row.reorder_level ? `<span class="status status-unpaid">Low stock</span>` : `<span class="status status-active">Available</span>`}</td><td><div class="row-actions">${can('catalog.write') ? `<button class="button button-icon" data-action="product-edit" data-id="${esc(row.id)}" aria-label="Edit product">${svg('edit')}</button><button class="button button-icon" data-action="product-archive" data-id="${esc(row.id)}" aria-label="Archive product">${svg('trash')}</button>` : ''}</div></td></tr>`).join('') : `<tr><td colspan="7">${emptyState('No materials match', 'Add an aggregate to set its unit, price and low stock level.')}</td></tr>`;
    const moves = movements.slice(0, 8);
    const movementRows = moves.length ? moves.map(row => `<tr><td><div class="table-primary">${esc(row.product_name)}</div><div class="table-secondary">${esc(row.sku)}</div></td><td>${statusPill(row.movement_type)}</td><td class="num">${Number(row.quantity_delta) > 0 ? '+' : ''}${qty(row.quantity_delta)} ${esc(row.unit_snapshot)}</td><td><div class="table-primary">${esc(row.notes || row.reference || '—')}</div><div class="table-secondary">${dateTime(row.created_at)}</div></td></tr>`).join('') : `<tr><td colspan="4">${emptyState('No stock movements yet', 'Production and dispatch records are listed here as stock changes happen.')}</td></tr>`;
    return `${pageHeading('Stock & production', 'Track material on hand, production and adjustments.', `${can('stock.write') ? `<button class="button button-secondary" data-action="stock-move" data-type="PRODUCTION">${svg('plus')} Log production</button>` : ''}${can('catalog.write') ? `<button class="button button-gold" data-action="product-add">${svg('plus')} Add material</button>` : ''}`)}
      <div class="toolbar"><div class="toolbar-left"><label class="inline-search">${svg('search')}<input data-local-search placeholder="Search materials by name or code" value="${esc(state.search)}" /></label></div><div class="toolbar-right">${can('stock.adjust') ? `<button class="button button-secondary button-sm" data-action="stock-move" data-type="ADJUST_IN">${svg('upload')} Receive stock</button><button class="button button-secondary button-sm" data-action="stock-move" data-type="ADJUST_OUT">${svg('download')} Record write-off</button>` : ''}</div></div>
      <section class="content-card table-card"><div class="table-wrap"><table><thead><tr><th>Material</th><th>Unit</th><th class="num">Stock on hand</th><th class="num">Price / unit</th><th class="num">Alert at</th><th>Status</th><th></th></tr></thead><tbody>${body}</tbody></table></div><div class="pagination-info">Stock values remain in each product’s own unit. No unit conversion is assumed.</div></section>
      <section class="content-card table-card" style="margin-top:15px"><div class="panel-head" style="padding:16px 17px 0"><div><h2>Recent stock movements</h2><p>Production, write-offs and dispatch deductions</p></div><button class="subtle-link" data-action="stock-all">View movement history ${svg('arrow')}</button></div><div class="table-wrap"><table><thead><tr><th>Material</th><th>Type</th><th class="num">Change</th><th>Reason & time</th></tr></thead><tbody>${movementRows}</tbody></table></div></section>`;
  }

  async function vehiclesHtml() {
    const rows = await api.vehicles({ search: state.search });
    const body = rows.length ? rows.map(row => `<tr><td><div class="table-primary">${esc(row.registration)}</div><div class="table-secondary">${esc(row.description || 'Vehicle')}</div></td><td>${Number(row.capacity) ? `${qty(row.capacity)} ${esc(row.unit)}` : 'Not set'}</td><td><div class="table-primary">${esc(row.driver_name || '—')}</div><div class="table-secondary">${esc(row.driver_phone || '')}</div></td><td class="num">${dbCountText(row.dispatch_count)}</td><td><div class="row-actions">${can('vehicles.write') ? `<button class="button button-icon" data-action="vehicle-edit" data-id="${esc(row.id)}" aria-label="Edit vehicle">${svg('edit')}</button><button class="button button-icon" data-action="vehicle-archive" data-id="${esc(row.id)}" aria-label="Archive vehicle">${svg('trash')}</button>` : ''}</div></td></tr>`).join('') : `<tr><td colspan="5">${emptyState('No fleet vehicles saved', 'Keep regular tipper and customer vehicle details to speed up dispatch.', can('vehicles.write') ? `<button class="button button-secondary button-sm" data-action="vehicle-add">${svg('plus')} Add vehicle</button>` : '')}</td></tr>`;
    return `${pageHeading('Fleet', 'Vehicle registrations, capacity and driver contacts.', can('vehicles.write') ? `<button class="button button-gold" data-action="vehicle-add">${svg('plus')} Add vehicle</button>` : '')}<div class="toolbar"><div class="toolbar-left"><label class="inline-search">${svg('search')}<input data-local-search placeholder="Search registration, driver or vehicle" value="${esc(state.search)}" /></label></div><span class="user-role-copy">${rows.length} vehicles</span></div><section class="content-card table-card"><div class="table-wrap"><table><thead><tr><th>Registration</th><th>Capacity</th><th>Driver</th><th class="num">Dispatches</th><th></th></tr></thead><tbody>${body}</tbody></table></div></section>`;
  }

  function dbCountText(value) { return Number.isFinite(Number(value)) ? Number(value) : '—'; }
  async function expensesHtml() {
    const today = businessToday();
    const from = state.expenseStart || `${today.slice(0, 7)}-01`;
    const to = state.expenseEnd || today;
    const rows = await api.expenses({ start: from, end: to });
    const body = rows.length ? rows.map(row => `<tr><td>${dateText(row.business_date)}</td><td><span class="status status-adjust_out">${esc(row.category)}</span></td><td><div class="table-primary">${esc(row.description)}</div><div class="table-secondary">${esc(row.reference || 'No reference')}</div></td><td>${esc(row.method)}</td><td class="num">${fmt(row.amount_cents)}</td><td><div class="row-actions">${can('expenses.write') ? `<button class="button button-icon" data-action="expense-edit" data-id="${esc(row.id)}" aria-label="Edit expense">${svg('edit')}</button><button class="button button-icon" data-action="expense-delete" data-id="${esc(row.id)}" aria-label="Delete expense">${svg('trash')}</button>` : ''}</div></td></tr>`).join('') : `<tr><td colspan="6">${emptyState('No expenses in this period', 'Add fuel, maintenance, wages and other operating costs as they occur.', can('expenses.write') ? `<button class="button button-secondary button-sm" data-action="expense-add">${svg('plus')} Record expense</button>` : '')}</td></tr>`;
    const sum = rows.reduce((total, row) => total + row.amount_cents, 0);
    return `${pageHeading('Expenses', 'Record the operating costs of running the crusher and fleet.', can('expenses.write') ? `<button class="button button-gold" data-action="expense-add">${svg('plus')} Record expense</button>` : '')}<div class="toolbar"><div class="toolbar-left"><div class="field"><label for="expense-from">From</label><input id="expense-from" type="date" class="date-input" value="${esc(from)}" /></div><div class="field"><label for="expense-to">To</label><input id="expense-to" type="date" class="date-input" value="${esc(to)}" /></div><button class="button button-secondary button-sm" data-action="expense-filter">Apply</button></div><div class="toolbar-right"><span class="user-role-copy">Total expenses</span><strong>${fmt(sum)}</strong></div></div><section class="content-card table-card"><div class="table-wrap"><table><thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Paid by</th><th class="num">Amount</th><th></th></tr></thead><tbody>${body}</tbody></table></div></section>`;
  }

  async function reportsHtml() {
    const today = businessToday();
    const start = state.reportStart || monthStart();
    const end = state.reportEnd || today;
    const report = await api.report({ start, end }); state.report = report;
    const max = Math.max(1, ...report.daily.map(row => row.sales_cents));
    const bars = report.daily.length ? report.daily.slice(-14).map(row => `<div class="bar-row"><span class="bar-label">${dateText(row.business_date)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(1, row.sales_cents / max * 100)}%"></div></div><strong class="bar-value">${fmt(row.sales_cents)}</strong></div>`).join('') : `<div class="empty-state" style="min-height:120px"><strong>No sales for these dates</strong><p>Dispatch totals will show here once sales are recorded.</p></div>`;
    const products = report.products.length ? report.products.map(row => `<tr><td><div class="table-primary">${esc(row.name)}</div><div class="table-secondary">${esc(row.sku)}</div></td><td class="num">${qty(row.quantity)} ${esc(row.unit)}</td><td class="num">${fmt(row.sales_cents)}</td></tr>`).join('') : `<tr><td colspan="3">${emptyState('No product sales', 'Change the date range or record a dispatch.')}</td></tr>`;
    const stocks = report.stock.length ? report.stock.map(row => `<tr><td><div class="table-primary">${esc(row.name)}</div><div class="table-secondary">${esc(row.sku)}</div></td><td>${esc(row.unit)}</td><td class="num">${qty(row.on_hand)}</td><td class="num">${Number(row.reorder_level) ? qty(row.reorder_level) : '—'}</td><td class="num">${fmt(row.price_cents)}</td></tr>`).join('') : `<tr><td colspan="5">No active products.</td></tr>`;
    const audit = report.audit.length ? report.audit.slice(0, 8).map(row => `<div class="audit-item"><strong>${esc(row.actor_name)} · ${esc(row.action.replaceAll('_', ' '))}</strong><p>${esc(row.summary)}</p><small>${dateTime(row.created_at)} · ${esc(row.entity)}</small></div>`).join('') : `<div class="empty-state" style="min-height:95px"><strong>No activity in this period</strong></div>`;
    return `${pageHeading('Reports', 'Sales, collections, expenses, stock and recorded staff actions.', `<button class="button button-secondary" data-action="report-export-sales">${svg('download')} Export CSV</button>`)}
      <div class="toolbar"><div class="toolbar-left"><div class="field"><label for="report-from">From</label><input id="report-from" type="date" class="date-input" value="${esc(start)}" /></div><div class="field"><label for="report-to">To</label><input id="report-to" type="date" class="date-input" value="${esc(end)}" /></div><button class="button button-secondary button-sm" data-action="report-filter">Apply</button></div><span class="user-role-copy">Local business dates · ${dateText(start)} — ${dateText(end)}</span></div>
      <div class="report-summary"><div class="report-kpi"><span>Dispatch sales</span><strong>${fmt(report.sales.total)}</strong></div><div class="report-kpi"><span>Cash received</span><strong>${fmt(report.collectionsCents)}</strong></div><div class="report-kpi"><span>Refunds / reversals</span><strong>${fmt(report.refundsCents)}</strong></div><div class="report-kpi"><span>Expenses</span><strong>${fmt(report.expensesCents)}</strong></div><div class="report-kpi"><span>Net cash movement</span><strong>${fmt(report.netCashCents)}</strong></div></div>
      <div class="grid report-grid"><section class="panel"><div class="panel-head"><div><h2>Daily dispatch sales</h2><p>${report.sales.trips} dispatch${report.sales.trips === 1 ? '' : 'es'} · unpaid balance for period ${fmt(report.dueCents)}</p></div></div><div class="bar-list">${bars}</div><p class="report-disclaimer">Sales reflect completed dispatch totals. Voided dispatches are excluded. Net cash movement subtracts recorded refunds and expenses from collections.</p></section>
        <section class="panel"><div class="panel-head"><div><h2>Product sales</h2><p>Quantity and charged amount by material</p></div><button class="button button-secondary button-sm" data-action="report-export-products">${svg('download')} CSV</button></div><div class="table-wrap"><table><thead><tr><th>Material</th><th class="num">Quantity</th><th class="num">Sales</th></tr></thead><tbody>${products}</tbody></table></div></section>
        <section class="content-card table-card"><div class="panel-head" style="padding:16px 17px 0"><div><h2>Current stock</h2><p>Available material by product unit</p></div><button class="button button-secondary button-sm" data-action="report-export-stock">${svg('download')} CSV</button></div><div class="table-wrap"><table><thead><tr><th>Material</th><th>Unit</th><th class="num">On hand</th><th class="num">Reorder level</th><th class="num">Price</th></tr></thead><tbody>${stocks}</tbody></table></div></section>
        <section class="panel"><div class="panel-head"><div><h2>Staff activity</h2><p>Recent logged changes during this date range</p></div></div><div class="audit-list">${audit}</div></section></div>`;
  }

  async function settingsHtml() {
    state.settings = await api.settings();
    const owner = can('users.write');
    const [users, backup, audit] = await Promise.all([
      owner ? api.users() : Promise.resolve([]),
      can('backup.write') ? api.backupStatus() : Promise.resolve(null),
      api.audit({ limit: 8 })
    ]);
    const userCards = users.map(user => `<div class="staff-card"><div class="avatar">${esc(user.display_name.split(/\s+/).map(part => part[0]).join('').slice(0,2).toUpperCase())}</div><div class="staff-info"><strong>${esc(user.display_name)}</strong><span>${esc(user.username)} · ${esc(user.role)}${user.active ? '' : ' · Disabled'}</span></div>${user.role !== 'owner' ? `<button class="button ${user.active ? 'button-secondary' : 'button-gold'} button-sm" data-action="user-toggle" data-id="${esc(user.id)}" data-active="${user.active}">${user.active ? 'Disable' : 'Enable'}</button>` : '<span class="status status-active">Owner</span>'}</div>`).join('');
    const activity = audit.length ? audit.map(item => `<div class="audit-item"><strong>${esc(item.actor_name)} · ${esc(item.action.replaceAll('_', ' '))}</strong><p>${esc(item.summary)}</p><small>${dateTime(item.created_at)}</small></div>`).join('') : `<div class="empty-state" style="min-height:95px"><strong>No recorded changes yet</strong></div>`;
    const s = state.settings;
    return `${pageHeading('Settings', 'Business details, staff access and safe local backups.')}
      <div class="settings-layout"><div><section class="panel settings-section"><div class="panel-head"><div><h2>Business identity</h2><p>Used on dispatch receipts and in the workspace</p></div>${svg('badge')}</div>
        <div class="brand-preview"><div class="brand-mark">N</div><div><strong>${esc(s.businessName)}</strong><small>CONSTRUCTION</small></div></div>
        <form id="settings-form"><div class="form-grid"><div class="field span-2"><label for="setting-business">Business name</label><input name="businessName" id="setting-business" maxlength="100" value="${esc(s.businessName)}" ${can('settings.write') ? '' : 'disabled'} required /></div>
          <div class="field span-2"><label for="setting-address">Address</label><input name="address" id="setting-address" maxlength="250" value="${esc(s.address)}" ${can('settings.write') ? '' : 'disabled'} /></div>
          <div class="field"><label for="setting-phone">Primary phone</label><input name="phone" id="setting-phone" maxlength="100" value="${esc(s.phone)}" ${can('settings.write') ? '' : 'disabled'} /></div><div class="field"><label for="setting-altphone">Alternate phone</label><input name="alternatePhone" id="setting-altphone" maxlength="100" value="${esc(s.alternatePhone)}" ${can('settings.write') ? '' : 'disabled'} /></div>
          <div class="field"><label for="setting-owner">Owner name</label><input name="ownerName" id="setting-owner" maxlength="100" value="${esc(s.ownerName)}" ${can('settings.write') ? '' : 'disabled'} /></div><div class="field"><label for="setting-manager">Manager name</label><input name="managerName" id="setting-manager" maxlength="100" value="${esc(s.managerName)}" ${can('settings.write') ? '' : 'disabled'} /></div>
          <div class="field"><label for="setting-prefix">Receipt prefix</label><input name="invoicePrefix" id="setting-prefix" maxlength="10" value="${esc(s.invoicePrefix)}" ${can('settings.write') ? '' : 'disabled'} /></div><div class="field"><label for="setting-tax">Tax rate (%)</label><input name="taxPercent" id="setting-tax" type="number" min="0" max="100" step="0.01" value="${esc(s.taxPercent)}" ${can('settings.write') ? '' : 'disabled'} /><span class="field-help">Set to 0 until you choose the correct rate for your business.</span></div></div>
          ${can('settings.write') ? `<div class="form-actions"><button type="submit" class="button button-primary">Save business settings</button></div>` : `<div class="notice" style="margin-top:14px">Only an owner or Developer can change these settings.</div>`}</form></section>
        ${owner ? `<section class="panel settings-section"><div class="panel-head"><div><h2>Staff accounts</h2><p>Create named logins with role based access.</p></div><button class="button button-secondary button-sm" data-action="user-add">${svg('plus')} Add staff</button></div>${userCards || '<div class="empty-state" style="min-height:95px"><strong>No staff accounts yet</strong><p>Add a separate login for each staff member who uses this computer.</p></div>'}</section>` : ''}
        <section class="panel settings-section"><div class="panel-head"><div><h2>Local data & access</h2><p>SQLite is stored outside the installation folder and works without internet.</p></div>${svg('lock')}</div><div class="notice">This installation uses one Windows computer as the source of truth. It does not sync to a cloud account or send customer records online. Staff accounts apply to this computer.</div><div class="form-actions" style="justify-content:flex-start"><button class="button button-secondary button-sm" data-action="password-change">${svg('lock')} Change my password</button>${can('backup.write') ? `<button class="button button-secondary button-sm" data-action="data-folder">Open data folder</button>` : ''}</div></section></div>
      <div><section class="panel settings-section"><div class="panel-head"><div><h2>Backup & restore</h2><p>Encrypted local copies of your records and settings</p></div>${svg('shield')}</div>
        ${backup ? `<div class="backup-summary"><strong>${backup.count} backup file${backup.count === 1 ? '' : 's'} saved</strong><p>${backup.last ? `Most recent: ${dateTime(backup.last)}` : 'A daily backup is created automatically when the app is open.'}<br />Protection: ${esc(backup.encryption)}.</p></div><div class="backup-actions"><button class="button button-gold button-sm" data-action="backup-create">${svg('download')} Create backup now</button><button class="button button-secondary button-sm" data-action="backup-restore">${svg('upload')} Restore a backup</button></div><hr class="settings-divider"/><div class="field"><label for="setting-retention">Automatic backups to keep</label><select id="setting-retention" name="backupRetention" ${can('settings.write') ? '' : 'disabled'}>${[7,14,30,60].map(n => `<option value="${n}" ${Number(s.backupRetention) === n ? 'selected' : ''}>${n} days</option>`).join('')}</select><span class="field-help">Daily encrypted backups are made while this app is open. Manual backups can be saved to another drive.</span></div>${can('settings.write') ? `<button class="button button-secondary button-sm" style="margin-top:12px" data-action="save-retention">Save backup setting</button>` : ''}` : `<div class="notice">Automatic scheduled backups and manual restore are available to Owner and Developer accounts.</div>`}
      </section><section class="panel settings-section"><div class="panel-head"><div><h2>Recent activity</h2><p>Important changes on this computer</p></div></div><div class="audit-list">${activity}</div></section>
      <section class="panel settings-section"><div class="panel-head"><div><h2>Business defaults</h2><p>Initial details from your request and supplied company card</p></div></div><div class="notice">${esc(s.businessStatus || 'Registered business')} · ${esc(s.businessType || 'Stone crusher / construction material business')}<br />Country: Sri Lanka · Currency: LKR · Business time zone: Asia/Colombo. No local tax rate was provided, so tax starts at 0%.</div></section></div></div>`;
  }

  async function searchHtml() {
    const query = state.search.trim();
    if (!query) return `${pageHeading('Search', 'Find customers, products, vehicles and dispatch receipts.')}<div class="panel">${emptyState('Type a search term above', 'Search by customer name or phone, product, vehicle registration or receipt number.')}</div>`;
    const [customers, products, sales, vehicles] = await Promise.all([
      can('customers.read') ? api.customers({ search: query }) : [],
      can('catalog.read') ? api.products({ search: query }) : [],
      can('sales.read') ? api.sales({ search: query }) : [],
      can('vehicles.read') ? api.vehicles({ search: query }) : []
    ]);
    const groups = [];
    if (customers.length) groups.push(`<section class="panel"><div class="panel-head"><div><h2>Customers</h2><p>${customers.length} matches</p></div></div><div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th class="num">Balance</th><th></th></tr></thead><tbody>${customers.slice(0, 10).map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.phone || '—')}</td><td class="num">${fmt(c.balance_cents)}</td><td><button class="button button-secondary button-sm" data-action="customer-history" data-id="${esc(c.id)}">History</button></td></tr>`).join('')}</tbody></table></div></section>`);
    if (products.length) groups.push(`<section class="panel"><div class="panel-head"><div><h2>Materials</h2><p>${products.length} matches</p></div></div><div class="table-wrap"><table><thead><tr><th>Material</th><th>Code</th><th>Stock</th><th class="num">Price</th></tr></thead><tbody>${products.slice(0, 10).map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.sku)}</td><td>${qty(p.on_hand)} ${esc(p.unit)}</td><td class="num">${fmt(p.price_cents)}</td></tr>`).join('')}</tbody></table></div></section>`);
    if (vehicles.length) groups.push(`<section class="panel"><div class="panel-head"><div><h2>Vehicles</h2><p>${vehicles.length} matches</p></div></div><div class="table-wrap"><table><tbody>${vehicles.slice(0, 10).map(v => `<tr><td>${esc(v.registration)}</td><td>${esc(v.description)}</td><td>${esc(v.driver_name)}</td></tr>`).join('')}</tbody></table></div></section>`);
    if (sales.length) groups.push(`<section class="panel"><div class="panel-head"><div><h2>Dispatch history</h2><p>${sales.length} matches</p></div></div><div class="table-wrap"><table><tbody>${sales.slice(0, 10).map(row => `<tr><td>${esc(row.invoice_no)}</td><td>${esc(row.customer_display || row.customer_name)}</td><td class="num">${fmt(row.total_cents)}</td><td><button class="button button-secondary button-sm" data-action="invoice-detail" data-id="${esc(row.id)}">Open</button></td></tr>`).join('')}</tbody></table></div></section>`);
    return `${pageHeading(`Search results for “${query}”`, `${customers.length + products.length + vehicles.length + sales.length} matching records`)}<div class="grid">${groups.join('') || `<div class="panel">${emptyState('No matching records', 'Try a name, phone number, product name, vehicle registration or receipt number.')}</div>`}</div>`;
  }

  function showModal({ title, subtitle = '', body = '', wide = false, submitLabel = '', cancelLabel = 'Close', onSubmit = null, actions = [] }) {
    state.modal = { onSubmit, submitLabel };
    const formOpen = onSubmit ? '<form id="modal-form">' : '<div>';
    const formClose = onSubmit ? '</form>' : '</div>';
    const buttons = actions.map(action => `<button type="button" class="button ${esc(action.className || 'button-secondary')}" data-modal-action="${esc(action.key)}" ${action.disabled ? 'disabled' : ''}>${action.icon ? svg(action.icon) : ''}${esc(action.label)}</button>`).join('');
    modalRoot.innerHTML = `<div class="modal-backdrop" data-modal-backdrop><section class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">${formOpen}<header class="modal-head"><div><h2 id="modal-title">${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div><button type="button" class="modal-close" data-modal-close aria-label="Close dialog">×</button></header><div class="modal-body">${body}</div><footer class="form-actions" style="padding:0 22px 20px;margin-top:0">${buttons}<button type="button" class="button button-secondary" data-modal-close>${esc(cancelLabel)}</button>${onSubmit ? `<button type="submit" class="button button-primary">${esc(submitLabel || 'Save')}</button>` : ''}</footer>${formClose}</section></div>`;
    if (onSubmit) document.querySelector('#modal-form input, #modal-form select, #modal-form textarea')?.focus();
  }
  function closeModal() { state.modal = null; modalRoot.innerHTML = ''; }
  function modalFormData(form) { return Object.fromEntries(new FormData(form).entries()); }
  function choice(value, label, selected) { return `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`; }

  async function customerForm(row = null) {
    const c = row || {};
    showModal({ title: row ? 'Edit customer' : 'Add customer', subtitle: 'Keep one contact record for each customer account.', submitLabel: row ? 'Save changes' : 'Add customer', body: `<div class="form-grid"><div class="field span-2"><label for="customer-name">Customer name <span class="required">*</span></label><input id="customer-name" name="name" maxlength="120" required value="${esc(c.name || '')}" placeholder="Person or business name" /></div><div class="field"><label for="customer-company">Company</label><input id="customer-company" name="company" maxlength="120" value="${esc(c.company || '')}" placeholder="Optional" /></div><div class="field"><label for="customer-phone">Phone</label><input id="customer-phone" name="phone" maxlength="40" value="${esc(c.phone || '')}" placeholder="07X XXX XXXX" /></div><div class="field span-2"><label for="customer-address">Address</label><input id="customer-address" name="address" maxlength="250" value="${esc(c.address || '')}" placeholder="Optional address" /></div>${['owner','developer','manager'].includes(state.user.role) ? `<div class="field"><label for="customer-credit">Credit limit (LKR)</label><input id="customer-credit" name="creditLimit" type="number" min="0" step="0.01" value="${Number(c.credit_limit_cents || 0) / 100}" /><span class="field-help">0 means no limit is enforced.</span></div>` : `<div class="field"><label>Credit limit</label><div class="notice">${row && Number(c.credit_limit_cents) ? fmt(c.credit_limit_cents) : 'Owner, Manager, or Developer can set a limit.'}</div></div>`}<div class="field span-2"><label for="customer-notes">Notes</label><textarea id="customer-notes" name="notes" maxlength="1000" placeholder="Optional account notes">${esc(c.notes || '')}</textarea></div></div>`, onSubmit: async form => { await api.saveCustomer({ ...modalFormData(form), id: row?.id }); closeModal(); toast(row ? 'Customer updated.' : 'Customer added.'); await renderPage(); } });
  }
  async function productForm(row = null) {
    const p = row || {};
    const units = ['Cube', 'Metric ton', 'Trip', 'Cubic foot', 'Bag', 'Other'];
    showModal({ title: row ? 'Edit material' : 'Add material', subtitle: 'Stock and sale quantities use this unit. No automatic conversion is applied.', submitLabel: row ? 'Save material' : 'Add material', body: `<div class="form-grid"><div class="field"><label for="product-sku">Product code <span class="required">*</span></label><input id="product-sku" name="sku" required maxlength="24" value="${esc(p.sku || '')}" placeholder="e.g. 34M" /></div><div class="field"><label for="product-name">Product name <span class="required">*</span></label><input id="product-name" name="name" required maxlength="100" value="${esc(p.name || '')}" placeholder="e.g. 3/4 Metal" /></div><div class="field"><label for="product-unit">Selling unit <span class="required">*</span></label><input id="product-unit" name="unit" list="product-unit-options" required maxlength="30" value="${esc(p.unit || 'Cube')}" /><datalist id="product-unit-options">${units.map(unit => `<option value="${esc(unit)}"></option>`).join('')}</datalist></div><div class="field"><label for="product-price">Price per unit (LKR)</label><input id="product-price" name="price" type="number" min="0" step="0.01" required value="${Number(p.price_cents || 0) / 100}" /></div><div class="field"><label for="product-reorder">Low stock alert level</label><input id="product-reorder" name="reorderLevel" type="number" min="0" step="0.001" required value="${Number(p.reorder_level || 0)}" /><span class="field-help">0 turns off the low stock alert.</span></div>${row ? `<div class="field"><label>Stock on hand</label><input value="${qty(p.on_hand)} ${esc(p.unit)}" disabled /><span class="field-help">Use production or adjustment controls to change stock.</span></div>` : ''}</div>`, onSubmit: async form => { await api.saveProduct({ ...modalFormData(form), id: row?.id }); closeModal(); toast(row ? 'Material updated.' : 'Material added.'); await renderPage(); } });
  }
  async function stockMoveForm(type = 'PRODUCTION') {
    const products = await api.products();
    if (!products.length) { toast('Add a material before recording stock.', 'error'); return; }
    const label = ({ PRODUCTION: 'Log production', ADJUST_IN: 'Receive stock', ADJUST_OUT: 'Record stock write-off' })[type] || 'Stock movement';
    const copy = type === 'PRODUCTION' ? 'Record crushed material added to available stock.' : type === 'ADJUST_IN' ? 'Use this for opening quantities, supplier receipts or corrections.' : 'Record damaged, wasted or otherwise removed stock.';
    showModal({ title: label, subtitle: copy, submitLabel: label, body: `<div class="form-grid"><div class="field span-2"><label for="move-product">Material <span class="required">*</span></label><select id="move-product" name="productId" required>${products.map(p => choice(p.id, `${p.name} · ${qty(p.on_hand)} ${p.unit} on hand`, products[0].id)).join('')}</select></div><div class="field"><label for="move-quantity">Quantity (${esc(products[0].unit)}) <span class="required">*</span></label><input id="move-quantity" name="quantity" type="number" min="0.001" step="0.001" required placeholder="0.000" /></div><div class="field span-2"><label for="move-notes">Reason / production batch note${type === 'PRODUCTION' ? '' : ' *'}</label><textarea id="move-notes" name="notes" maxlength="300" ${type !== 'PRODUCTION' ? 'required' : ''} placeholder="${type === 'PRODUCTION' ? 'Optional shift or production note' : 'Required for stock adjustments'}"></textarea></div><input type="hidden" name="type" value="${esc(type)}" /></div>`, onSubmit: async form => { await api.moveStock(modalFormData(form)); closeModal(); toast(`${label} recorded.`); await renderPage(); } });
    const select = document.getElementById('move-product'); const unit = document.getElementById('move-quantity');
    select.addEventListener('change', () => { const p = products.find(item => item.id === select.value); document.querySelector('label[for="move-quantity"]').textContent = `Quantity (${p?.unit || ''})`; });
  }
  async function vehicleForm(row = null) {
    const v = row || {};
    showModal({ title: row ? 'Edit vehicle' : 'Add vehicle', subtitle: 'Save regular tipper registrations or customer trucks for faster dispatch.', submitLabel: row ? 'Save vehicle' : 'Add vehicle', body: `<div class="form-grid"><div class="field"><label for="vehicle-reg">Registration <span class="required">*</span></label><input id="vehicle-reg" name="registration" maxlength="24" required value="${esc(v.registration || '')}" placeholder="e.g. WP XX-1234" /></div><div class="field"><label for="vehicle-description">Vehicle type</label><input id="vehicle-description" name="description" maxlength="100" value="${esc(v.description || '')}" placeholder="Tipper, lorry …" /></div><div class="field"><label for="vehicle-capacity">Capacity</label><input id="vehicle-capacity" name="capacity" type="number" min="0" step="0.01" value="${Number(v.capacity || 0)}" /></div><div class="field"><label for="vehicle-unit">Capacity unit</label><input id="vehicle-unit" name="unit" list="vehicle-unit-options" maxlength="30" value="${esc(v.unit || 'Cube')}" /><datalist id="vehicle-unit-options">${['Cube','Metric ton','Trip'].map(unit => `<option value="${esc(unit)}"></option>`).join('')}</datalist></div><div class="field"><label for="vehicle-driver">Driver name</label><input id="vehicle-driver" name="driverName" maxlength="100" value="${esc(v.driver_name || '')}" /></div><div class="field"><label for="vehicle-phone">Driver phone</label><input id="vehicle-phone" name="driverPhone" maxlength="40" value="${esc(v.driver_phone || '')}" /></div></div>`, onSubmit: async form => { await api.saveVehicle({ ...modalFormData(form), id: row?.id }); closeModal(); toast(row ? 'Vehicle updated.' : 'Vehicle added.'); await renderPage(); } });
  }
  async function expenseForm(row = null) {
    const x = row || {};
    const categories = ['Fuel / diesel', 'Repairs & maintenance', 'Wages', 'Utilities', 'Transport', 'Supplies', 'Other'];
    showModal({ title: row ? 'Edit expense' : 'Record an expense', subtitle: 'Keep cash and bank outflows in the business record.', submitLabel: row ? 'Save expense' : 'Save expense', body: `<div class="form-grid"><div class="field"><label for="expense-category">Category <span class="required">*</span></label><select name="category" id="expense-category">${categories.map(cat => choice(cat, cat, x.category || categories[0])).join('')}</select></div><div class="field"><label for="expense-date">Date <span class="required">*</span></label><input name="date" id="expense-date" type="date" value="${esc(x.business_date || businessToday())}" required /></div><div class="field span-2"><label for="expense-description">Description <span class="required">*</span></label><input name="description" id="expense-description" maxlength="220" value="${esc(x.description || '')}" required placeholder="e.g. Diesel for excavator" /></div><div class="field"><label for="expense-amount">Amount (LKR) <span class="required">*</span></label><input name="amount" id="expense-amount" type="number" min="0.01" step="0.01" value="${x.amount_cents ? Number(x.amount_cents) / 100 : ''}" required /></div><div class="field"><label for="expense-method">Paid by</label><select name="method" id="expense-method">${['Cash','Bank transfer','Card','Cheque'].map(method => choice(method, method, x.method || 'Cash')).join('')}</select></div><div class="field span-2"><label for="expense-reference">Receipt / reference</label><input name="reference" id="expense-reference" maxlength="80" value="${esc(x.reference || '')}" /></div></div>`, onSubmit: async form => { await api.saveExpense({ ...modalFormData(form), id: row?.id }); closeModal(); toast(row ? 'Expense updated.' : 'Expense recorded.'); await renderPage(); } });
  }

  function receiptMarkup(invoice) {
    const s = state.settings;
    const lines = invoice.items.map(item => `<tr><td><strong>${esc(item.name_snapshot)}</strong><div class="table-secondary">${esc(item.sku_snapshot)}</div></td><td class="num">${qty(item.quantity)} ${esc(item.unit_snapshot)}</td><td class="num">${fmt(item.unit_price_cents)}</td><td class="num">${fmt(item.line_total_cents)}</td></tr>`).join('');
    const payments = invoice.payments.map(payment => {
      const available = payment.amount_cents - payment.reversed_cents;
      return `<div class="audit-item"><strong>${esc(payment.method)} · ${fmt(payment.amount_cents)}</strong><p>${dateTime(payment.created_at)}${payment.reference ? ` · ${esc(payment.reference)}` : ''}${payment.reversed_cents ? ` · reversed ${fmt(payment.reversed_cents)}` : ''}</p>${available > 0 && can('payments.reverse') && invoice.status !== 'VOID' ? `<button class="button button-danger button-sm" data-modal-action="reverse-payment" data-payment-id="${esc(payment.id)}" data-invoice-id="${esc(invoice.id)}" data-remaining="${available}">Refund / reverse remaining ${fmt(available)}</button>` : ''}</div>`;
    }).join('') || '<p class="report-disclaimer">No payment has been recorded.</p>';
    return `<div class="receipt"><div class="receipt-brand"><h2>${esc(s.businessName || 'Nimsara Construction')}</h2><p>${esc(s.address || '')}${s.address ? '<br />' : ''}${s.phone ? `Tel: ${esc(s.phone)}` : ''}${s.alternatePhone ? ` · ${esc(s.alternatePhone)}` : ''}</p></div><div class="receipt-title">Dispatch receipt</div><div class="receipt-meta"><div><span>Receipt</span><strong>${esc(invoice.invoice_no)}</strong></div><div><span>Date</span><strong>${dateText(invoice.business_date)}</strong></div><div><span>Customer</span><strong>${esc(invoice.customer_display || invoice.customer_name)}</strong></div><div><span>Vehicle</span><strong>${esc(invoice.vehicle_registration || '—')}</strong></div><div><span>Contact</span><strong>${esc(invoice.customer_phone_display || invoice.customer_phone || '—')}</strong></div><div><span>Status</span><strong>${esc(invoice.status)}</strong></div></div><table><thead><tr><th>Material</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead><tbody>${lines}</tbody></table><div class="receipt-total"><div class="total-row"><span>Subtotal</span><strong>${fmt(invoice.subtotal_cents)}</strong></div>${invoice.discount_cents ? `<div class="total-row"><span>Discount</span><strong>− ${fmt(invoice.discount_cents)}</strong></div>` : ''}${invoice.tax_cents ? `<div class="total-row"><span>Tax (${esc(invoice.tax_percent)}%)</span><strong>${fmt(invoice.tax_cents)}</strong></div>` : ''}<div class="total-row grand"><span>Total</span><strong>${fmt(invoice.total_cents)}</strong></div><div class="total-row"><span>Received</span><strong>${fmt(invoice.paid_cents)}</strong></div><div class="total-row"><span>Balance</span><strong>${fmt(invoice.total_cents - invoice.paid_cents)}</strong></div></div>${invoice.notes ? `<p class="report-disclaimer">Note: ${esc(invoice.notes)}</p>` : ''}<div class="receipt-footer">Thank you for your business.<br />Please retain this receipt for your records.</div>
      <div class="no-print" style="margin-top:18px"><h3 style="font-size:11px">Payment history</h3><div class="audit-list">${payments}</div></div></div>`;
  }
  async function showInvoiceDetail(invoiceId) {
    const invoice = await api.saleDetail({ id: invoiceId });
    state.currentInvoiceId = invoice.id;
    const actions = [{ key: 'print-receipt', label: 'Print receipt', icon: 'print', className: 'button-secondary' }];
    if (can('payments.write') && invoice.status !== 'VOID' && invoice.total_cents > invoice.paid_cents) actions.push({ key: 'collect-payment', label: 'Collect payment', icon: 'wallet', className: 'button-gold' });
    if (can('sales.void') && invoice.status !== 'VOID' && invoice.paid_cents === 0) actions.push({ key: 'void-invoice', label: 'Void dispatch', icon: 'trash', className: 'button-danger' });
    showModal({ title: invoice.invoice_no, subtitle: `${dateText(invoice.business_date)} · ${invoice.customer_display || invoice.customer_name}`, body: receiptMarkup(invoice), wide: true, actions });
  }
  async function showCustomerHistory(id) {
    const data = await api.customerHistory({ id });
    const rows = data.invoices.length ? data.invoices.map(row => `<tr><td><div class="table-primary">${esc(row.invoice_no)}</div><div class="table-secondary">${dateText(row.business_date)}</div></td><td class="num">${fmt(row.total_cents)}</td><td>${statusPill(row.status)}</td><td><button class="button button-secondary button-sm" data-modal-action="customer-invoice" data-id="${esc(row.id)}">Open</button></td></tr>`).join('') : `<tr><td colspan="4">${emptyState('No dispatch history', 'Completed dispatches for this customer will appear here.')}</td></tr>`;
    showModal({ title: data.customer.name, subtitle: `${data.customer.phone || 'No phone saved'} · customer dispatch history`, body: `<div class="notice" style="margin-bottom:12px">${esc(data.customer.address || 'No address saved')}${Number(data.customer.credit_limit_cents) ? ` · Credit limit ${fmt(data.customer.credit_limit_cents)}` : ''}</div><div class="content-card table-card"><div class="table-wrap"><table><thead><tr><th>Receipt</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>` , wide: true });
  }
  async function collectPayment(invoiceId) {
    const invoice = await api.saleDetail({ id: invoiceId });
    const due = invoice.total_cents - invoice.paid_cents;
    if (due <= 0) { toast('This dispatch has no balance to collect.'); return; }
    showModal({ title: 'Collect payment', subtitle: `${invoice.invoice_no} · Remaining ${fmt(due)}`, submitLabel: 'Record payment', body: `<div class="modal-alert">This saves a new payment against the dispatch. Reversals are recorded separately in the audit trail.</div><div class="form-grid"><div class="field"><label for="payment-amount">Amount received (LKR) <span class="required">*</span></label><input id="payment-amount" name="amount" type="number" min="0.01" step="0.01" max="${(due / 100).toFixed(2)}" value="${(due / 100).toFixed(2)}" required /></div><div class="field"><label for="payment-method">Payment method</label><select id="payment-method" name="method">${['Cash','Bank transfer','Card','Cheque'].map(method => choice(method, method, 'Cash')).join('')}</select></div><div class="field span-2"><label for="payment-reference">Reference</label><input id="payment-reference" name="reference" maxlength="80" placeholder="Optional bank or cheque reference" /></div></div>`, onSubmit: async form => { const saved = await api.collectPayment({ ...modalFormData(form), invoiceId }); closeModal(); toast('Payment recorded.'); await renderPage(); await showInvoiceDetail(saved.id); } });
  }
  async function reversePayment(paymentId, invoiceId, remaining) {
    const invoice = await api.saleDetail({ id: invoiceId });
    const payment = invoice.payments.find(row => row.id === paymentId);
    if (!payment) throw new Error('Payment not found.');
    const available = Math.min(Number(remaining || payment.amount_cents - payment.reversed_cents), payment.amount_cents - payment.reversed_cents);
    showModal({ title: 'Refund or reverse payment', subtitle: `${invoice.invoice_no} · Unreversed payment ${fmt(available)}`, submitLabel: 'Record reversal', body: `<div class="modal-alert">A reversal reduces the amount paid on this dispatch and appears as a cash outflow in reports. Enter the amount that was actually returned.</div><div class="form-grid"><div class="field"><label for="reverse-amount">Refund amount (LKR) <span class="required">*</span></label><input id="reverse-amount" name="amount" type="number" min="0.01" max="${(available / 100).toFixed(2)}" step="0.01" value="${(available / 100).toFixed(2)}" required /></div><div class="field"><label for="reverse-method">Refund method</label><select id="reverse-method" name="method">${['Cash','Bank transfer','Card','Cheque'].map(method => choice(method, method, payment.method)).join('')}</select></div><div class="field span-2"><label for="reverse-reason">Reason <span class="required">*</span></label><textarea id="reverse-reason" name="reason" maxlength="300" required placeholder="Why was this payment returned or reversed?"></textarea></div></div>`, onSubmit: async form => { const saved = await api.reversePayment({ ...modalFormData(form), paymentId }); closeModal(); toast('Payment reversal recorded.'); await renderPage(); await showInvoiceDetail(saved.id); } });
  }
  async function voidInvoice(invoiceId) {
    const invoice = await api.saleDetail({ id: invoiceId });
    if (invoice.paid_cents > 0) throw new Error('Record a payment reversal first.');
    showModal({ title: 'Void dispatch?', subtitle: `${invoice.invoice_no} · ${fmt(invoice.total_cents)}`, submitLabel: 'Void and return stock', body: `<div class="modal-alert">This marks the receipt as void and adds the invoiced quantity back into stock. It cannot be undone. Record a clear reason.</div><div class="field"><label for="void-reason">Reason <span class="required">*</span></label><textarea id="void-reason" name="reason" required maxlength="300" placeholder="e.g. Customer cancelled before collection"></textarea></div>`, onSubmit: async form => { await api.voidSale({ id: invoiceId, reason: modalFormData(form).reason }); closeModal(); toast('Dispatch voided and stock returned.'); await renderPage(); } });
  }

  async function archiveCustomer(id) {
    const row = (await api.customers()).find(item => item.id === id); if (!row) return;
    showModal({ title: 'Archive this customer?', subtitle: row.name, submitLabel: 'Archive customer', body: `<div class="modal-alert">The customer will be hidden from new dispatches. Existing receipts and balances remain in the records.</div><div class="notice">Current balance: ${fmt(row.balance_cents)} · ${row.trip_count} recorded dispatch${row.trip_count === 1 ? '' : 'es'}.</div>`, onSubmit: async () => { await api.deleteCustomer({ id }); closeModal(); toast('Customer archived.'); await renderPage(); } });
  }
  async function archiveProduct(id) {
    const row = (await api.products()).find(item => item.id === id); if (!row) return;
    showModal({ title: 'Archive material?', subtitle: row.name, submitLabel: 'Archive material', body: `<div class="modal-alert">This hides the material from future dispatches. Existing receipts and stock movements remain in the records.</div><div class="notice">Current stock: ${qty(row.on_hand)} ${esc(row.unit)}.</div>`, onSubmit: async () => { await api.deleteProduct({ id }); closeModal(); toast('Material archived.'); await renderPage(); } });
  }
  async function archiveVehicle(id) {
    const row = (await api.vehicles()).find(item => item.id === id); if (!row) return;
    showModal({ title: 'Archive vehicle?', subtitle: row.registration, submitLabel: 'Archive vehicle', body: `<div class="modal-alert">This vehicle will be hidden from future dispatch forms. Historic tickets keep their registration snapshot.</div>`, onSubmit: async () => { await api.deleteVehicle({ id }); closeModal(); toast('Vehicle archived.'); await renderPage(); } });
  }
  async function deleteExpense(id) {
    const rows = await api.expenses({}); const row = rows.find(item => item.id === id); if (!row) return;
    showModal({ title: 'Delete expense?', subtitle: `${row.category} · ${fmt(row.amount_cents)}`, submitLabel: 'Delete expense', body: `<div class="modal-alert">This removes the expense from the report. The deletion reason is added to the audit trail.</div><div class="field"><label for="expense-delete-reason">Reason <span class="required">*</span></label><textarea name="reason" id="expense-delete-reason" required maxlength="300" placeholder="Reason for removing this entry"></textarea></div>`, onSubmit: async form => { await api.deleteExpense({ id, reason: modalFormData(form).reason }); closeModal(); toast('Expense deleted.'); await renderPage(); } });
  }

  async function movementsModal() {
    const rows = await api.movements();
    const body = rows.length ? rows.map(row => `<tr><td><div class="table-primary">${esc(row.product_name)}</div><div class="table-secondary">${esc(row.sku)}</div></td><td>${statusPill(row.movement_type)}</td><td class="num">${Number(row.quantity_delta) > 0 ? '+' : ''}${qty(row.quantity_delta)} ${esc(row.unit_snapshot)}</td><td><div class="table-primary">${esc(row.notes || row.reference || '—')}</div><div class="table-secondary">${dateTime(row.created_at)} · ${esc(row.created_by)}</div></td></tr>`).join('') : `<tr><td colspan="4">${emptyState('No stock movements recorded', 'Production and sales will create the first entries.')}</td></tr>`;
    showModal({ title: 'Stock movement history', subtitle: 'Append-only history of stock additions and deductions.', body: `<div class="content-card table-card"><div class="table-wrap"><table><thead><tr><th>Material</th><th>Movement</th><th class="num">Quantity</th><th>Reason & time</th></tr></thead><tbody>${body}</tbody></table></div></div>`, wide: true });
  }
  async function userForm() {
    showModal({ title: 'Add staff account', subtitle: 'Give each staff member their own sign-in and role.', submitLabel: 'Create staff account', body: `<div class="modal-alert">Share the temporary password privately. The staff member should change it after their first sign-in.</div><div class="form-grid"><div class="field"><label for="staff-name">Staff name <span class="required">*</span></label><input id="staff-name" name="name" required maxlength="100" /></div><div class="field"><label for="staff-username">Username <span class="required">*</span></label><input id="staff-username" name="username" required minlength="3" maxlength="40" autocomplete="off" /></div><div class="field"><label for="staff-role">Role</label><select id="staff-role" name="role"><option value="developer">Developer (full access)</option><option value="cashier">Cashier</option><option value="dispatcher">Dispatcher</option><option value="manager">Manager</option></select></div><div class="field"><label for="staff-password">Temporary password <span class="required">*</span></label><input id="staff-password" name="password" type="password" required minlength="8" maxlength="200" autocomplete="new-password" /></div></div><div class="notice" style="margin-top:14px"><strong>Cashier:</strong> customers, dispatches, payments.<br /><strong>Dispatcher:</strong> dispatches, stock and fleet records.<br /><strong>Developer:</strong> Full access to all records, staff, settings and backups.<br /><strong>Manager:</strong> Full daily operations, prices, reports and expenses. Owner and Developer settings and staff accounts stay restricted.</div>`, onSubmit: async form => { await api.createUser(modalFormData(form)); closeModal(); toast('Staff account created.'); await renderPage(); } });
  }
  async function toggleUser(userId, active) {
    showModal({ title: active ? 'Disable staff account?' : 'Enable staff account?', subtitle: 'Staff access', submitLabel: active ? 'Disable account' : 'Enable account', body: `<div class="modal-alert">${active ? 'The account will no longer be able to sign in. Existing records remain attributed to this person.' : 'The account will be able to sign in again with its existing password.'}</div>`, onSubmit: async () => { await api.toggleUser({ id: userId }); closeModal(); toast(active ? 'Staff account disabled.' : 'Staff account enabled.'); await renderPage(); } });
  }
  async function passwordForm() {
    showModal({ title: 'Change my password', subtitle: 'Your new password is securely hashed on this computer.', submitLabel: 'Change password', body: `<div class="form-grid"><div class="field span-2"><label for="password-current">Current password <span class="required">*</span></label><input id="password-current" name="currentPassword" type="password" autocomplete="current-password" required /></div><div class="field"><label for="password-new">New password <span class="required">*</span></label><input id="password-new" name="newPassword" type="password" autocomplete="new-password" minlength="8" required /></div><div class="field"><label for="password-confirm">Confirm new password <span class="required">*</span></label><input id="password-confirm" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required /></div></div>`, onSubmit: async form => { const d = modalFormData(form); if (d.newPassword !== d.confirmPassword) throw new Error('The new passwords do not match.'); await api.changePassword(d); closeModal(); toast('Password changed.'); } });
  }
  function accountMenu() {
    showModal({ title: state.user.name, subtitle: `${state.user.username} · ${state.user.roleName}`, body: `<div class="quick-list"><button class="quick-row" data-modal-action="change-password"><span class="icon-box">${svg('lock')}</span><span><strong>Change my password</strong><span>Update your sign-in details</span></span>${svg('chevron')}</button><button class="quick-row" data-modal-action="logout"><span class="icon-box">${svg('user')}</span><span><strong>Sign out</strong><span>Close your session on this computer</span></span>${svg('chevron')}</button></div>` });
  }
  async function backupCreate() {
    const result = await api.createBackup();
    if (!result.canceled) toast('Encrypted backup saved.');
    await renderPage();
  }
  async function backupRestoreConfirm() {
    showModal({ title: 'Restore a backup?', subtitle: 'Choose a Nimsara encrypted backup file from this Windows account.', submitLabel: 'Choose backup file', body: `<div class="modal-alert">Restore replaces the current database with the selected backup, including staff accounts, settings, customers and dispatches. The current database is copied first for recovery.</div><p class="helper-text">Backups are encrypted for the Windows user account on this computer. A backup from another Windows account may not open.</p>`, onSubmit: async () => { closeModal(); const result = await api.restoreBackup(); if (!result.canceled) toast('Database restored. Sign in with an account from the backup.'); } });
  }
  async function saveRetention() {
    const value = document.getElementById('setting-retention')?.value;
    if (!value) return;
    const next = await api.saveSettings({ backupRetention: value });
    state.settings = next; toast('Backup retention updated.'); await renderPage();
  }
  async function exportCsv(kind) {
    const report = state.report;
    if (!report) throw new Error('Load the report before exporting.');
    let header; let rows;
    if (kind === 'products') {
      header = ['Product code','Product','Unit','Quantity sold','Sales LKR'];
      rows = report.products.map(row => [row.sku,row.name,row.unit,row.quantity,(row.sales_cents/100).toFixed(2)]);
    } else if (kind === 'stock') {
      header = ['Product code','Product','Unit','Stock on hand','Low stock alert','Unit price LKR'];
      rows = report.stock.map(row => [row.sku,row.name,row.unit,row.on_hand,row.reorder_level,(row.price_cents/100).toFixed(2)]);
    } else {
      header = ['Business date','Dispatches','Sales LKR','Collections LKR','Refunds LKR','Expenses LKR','Outstanding LKR'];
      const dates = report.daily;
      rows = dates.map(row => [row.business_date,row.trips,(row.sales_cents/100).toFixed(2),(row.collections_cents/100).toFixed(2),(row.refunds_cents/100).toFixed(2),(row.expenses_cents/100).toFixed(2),'']);
      rows.push(['Period total',report.sales.trips,(report.sales.total/100).toFixed(2),(report.collectionsCents/100).toFixed(2),(report.refundsCents/100).toFixed(2),(report.expensesCents/100).toFixed(2),(report.dueCents/100).toFixed(2)]);
    }
    const result = await api.exportReport({ header, rows });
    if (!result.canceled) toast(`CSV report saved to ${result.filePath}`);
  }

  async function onAction(action, target) {
    const id = target.dataset.id;
    switch (action) {
      case 'account-menu': accountMenu(); break;
      case 'customer-add': await customerForm(); break;
      case 'customer-edit': { const row = (await api.customers()).find(c => c.id === id); if (row) await customerForm(row); break; }
      case 'customer-history': await showCustomerHistory(id); break;
      case 'customer-archive': await archiveCustomer(id); break;
      case 'product-add': await productForm(); break;
      case 'product-edit': { const row = (await api.products()).find(p => p.id === id); if (row) await productForm(row); break; }
      case 'product-archive': await archiveProduct(id); break;
      case 'stock-move': await stockMoveForm(target.dataset.type || 'PRODUCTION'); break;
      case 'stock-all': await movementsModal(); break;
      case 'vehicle-add': await vehicleForm(); break;
      case 'vehicle-edit': { const row = (await api.vehicles()).find(v => v.id === id); if (row) await vehicleForm(row); break; }
      case 'vehicle-archive': await archiveVehicle(id); break;
      case 'expense-add': await expenseForm(); break;
      case 'expense-edit': { const rows = await api.expenses({}); const row = rows.find(v => v.id === id); if (row) await expenseForm(row); break; }
      case 'expense-delete': await deleteExpense(id); break;
      case 'expense-filter': state.expenseStart = document.getElementById('expense-from')?.value; state.expenseEnd = document.getElementById('expense-to')?.value; await renderPage(); break;
      case 'invoice-detail': await showInvoiceDetail(id); break;
      case 'report-filter': state.reportStart = document.getElementById('report-from')?.value; state.reportEnd = document.getElementById('report-to')?.value; await renderPage(); break;
      case 'report-export-sales': await exportCsv('sales'); break;
      case 'report-export-products': await exportCsv('products'); break;
      case 'report-export-stock': await exportCsv('stock'); break;
      case 'user-add': await userForm(); break;
      case 'user-toggle': await toggleUser(id, target.dataset.active === '1' || target.dataset.active === 'true'); break;
      case 'password-change': await passwordForm(); break;
      case 'data-folder': await api.openDataFolder(); break;
      case 'backup-create': await backupCreate(); break;
      case 'backup-restore': await backupRestoreConfirm(); break;
      case 'save-retention': await saveRetention(); break;
      default: break;
    }
  }

  async function appClick(event) {
    const target = event.target.closest('button, a, input[type="button"]'); if (!target) return;
    if (target.matches('[data-page]')) { navigate(target.dataset.page); return; }
    if (target.matches('[data-quick]')) {
      const action = target.dataset.quick;
      if (action === 'dispatch') navigate('dispatch');
      else if (action === 'stock') await stockMoveForm('PRODUCTION');
      else if (action === 'customers') await customerForm();
      return;
    }
    if (target.matches('[data-add-product]')) {
      const product = state.products?.find(row => row.id === target.dataset.addProduct);
      if (!product || product.price_cents <= 0) { toast('Set a sale price for this material first.', 'error'); return; }
      const existing = state.cart.find(row => row.id === product.id);
      if (existing) existing.quantity = Math.min(product.on_hand, Number(existing.quantity) + 1);
      else state.cart.push({ id: product.id, sku: product.sku, name: product.name, unit: product.unit, unitPrice: product.price_cents / 100, quantity: Math.min(1, Number(product.on_hand)), on_hand: product.on_hand });
      renderCart(); return;
    }
    if (target.matches('[data-remove-cart]')) { state.cart.splice(Number(target.dataset.removeCart), 1); renderCart(); return; }
    if (target.matches('[data-action]')) {
      try { await onAction(target.dataset.action, target); } catch (error) { failure(error); }
    }
  }
  async function appSubmit(event) {
    const form = event.target;
    if (form.id === 'auth-form') return;
    if (form.id === 'dispatch-form') {
      event.preventDefault();
      const button = form.querySelector('[type="submit"]'); button.disabled = true;
      try {
        const data = modalFormData(form);
        if (!state.cart.length) throw new Error('Add at least one material.');
        const detail = await api.createSale({ ...data, items: state.cart.map(item => ({ productId: item.id, quantity: item.quantity, unitPrice: item.unitPrice })) });
        state.cart = []; state.paymentTouched = false; toast(`Dispatch ${detail.invoice_no} saved.`); navigate('sales'); await showInvoiceDetail(detail.id);
      } catch (error) { failure(error); button.disabled = false; }
      return;
    }
    if (form.id === 'settings-form') {
      event.preventDefault();
      try { state.settings = await api.saveSettings(modalFormData(form)); toast('Business settings saved.'); await renderPage(); } catch (error) { failure(error); }
    }
  }
  function appInput(event) {
    const target = event.target;
    if (target.id === 'dispatch-discount') { renderCart(); return; }
    if (target.id === 'dispatch-paid') { state.paymentTouched = true; return; }
  }
  async function appChange(event) {
    const target = event.target;
    if (target.matches('[data-cart-qty]')) {
      const item = state.cart[Number(target.dataset.cartQty)];
      if (!item) return;
      const value = Number(target.value);
      if (!Number.isFinite(value) || value <= 0) { toast('Enter a positive quantity.', 'error'); renderCart(); return; }
      item.quantity = Math.min(item.on_hand, value); renderCart(); return;
    }
    if (target.matches('[data-cart-price]')) {
      const item = state.cart[Number(target.dataset.cartPrice)];
      if (!item) return;
      const value = Number(target.value);
      if (!Number.isFinite(value) || value <= 0) { toast('Enter a positive sale price.', 'error'); renderCart(); return; }
      item.unitPrice = value; renderCart(); return;
    }
  }
  async function appKeydown(event) {
    if (event.key !== 'Enter') return;
    const target = event.target;
    if (target.id === 'global-search') {
      event.preventDefault(); state.search = target.value.trim(); navigate('search');
    } else if (target.matches('[data-local-search]')) {
      event.preventDefault(); state.search = target.value.trim(); await renderPage();
    }
  }
  async function modalClick(event) {
    if (event.target.matches('[data-modal-backdrop]') || event.target.closest('[data-modal-close]')) { closeModal(); return; }
    const target = event.target.closest('[data-modal-action]'); if (!target) return;
    const key = target.dataset.modalAction;
    try {
      switch (key) {
        case 'print-receipt': window.print(); break;
        case 'collect-payment': { const id = state.currentInvoiceId; closeModal(); await collectPayment(id); break; }
        case 'void-invoice': { const id = state.currentInvoiceId; closeModal(); await voidInvoice(id); break; }
        case 'reverse-payment': { const paymentId = target.dataset.paymentId; const invoiceId = target.dataset.invoiceId; const remaining = target.dataset.remaining; closeModal(); await reversePayment(paymentId, invoiceId, remaining); break; }
        case 'customer-invoice': { const id = target.dataset.id; await showInvoiceDetail(id); break; }
        case 'change-password': closeModal(); await passwordForm(); break;
        case 'logout': closeModal(); await api.logout(); state.user = null; state.cart = []; renderAuth(false); break;
        default: break;
      }
    } catch (error) { failure(error); }
  }
  async function modalSubmit(event) {
    if (event.target.id !== 'modal-form' || !state.modal?.onSubmit) return;
    event.preventDefault();
    const form = event.target; const button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = 'Saving…'; }
    try { await state.modal.onSubmit(form); }
    catch (error) { failure(error); if (button && state.modal) { button.disabled = false; button.textContent = state.modal.submitLabel || 'Save'; } }
  }
  function installEvents() {
    app.addEventListener('click', event => { appClick(event).catch(failure); });
    app.addEventListener('submit', event => { appSubmit(event).catch(failure); });
    app.addEventListener('input', appInput);
    app.addEventListener('change', event => { appChange(event).catch(failure); });
    app.addEventListener('keydown', event => { appKeydown(event).catch(failure); });
    modalRoot.addEventListener('click', event => { modalClick(event).catch(failure); });
    modalRoot.addEventListener('submit', event => { modalSubmit(event).catch(failure); });
    api.onRestored(() => { closeModal(); state.user = null; state.cart = []; start().catch(failure); });
  }
  document.addEventListener('DOMContentLoaded', () => { installEvents(); start(); });
})();
