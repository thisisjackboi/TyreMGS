// pages/admin.js — Admin Dashboard

import { OutletDB, UserDB, formatDate } from '../db.js';
import { toast, bindModalClose, openModal, closeModal, confirm } from '../components/modals.js';
import { ICONS } from '../components/nav.js';

let currentUser = null;

const ROLE_LABELS = {
  admin: 'Administrator',
  outlet_manager: 'Outlet Manager',
  inventory_manager: 'Inventory Manager',
  ca: 'CA',
};

const ROLE_BADGE = {
  admin: 'role-admin',
  outlet_manager: 'role-outlet',
  inventory_manager: 'role-inventory',
  ca: 'role-ca',
};

export function renderAdminPage(user) {
  currentUser = user;
  const outlets = OutletDB.getAll();
  const users = UserDB.getAll();

  return `
    <div class="page-content">
      <div class="page-header">
        <div class="page-title">Administration</div>
        <div class="page-subtitle">Manage outlets and user accounts</div>
      </div>
      <div class="tabs">
        <button class="tab-btn active" data-tab-target="admin-tab-overview">Overview</button>
        <button class="tab-btn" data-tab-target="admin-tab-outlets">Outlets</button>
        <button class="tab-btn" data-tab-target="admin-tab-users">Users</button>
      </div>
      <div class="tab-pane active" id="admin-tab-overview">${renderAdminOverview(outlets, users)}</div>
      <div class="tab-pane" id="admin-tab-outlets">${renderOutletsTab(outlets)}</div>
      <div class="tab-pane" id="admin-tab-users">${renderUsersTab(users, outlets)}</div>
    </div>
    ${renderOutletModal(null)}
    ${renderUserModal(null, outlets)}
  `;
}

