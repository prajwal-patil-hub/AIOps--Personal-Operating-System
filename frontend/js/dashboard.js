/**
 * Dashboard card rendering.
 * AI responses can include "cards" — structured items rendered as cards below chat.
 */

function renderCards(cards) {
  const grid = document.getElementById('dashboardCards');
  if (!grid || !cards.length) return;

  // Clear old cards
  grid.innerHTML = '';

  cards.forEach((card, i) => {
    const el = createCard(card);
    el.style.animationDelay = `${i * 40}ms`;
    grid.appendChild(el);
  });

  // Scroll cards into view
  grid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function createCard(card) {
  const type = card.type || 'info';
  const data = card.data || {};

  const div = document.createElement('div');
  div.className = 'card fade-in';

  div.innerHTML = `
    <div class="card-header">
      <span class="card-type ${type}">${type}</span>
    </div>
    ${renderCardBody(type, data)}
  `;

  return div;
}

function renderCardBody(type, data) {
  switch (type) {
    case 'task':
      return `
        <div class="card-title">${escHtml(data.title || 'Task')}</div>
        <div class="card-body" style="margin-top:var(--s2)">
          ${data.description ? escHtml(data.description.slice(0, 120)) : ''}
        </div>
        <div class="card-footer">
          <span class="tag ${data.priority || 'medium'}">${data.priority || 'medium'}</span>
          <span class="card-meta">${data.status || 'todo'}</span>
        </div>`;

    case 'event':
      return `
        <div class="card-title">${escHtml(data.title || 'Event')}</div>
        <div class="card-body" style="margin-top:var(--s2)">
          ${data.start_time ? formatEventTime(data.start_time, data.end_time) : ''}
        </div>
        ${data.attendees?.length ? `<div class="card-footer"><span class="card-meta">${data.attendees.length} attendee(s)</span></div>` : ''}`;

    case 'memory':
      return `
        <div class="card-title" style="font-size:13px;font-weight:400;color:var(--text-secondary)">
          ${escHtml((data.content || '').slice(0, 200))}
        </div>
        <div class="card-footer">
          <span class="card-meta">${data.type || 'memory'}</span>
          <span class="card-meta">${data.source || ''}</span>
        </div>`;

    case 'insight':
      return `
        <div class="card-title">${escHtml((data.content || data.insight || '').slice(0, 160))}</div>
        ${data.recommended_action ? `<div class="card-body" style="margin-top:var(--s2)">→ ${escHtml(data.recommended_action)}</div>` : ''}`;

    default:
      return `<div class="card-body">${escHtml(JSON.stringify(data, null, 2).slice(0, 200))}</div>`;
  }
}

function formatEventTime(start, end) {
  try {
    const s = new Date(start);
    const e = end ? new Date(end) : null;
    const date = s.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const startTime = s.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    const endTime = e ? e.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
    return `${date} · ${startTime}${endTime ? ' – ' + endTime : ''}`;
  } catch (e) {
    return start;
  }
}

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
