/**
 * Notifications — bell badge, unread count polling.
 */

async function loadNotificationCount() {
  try {
    const { count } = await API.notifications.count();
    const badge = document.getElementById('notifCount');
    if (!badge) return;
    if (count > 0) {
      badge.textContent = count > 9 ? '9+' : count;
      badge.classList.remove('hidden');
      badge.classList.add('has-new');
    } else {
      badge.classList.add('hidden');
      badge.classList.remove('has-new');
    }
  } catch (e) {
    // silently ignore — notifications are not critical
  }
}

async function loadInsights() {
  const container = document.getElementById('insightsList');
  if (!container) return;

  try {
    const insights = await API.insights.list(10);
    renderInsights(insights, container);
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-body">Could not load insights.</div></div>`;
  }
}

function renderInsights(insights, container) {
  if (!insights.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◈</div>
        <div class="empty-title">No insights yet</div>
        <div class="empty-body">Insights are generated automatically each morning. Click "Generate now" for immediate analysis.</div>
      </div>`;
    return;
  }

  container.innerHTML = `<div class="stagger">${insights.map((ins) => {
    let data = {};
    try { data = JSON.parse(ins.content); } catch (e) { data = { insights: [ins.content] }; }

    const items = [
      ...(data.insights || []).map((i) => `<div style="margin-bottom:var(--s2);padding-left:var(--s3);border-left:2px solid var(--accent-teal)"><span style="font-size:13px;color:var(--text-secondary)">${escHtml(i)}</span></div>`),
      ...(data.recommended_actions || []).map((a) => `<div style="margin-bottom:var(--s2);padding-left:var(--s3);border-left:2px solid var(--accent-gold)"><span style="font-size:13px;color:var(--text-muted)">→ ${escHtml(a)}</span></div>`),
    ].join('');

    return `
      <div class="card ${ins.is_read ? '' : 'fade-in'}" style="margin-bottom:var(--s4)">
        <div class="card-header">
          <span class="card-type insight">${ins.insight_type || 'insight'}</span>
          <span class="card-meta">${ins.created_at ? new Date(ins.created_at).toLocaleDateString() : ''}</span>
        </div>
        <div style="margin-top:var(--s3)">${items}</div>
        ${!ins.is_read ? `<div class="card-footer"><button class="btn btn-ghost btn-sm" onclick="markInsightRead('${ins.id}', this)">Mark read</button></div>` : ''}
      </div>`;
  }).join('')}</div>`;
}

async function markInsightRead(id, btn) {
  try {
    await API.insights.markRead(id);
    btn.closest('.card').style.opacity = '0.5';
    btn.remove();
  } catch (e) {}
}

function initNotifications() {
  const bell = document.getElementById('notificationBell');
  const generateBtn = document.getElementById('generateInsightBtn');

  if (bell) {
    bell.addEventListener('click', () => {
      // Navigate to insights view
      document.querySelector('[data-view="insights"]')?.click();
    });
    bell.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') bell.click();
    });
  }

  if (generateBtn) {
    generateBtn.addEventListener('click', async () => {
      generateBtn.textContent = 'Generating...';
      generateBtn.disabled = true;
      try {
        await API.insights.generate();
        await loadInsights();
      } catch (e) {
        console.error(e);
      } finally {
        generateBtn.textContent = 'Generate now';
        generateBtn.disabled = false;
      }
    });
  }

  // Poll for new notifications every 60 seconds
  loadNotificationCount();
  setInterval(loadNotificationCount, 60000);
}
