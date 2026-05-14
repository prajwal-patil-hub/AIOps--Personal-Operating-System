/**
 * Calendar view — lists upcoming events grouped by day.
 */

async function loadCalendar() {
  const days = parseInt(document.getElementById('calDaysFilter')?.value || 30);
  const container = document.getElementById('calendarList');
  if (!container) return;

  container.innerHTML = `<div style="display:flex;justify-content:center;padding:var(--s8)"><div class="spinner"></div></div>`;

  try {
    const events = await API.events.list(days);
    renderCalendarEvents(events, container);
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-body">Failed to load events.</div></div>`;
  }
}

function renderCalendarEvents(events, container) {
  if (!events.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◷</div>
        <div class="empty-title">No events</div>
        <div class="empty-body">Connect Google Calendar to sync events, or add them manually via the AI chat.</div>
      </div>`;
    return;
  }

  // Group by date
  const grouped = {};
  events.forEach((e) => {
    const date = e.start_time?.slice(0, 10) || 'unknown';
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(e);
  });

  const sections = Object.entries(grouped).map(([date, dayEvents]) => {
    const dateLabel = formatDateLabel(date);
    const rows = dayEvents.map((e) => `
      <div class="card" style="margin-bottom:var(--s2)">
        <div class="card-header">
          <span class="card-type event">event</span>
          <span class="card-meta">${formatTime(e.start_time)} – ${formatTime(e.end_time)}</span>
        </div>
        <div class="card-title" style="margin-top:var(--s2)">${escHtml(e.title)}</div>
        ${e.description ? `<div class="card-body" style="margin-top:var(--s2)">${escHtml(e.description.slice(0, 120))}</div>` : ''}
        ${e.attendees?.length ? `<div class="card-footer"><span class="card-meta">${e.attendees.length} attendee(s)</span></div>` : ''}
      </div>`).join('');

    return `
      <div style="margin-bottom:var(--s5)">
        <h4 style="margin-bottom:var(--s3);color:var(--text-muted)">${dateLabel}</h4>
        ${rows}
      </div>`;
  }).join('');

  container.innerHTML = `<div class="stagger">${sections}</div>`;
}

function formatDateLabel(dateStr) {
  try {
    const date = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((date - today) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  } catch (e) {
    return dateStr;
  }
}

function formatTime(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit', hour12: false
    });
  } catch (e) {
    return isoStr.slice(11, 16);
  }
}

function initCalendar() {
  const filter = document.getElementById('calDaysFilter');
  if (filter) filter.addEventListener('change', loadCalendar);
}