function renderAdminOverview(outlets, users) {
  const activeUsers = users.filter(u => u.active !== false);
  return `
    <div class="stat-grid">
      <div class="stat-card accent">
        <div class="stat-label">Total Outlets</div>
        <div class="stat-value">${outlets.length}</div>
        <div class="stat-sub">Active locations</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Users</div>
        <div class="stat-value">${activeUsers.length}</div>
        <div class="stat-sub">${users.length - activeUsers.length} inactive</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Outlet Managers</div>
        <div class="stat-value">${users.filter(u => u.role === 'outlet_manager' && u.active !== false).length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Inventory Managers</div>
        <div class="stat-value">${users.filter(u => u.role === 'inventory_manager' && u.active !== false).length}</div>
      </div>
    </div>

    <div class="col-grid-2">
      <div class="card">
        <div class="card-header">
          <div class="card-title">Outlets</div>
          <button class="btn btn-primary btn-sm" id="add-outlet-btn-ov">${ICONS.plus} Add Outlet</button>
        </div>
        <div class="card-body no-pad">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Address</th><th>Phone</th></tr></thead>
              <tbody>
                ${outlets.map(o => `
                  <tr>
                    <td class="text-bold">${o.name}</td>
                    <td class="text-muted">${o.address}</td>
                    <td>${o.phone}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Users</div>
          <button class="btn btn-primary btn-sm" id="add-user-btn-ov">${ICONS.plus} Add User</button>
        </div>
        <div class="card-body no-pad">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead>
              <tbody>
                ${users.map(u => `
                  <tr>
                    <td class="text-bold">${u.name}</td>
                    <td><span class="badge ${ROLE_BADGE[u.role] || 'badge-neutral'}">${ROLE_LABELS[u.role] || u.role}</span></td>
                    <td>${u.active !== false
                      ? `<span class="badge badge-success">Active</span>`
                      : `<span class="badge badge-danger">Inactive</span>`}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderOutletsTab(outlets) {
  const rows = outlets.map(o => `
    <tr>
      <td class="text-bold">${o.name}</td>
      <td>${o.address}</td>
      <td>${o.phone}</td>
      <td>
        <div class="flex-center gap-1">
          <button class="btn btn-ghost btn-sm edit-outlet-btn" data-id="${o.id}" title="Edit">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="13" height="13"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/></svg>
            Edit
          </button>
          <button class="btn btn-sm delete-outlet-btn" style="color:var(--color-danger);border:1px solid var(--color-border);" data-id="${o.id}" title="Delete">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="13" height="13"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');

  return `
    <div class="toolbar">
      <div class="toolbar-left"></div>
      <div class="toolbar-right">
        <button class="btn btn-primary" id="add-outlet-btn">${ICONS.plus} Add Outlet</button>
      </div>
    </div>
    <div class="card">
      <div class="card-body no-pad">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Outlet Name</th><th>Address</th><th>Phone</th><th>Actions</th></tr></thead>
            <tbody id="outlets-tbody">${rows}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderUsersTab(users, outlets) {
  const outletMap = Object.fromEntries(outlets.map(o => [o.id, o]));
  const rows = users.map(u => {
    const assignedOutlets = (u.outletIds || []).map(id => outletMap[id]?.name).filter(Boolean).join(', ') || '—';
    return `
      <tr class="${u.active === false ? 'text-muted' : ''}">
        <td class="text-bold">${u.name}</td>
        <td>${u.email}</td>
        <td><span class="badge ${ROLE_BADGE[u.role] || 'badge-neutral'}">${ROLE_LABELS[u.role] || u.role}</span></td>
        <td>${assignedOutlets}</td>
        <td>${u.active !== false
          ? `<span class="badge badge-success">Active</span>`
          : `<span class="badge badge-danger">Inactive</span>`}</td>
        <td>
          <div class="flex-center gap-1">
            <button class="btn btn-ghost btn-sm edit-user-btn" data-id="${u.id}">Edit</button>
            <button class="btn btn-ghost btn-sm toggle-user-btn" data-id="${u.id}" data-active="${u.active !== false}">
              ${u.active !== false ? 'Deactivate' : 'Activate'}
            </button>
            ${u.id !== currentUser.id
              ? `<button class="btn btn-sm delete-user-btn" style="color:var(--color-danger);border:1px solid var(--color-border);" data-id="${u.id}">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="13" height="13"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                </button>`
              : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div class="toolbar">
      <div class="toolbar-left"></div>
      <div class="toolbar-right">
        <button class="btn btn-primary" id="add-user-btn">${ICONS.plus} Add User</button>
      </div>
    </div>
    <div class="card">
      <div class="card-body no-pad">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Outlets</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="users-tbody">${rows}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderOutletModal(outlet) {
  return `
    <div class="modal-backdrop" id="outlet-modal">
      <div class="modal modal-sm">
        <div class="modal-header">
          <span class="modal-title" id="outlet-modal-title">${outlet ? 'Edit Outlet' : 'Add Outlet'}</span>
          <button class="modal-close btn-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <input type="hidden" id="outlet-modal-id">
          <div class="form-group">
            <label class="form-label" for="om-name">Outlet Name <span class="required">*</span></label>
            <input type="text" id="om-name" class="form-control" placeholder="e.g. Guwahati Main">
          </div>
          <div class="form-group">
            <label class="form-label" for="om-address">Address</label>
            <input type="text" id="om-address" class="form-control" placeholder="Street, City, Pincode">
          </div>
          <div class="form-group">
            <label class="form-label" for="om-phone">Phone</label>
            <input type="tel" id="om-phone" class="form-control" placeholder="10-digit mobile">
          </div>
          <div id="outlet-modal-error" class="alert alert-danger hidden"></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" data-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="outlet-modal-save">Save</button>
        </div>
      </div>
    </div>
  `;
}

function renderUserModal(user, outlets) {
  const outletCheckboxes = outlets.map(o => `
    <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.85rem;margin-bottom:0.4rem;cursor:pointer;">
      <input type="checkbox" class="user-outlet-cb" value="${o.id}"> ${o.name}
    </label>
  `).join('');

  return `
    <div class="modal-backdrop" id="user-modal">
      <div class="modal modal-md">
        <div class="modal-header">
          <span class="modal-title" id="user-modal-title">Add User</span>
          <button class="modal-close btn-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <input type="hidden" id="user-modal-id">
          <div class="form-grid form-grid-2">
            <div class="form-group">
              <label class="form-label" for="um-name">Full Name <span class="required">*</span></label>
              <input type="text" id="um-name" class="form-control" placeholder="Full name">
            </div>
            <div class="form-group">
              <label class="form-label" for="um-email">Email <span class="required">*</span></label>
              <input type="email" id="um-email" class="form-control" placeholder="user@example.com">
            </div>
          </div>
          <div class="form-grid form-grid-2">
            <div class="form-group">
              <label class="form-label" for="um-role">Role <span class="required">*</span></label>
              <select id="um-role" class="form-control">
                <option value="">Select role…</option>
                <option value="admin">Administrator</option>
                <option value="outlet_manager">Outlet Manager</option>
                <option value="inventory_manager">Inventory Manager</option>
                <option value="ca">CA</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="um-password">Password <span class="required">*</span></label>
              <input type="password" id="um-password" class="form-control" placeholder="Min 6 characters">
              <div class="form-hint" id="um-pw-hint">Leave blank to keep current password (when editing)</div>
            </div>
          </div>
          <div class="form-group" id="um-outlets-group">
            <label class="form-label">Assigned Outlets</label>
            <div style="padding:0.75rem;border:1px solid var(--color-border);border-radius:var(--radius-sm);max-height:160px;overflow-y:auto;">
              ${outletCheckboxes}
            </div>
            <div class="form-hint">Select outlets this user has access to. Required for Outlet Manager role.</div>
          </div>
          <div id="user-modal-error" class="alert alert-danger hidden"></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" data-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="user-modal-save">Save User</button>
        </div>
      </div>
    </div>
  `;
}

export function bindAdminEvents(user) {
  currentUser = user;
  const outlets = OutletDB.getAll();
  bindModalClose();
  bindTabSwitching();
  bindOutletEvents(outlets);
  bindUserEvents(outlets);
}

function bindTabSwitching() {
  document.querySelectorAll('.tab-btn[data-tab-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tabTarget)?.classList.add('active');
    });
  });
}

// ─── Outlet CRUD ──────────────────────────────────────────────────────────────
function bindOutletEvents(outlets) {
  function openAdd() {
    document.getElementById('outlet-modal-title').textContent = 'Add Outlet';
    document.getElementById('outlet-modal-id').value = '';
    document.getElementById('om-name').value = '';
    document.getElementById('om-address').value = '';
    document.getElementById('om-phone').value = '';
    document.getElementById('outlet-modal-error').classList.add('hidden');
    openModal('outlet-modal');
  }

  ['add-outlet-btn', 'add-outlet-btn-ov'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', openAdd);
  });

  document.getElementById('outlet-modal-save')?.addEventListener('click', () => {
    const id   = document.getElementById('outlet-modal-id').value;
    const name = document.getElementById('om-name').value.trim();
    const addr = document.getElementById('om-address').value.trim();
    const ph   = document.getElementById('om-phone').value.trim();
    const errEl = document.getElementById('outlet-modal-error');
    errEl.classList.add('hidden');

    if (!name) { errEl.textContent = 'Outlet name is required.'; errEl.classList.remove('hidden'); return; }

    if (id) { OutletDB.update(id, { name, address: addr, phone: ph }); toast('Outlet updated.', 'success'); }
    else    { OutletDB.add({ name, address: addr, phone: ph }); toast('Outlet added.', 'success'); }

    closeModal('outlet-modal');
    refreshOutlets();
  });

  bindOutletTableEvents(outlets);
}

