/**
 * App init — wires everything together.
 * This is the entry point that runs on DOMContentLoaded.
 */

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initSidebar();
  initChat();
  initTaskModal();
  initMemory();
  initCalendar();
  initNotifications();
  initCommandPalette();
  updateClock();
  updateWelcomeGreeting();

  setInterval(updateClock, 60000);
});

// ── View navigation ──────────────────────────────────────────────────────────

function initNav() {
  document.querySelectorAll('.nav-item').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(link.dataset.view);
    });
  });
}

function navigateTo(viewName) {
  // Update nav active state
  document.querySelectorAll('.nav-item').forEach((link) => {
    link.classList.toggle('active', link.dataset.view === viewName);
    link.setAttribute('aria-current', link.dataset.view === viewName ? 'page' : 'false');
  });

  // Show correct view
  document.querySelectorAll('.view').forEach((view) => {
    view.classList.toggle('active', view.id === `view-${viewName}`);
  });

  // Load data for the activated view
  switch (viewName) {
    case 'tasks':    loadTasks(); break;
    case 'calendar': loadCalendar(); break;
    case 'memory':   break; // loaded on search
    case 'insights': loadInsights(); break;
  }
}

// ── Sidebar collapse ─────────────────────────────────────────────────────────

function initSidebar() {
  const toggle = document.getElementById('sidebarToggle');
  const layout = document.getElementById('layout');
  let collapsed = localStorage.getItem('sidebar-collapsed') === 'true';

  if (collapsed) layout.classList.add('sidebar-collapsed');

  if (toggle) {
    toggle.addEventListener('click', () => {
      collapsed = !collapsed;
      layout.classList.toggle('sidebar-collapsed', collapsed);
      toggle.textContent = collapsed ? '→' : '←';
      localStorage.setItem('sidebar-collapsed', collapsed);
    });
  }
}

// ── Clock ────────────────────────────────────────────────────────────────────

function updateClock() {
  const el = document.getElementById('topbarDate');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  }) + ' · ' + now.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', hour12: false
  });
  el.dateTime = now.toISOString();
}

// ── Shared utility (used across modules) ─────────────────────────────────────

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
