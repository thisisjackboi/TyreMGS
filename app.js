// app.js — Router, Auth, App Shell

import { initDB, UserDB, OutletDB } from './db.js';
import { renderNav, bindNavEvents } from './components/nav.js';
import { renderOutletPage, bindOutletEvents } from './pages/outlet.js';
import { renderInventoryPage, bindInventoryEvents } from './pages/inventory.js';
import { renderCAPage, bindCAEvents } from './pages/ca.js';
import { renderAdminPage, bindAdminEvents } from './pages/admin.js';

// ─── State ────────────────────────────────────────────────────────────────────
let currentUser = null;

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initDB();
  // Check for existing session
  const saved = sessionStorage.getItem('kt_session');
  if (saved) {
    try {
      const user = JSON.parse(saved);
      const freshUser = UserDB.getById(user.id);
      if (freshUser && freshUser.active !== false) {
        loginSuccess(freshUser);
        return;
      }
    } catch {}
  }
  showLogin();
});

// ─── Login ────────────────────────────────────────────────────────────────────
function showLogin() {
  document.getElementById('login-page').style.display = 'flex';
  document.getElementById('app').classList.remove('visible');

  const form = document.getElementById('login-form');
  const errEl = document.getElementById('login-error');
  const emailIn = document.getElementById('login-email');
  const passIn  = document.getElementById('login-password');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errEl.classList.remove('show');

    const email = emailIn.value.trim();
    const pass  = passIn.value;

    if (!email || !pass) {
      errEl.textContent = 'Please enter both email and password.';
      errEl.classList.add('show');
      return;
    }

    const user = UserDB.authenticate(email, pass);
    if (!user) {
      errEl.textContent = 'Invalid email or password. Please try again.';
      errEl.classList.add('show');
      passIn.value = '';
      passIn.focus();
      return;
    }

    sessionStorage.setItem('kt_session', JSON.stringify(user));
    loginSuccess(user);
  });

  // Demo credential fill buttons
  document.querySelectorAll('.demo-fill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      emailIn.value = btn.dataset.email;
      passIn.value  = btn.dataset.pass;
      emailIn.dispatchEvent(new Event('input'));
    });
  });
}

function loginSuccess(user) {
  currentUser = user;
  document.getElementById('login-page').style.display = 'none';
  loadApp(user);
}

// ─── App Shell ────────────────────────────────────────────────────────────────
function loadApp(user) {
  const app = document.getElementById('app');
  app.classList.add('visible');

  const outlet = OutletDB.getById(user.outletIds?.[0]);
  const outletName = outlet?.name || '';

  // Determine default tab per role
  const defaultTab = {
    admin: 'overview',
    outlet_manager: 'overview',
    inventory_manager: 'overview',
    ca: 'overview',
  }[user.role] || 'overview';

  // Render nav
  const { sidebarHTML, topbarHTML } = renderNav(user, outletName, navigateTo, defaultTab);

  app.innerHTML = `
    ${sidebarHTML}
    <div class="main-content" id="main-content">
      ${topbarHTML}
      <div id="page-root"></div>
    </div>
  `;

  // Bind nav
  bindNavEvents(navigateTo, logout);

  // Load initial page
  navigateTo(defaultTab);
}

function navigateTo(tab) {
  renderPage(tab);
}

function renderPage(tab) {
  const root = document.getElementById('page-root');
  if (!root || !currentUser) return;

  const role = currentUser.role;

  if (role === 'outlet_manager') {
    root.innerHTML = renderOutletPage(currentUser);
    bindOutletEvents(currentUser);
    // If tab maps to outlet sub-tab
    const tabMap = {
      'overview': 'tab-overview',
      'new-sale': 'tab-new-sale',
      'sales': 'tab-sales',
      'stock': 'tab-stock',
    };
    if (tabMap[tab] && tab !== 'overview') {
      setTimeout(() => {
        document.querySelector(`.tab-btn[data-tab-target="${tabMap[tab]}"]`)?.click();
      }, 0);
    }
  } else if (role === 'inventory_manager') {
    root.innerHTML = renderInventoryPage(currentUser);
    bindInventoryEvents(currentUser);
    const tabMap = {
      'overview': 'inv-tab-overview',
      'stock': 'inv-tab-stock',
      'add-stock': 'inv-tab-stock',
      'transfer': 'inv-tab-stock',
      'log': 'inv-tab-log',
    };
    if (tabMap[tab] && tab !== 'overview') {
      setTimeout(() => {
        document.querySelector(`.tab-btn[data-tab-target="${tabMap[tab]}"]`)?.click();
      }, 0);
    }
  } else if (role === 'ca') {
    root.innerHTML = renderCAPage(currentUser);
    bindCAEvents(currentUser);
  } else if (role === 'admin') {
    root.innerHTML = renderAdminPage(currentUser);
    bindAdminEvents(currentUser);
    const tabMap = {
      'overview': 'admin-tab-overview',
      'outlets': 'admin-tab-outlets',
      'users': 'admin-tab-users',
    };
    if (tabMap[tab] && tab !== 'overview') {
      setTimeout(() => {
        document.querySelector(`.tab-btn[data-tab-target="${tabMap[tab]}"]`)?.click();
      }, 0);
    }
  } else {
    root.innerHTML = `<div class="page-content"><div class="alert alert-danger">Unknown role. Please contact administrator.</div></div>`;
  }
}

function logout() {
  sessionStorage.removeItem('kt_session');
  currentUser = null;
  const app = document.getElementById('app');
  app.classList.remove('visible');
  app.innerHTML = '';
  const form = document.getElementById('login-form');
  form?.reset();
  document.getElementById('login-page').style.display = 'flex';
  // Re-bind login (form listener was removed from DOM)
  showLogin();
}