function bindOutletTableEvents(outlets) {
  document.querySelectorAll('.edit-outlet-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const o = OutletDB.getById(btn.dataset.id);
      if (!o) return;
      document.getElementById('outlet-modal-title').textContent = 'Edit Outlet';
      document.getElementById('outlet-modal-id').value = o.id;
      document.getElementById('om-name').value = o.name;
      document.getElementById('om-address').value = o.address;
      document.getElementById('om-phone').value = o.phone;
      document.getElementById('outlet-modal-error').classList.add('hidden');
      openModal('outlet-modal');
    });
  });

  document.querySelectorAll('.delete-outlet-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const ok = await confirm('Delete this outlet? All associated inventory data will be affected.', 'Delete Outlet');
      if (ok) {
        OutletDB.delete(btn.dataset.id);
        toast('Outlet deleted.', 'success');
        refreshOutlets();
      }
    });
  });
}

function refreshOutlets() {
  const outlets = OutletDB.getAll();
  const users   = UserDB.getAll();
  const outletsTab  = document.getElementById('admin-tab-outlets');
  const overviewTab = document.getElementById('admin-tab-overview');
  if (outletsTab?.classList.contains('active'))  outletsTab.innerHTML  = renderOutletsTab(outlets);
  if (overviewTab?.classList.contains('active')) overviewTab.innerHTML = renderAdminOverview(outlets, users);
  bindOutletTableEvents(outlets);
  ['add-outlet-btn', 'add-outlet-btn-ov'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', () => bindOutletEvents(outlets));
  });
}

