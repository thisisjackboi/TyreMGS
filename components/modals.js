// components/modals.js — Reusable Modal System

export function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    // Focus first input
    setTimeout(() => {
      const first = el.querySelector('input:not([type=hidden]), select, textarea');
      if (first) first.focus();
    }, 50);
  }
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('open');
    document.body.style.overflow = '';
  }
}

export function closeAllModals() {
  document.querySelectorAll('.modal-backdrop.open').forEach(el => {
    el.classList.remove('open');
  });
  document.body.style.overflow = '';
}

export function bindModalClose() {
  // Close button inside modals
  document.querySelectorAll('.modal-close, [data-dismiss="modal"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal-backdrop');
      if (modal) {
        modal.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  });
  // Click backdrop to close
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  });
}

// Generic confirmation modal
export function confirm(message, title = 'Confirm') {
  return new Promise((resolve) => {
    const id = 'kt-confirm-modal';
    let existing = document.getElementById(id);
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = id;
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal modal-sm">
        <div class="modal-header">
          <span class="modal-title">${title}</span>
          <button class="modal-close btn-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <p style="color:var(--color-text-2);font-size:0.9rem;">${message}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" id="kt-confirm-cancel">Cancel</button>
          <button class="btn btn-danger" id="kt-confirm-ok">Confirm</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = (val) => {
      modal.remove();
      document.body.style.overflow = '';
      resolve(val);
    };

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';

    document.getElementById('kt-confirm-ok').addEventListener('click', () => close(true));
    document.getElementById('kt-confirm-cancel').addEventListener('click', () => close(false));
    modal.querySelector('.modal-close').addEventListener('click', () => close(false));
    modal.addEventListener('click', (e) => { if (e.target === modal) close(false); });
  });
}

// Toast notification
export function toast(message, type = 'success', duration = 3000) {
  const id = 'kt-toast-container';
  let container = document.getElementById(id);
  if (!container) {
    container = document.createElement('div');
    container.id = id;
    container.style.cssText = 'position:fixed;bottom:1.5rem;right:1.5rem;z-index:9999;display:flex;flex-direction:column;gap:0.5rem;';
    document.body.appendChild(container);
  }

  const colors = {
    success: { bg: 'var(--color-success-bg)', border: '#a8d5bd', color: 'var(--color-success)' },
    warning: { bg: 'var(--color-warning-bg)', border: '#e8c197', color: 'var(--color-warning)' },
    danger:  { bg: 'var(--color-danger-bg)', border: '#f5c6c2', color: 'var(--color-danger)' },
    info:    { bg: 'var(--color-info-bg)', border: '#bfdbfe', color: 'var(--color-info)' },
  };
  const c = colors[type] || colors.info;

  const t = document.createElement('div');
  t.style.cssText = `background:${c.bg};border:1px solid ${c.border};color:${c.color};padding:0.65rem 1rem;border-radius:var(--radius-md);font-size:0.855rem;font-weight:500;box-shadow:var(--shadow-md);max-width:340px;line-height:1.4;transition:opacity 0.3s ease;`;
  t.textContent = message;
  container.appendChild(t);

  setTimeout(() => {
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 300);
  }, duration);
}
