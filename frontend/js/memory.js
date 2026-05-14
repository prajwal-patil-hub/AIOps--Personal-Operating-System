/**
 * Memory search view.
 */

let currentMemoryType = null;

function initMemory() {
  const searchInput = document.getElementById('memorySearchInput');
  const searchBtn = document.getElementById('memorySearchBtn');
  const typeButtons = document.querySelectorAll('[data-type]');

  if (searchInput) {
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') searchMemory();
    });
  }
  if (searchBtn) searchBtn.addEventListener('click', searchMemory);

  typeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      typeButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentMemoryType = btn.dataset.type === 'all' ? null : btn.dataset.type;
      searchMemory();
    });
  });
}

async function searchMemory() {
  const query = document.getElementById('memorySearchInput')?.value.trim();
  const container = document.getElementById('memoryResults');
  if (!container) return;

  if (!query) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◉</div>
        <div class="empty-title">Search your memory</div>
        <div class="empty-body">Type anything to semantically search your personal knowledge base.</div>
      </div>`;
    return;
  }

  container.innerHTML = `<div style="display:flex;justify-content:center;padding:var(--s8)"><div class="spinner"></div></div>`;

  try {
    const results = await API.memory.search(query, 15, currentMemoryType);
    renderMemoryResults(results, container);
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-body">Search failed. Is the backend running?</div></div>`;
  }
}

function renderMemoryResults(results, container) {
  if (!results.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◉</div>
        <div class="empty-title">No results found</div>
        <div class="empty-body">Try different keywords or a broader query.</div>
      </div>`;
    return;
  }

  container.innerHTML = `<div class="stagger">${results.map((m) => `
    <div class="card" style="margin-bottom:var(--s3)">
      <div class="card-header">
        <span class="card-type memory">${m.type || 'memory'}</span>
        ${m.source ? `<span class="card-meta">${m.source}</span>` : ''}
      </div>
      <div style="font-size:13px;color:var(--text-secondary);line-height:1.7;margin-top:var(--s2)">
        ${escHtml(m.content)}
      </div>
      <div class="card-footer">
        <span class="card-meta">${m.created_at ? new Date(m.created_at).toLocaleDateString() : ''}</span>
      </div>
    </div>`).join('')}</div>`;
}