// ─── User CRUD ────────────────────────────────────────────────────────────────
function bindUserEvents(outlets) {
  function openAddUser() {
    document.getElementById('user-modal-title').textContent = 'Add User';
    document.getElementById('user-modal-id').value = '';
    document.getElementById('um-name').value = '';
    document.getElementById('um-email').value = '';
    document.getElementById('um-role').value = '';
    document.getElementById('um-password').value = '';
    document.getElementById('um-pw-hint').textContent = 'Minimum 6 characters';
    document.querySelectorAll('.user-outlet-cb').forEach(cb => cb.checked = false);
    document.getElementById('user-modal-error').classList.add('hidden');
    openModal('user-modal');
  }

  ['add-user-btn', 'add-user-btn-ov'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', openAddUser);
  });

  document.getElementById('user-modal-save')?.addEventListener('click', () => {
    const id       = document.getElementById('user-modal-id').value;
    const name     = document.getElementById('um-name').value.trim();
    const email    = document.getElementById('um-email').value.trim().toLowerCase();
    const role     = document.getElementById('um-role').value;
    const password = document.getElementById('um-password').value;
    const outletIds = [...document.querySelectorAll('.user-outlet-cb:checked')].map(cb => cb.value);
    const errEl    = document.getElementById('user-modal-error');
    errEl.classList.add('hidden');

    if (!name || !email || !role) {
      errEl.textContent = 'Name, email and role are required.'; errEl.classList.remove('hidden'); return;
    }
    if (!id && password.length < 6) {
      errEl.textContent = 'Password must be at least 6 characters.'; errEl.classList.remove('hidden'); return;
    }

    // Email uniqueness check
    const existing = UserDB.getByEmail(email);
    if (existing && existing.id !== id) {
      errEl.textContent = 'A user with this email already exists.'; errEl.classList.remove('hidden'); return;
    }

    if (id) {
      const changes = { name, email, role, outletIds };
      if (password) changes.password = password;
      UserDB.update(id, changes);
      toast('User updated.', 'success');
    } else {
      UserDB.add({ name, email, role, password, outletIds, active: true });
      toast('User created.', 'success');
    }

    closeModal('user-modal');
    refreshUsers(outlets);
  });

  bindUserTableEvents(outlets);
}

function bindUserTableEvents(outlets) {
  document.querySelectorAll('.edit-user-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const u = UserDB.getById(btn.dataset.id);
      if (!u) return;
      document.getElementById('user-modal-title').textContent = 'Edit User';
      document.getElementById('user-modal-id').value = u.id;
      document.getElementById('um-name').value = u.name;
      document.getElementById('um-email').value = u.email;
      document.getElementById('um-role').value = u.role;
      document.getElementById('um-password').value = '';
      document.getElementById('um-pw-hint').textContent = 'Leave blank to keep current password';
      document.querySelectorAll('.user-outlet-cb').forEach(cb => {
        cb.checked = (u.outletIds || []).includes(cb.value);
      });
      document.getElementById('user-modal-error').classList.add('hidden');
      openModal('user-modal');
    });
  });

  document.querySelectorAll('.toggle-user-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const isActive = btn.dataset.active === 'true';
      const action = isActive ? 'deactivate' : 'activate';
      const ok = await confirm(`Are you sure you want to ${action} this user?`, `${action.charAt(0).toUpperCase() + action.slice(1)} User`);
      if (ok) {
        UserDB.update(btn.dataset.id, { active: !isActive });
        toast(`User ${action}d.`, 'success');
        refreshUsers(outlets);
      }
    });
  });

  document.querySelectorAll('.delete-user-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const ok = await confirm('Permanently delete this user? This cannot be undone.', 'Delete User');
      if (ok) {
        UserDB.delete(btn.dataset.id);
        toast('User deleted.', 'success');
        refreshUsers(outlets);
      }
    });
  });
}

function refreshUsers(outlets) {
  const users   = UserDB.getAll();
  const outlets2 = OutletDB.getAll();
  const usersTab    = document.getElementById('admin-tab-users');
  const overviewTab = document.getElementById('admin-tab-overview');
  if (usersTab?.classList.contains('active'))    usersTab.innerHTML    = renderUsersTab(users, outlets2);
  if (overviewTab?.classList.contains('active')) overviewTab.innerHTML = renderAdminOverview(outlets2, users);
  bindUserTableEvents(outlets2);
  ['add-user-btn', 'add-user-btn-ov'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', () => bindUserEvents(outlets2));
  });
}
