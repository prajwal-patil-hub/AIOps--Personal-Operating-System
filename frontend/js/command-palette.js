/**
 * Command palette (Cmd+K) — keyboard-driven navigation and quick actions.
 * Inspired by Linear, Arc Browser, and VS Code.
 */

const COMMANDS = [
  { label: 'Ask AI — top priorities today', icon: '◈', action: () => submitPrompt('What are my top priorities today?') },
  { label: 'Ask AI — week summary', icon: '◈', action: () => submitPrompt('Summarize my week so far') },
  { label: 'Ask AI — this week calendar', icon: '◷', action: () => submitPrompt("What's on my calendar this week?") },
  { label: 'Ask AI — recent notes', icon: '◉', action: () => submitPrompt('Show me recent notes and ideas') },
  { label: 'Go to Dashboard', icon: '◈', action: () => navigateTo('dashboard') },
  { label: 'Go to Tasks', icon: '◎', action: () => navigateTo('tasks') },
  { label: 'Go to Calendar', icon: '◷', action: () => navigateTo('calendar') },
  { label: 'Go to Memory', icon: '◉', action: () => navigateTo('memory') },
  { label: 'Go to Insights', icon: '◈', action: () => navigateTo('insights') },
  { label: 'New Task', icon: '◎', action: () => { navigateTo('tasks'); setTimeout(() => document.getElementById('newTaskBtn')?.click(), 100); } },
  { label: 'Generate Insights', icon: '◈', action: () => { navigateTo('insights'); setTimeout(() => document.getElementById('generateInsightBtn')?.click(), 100); } },
  { label: 'Sync Gmail', icon: '✉', action: () => API.integrations.syncGmail().then(() => alert('Gmail sync queued')) },
  { label: 'Sync Calendar', icon: '◷', action: () => API.integrations.syncCalendar().then(() => alert('Calendar sync queued')) },
  { label: 'Sync Notion', icon: '◉', action: () => API.integrations.syncNotion().then(() => alert('Notion sync queued')) },
];

let selectedIndex = 0;
let filteredCommands = [...COMMANDS];

function initCommandPalette() {
  const palette = document.getElementById('cmdPalette');
  const input = document.getElementById('cmdInput');
  const backdrop = document.getElementById('cmdBackdrop');
  const kbdHint = document.getElementById('kbdHint');

  // Open with Cmd+K / Ctrl+K
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      togglePalette();
    }
    if (e.key === 'Escape') closePalette();
  });

  if (kbdHint) kbdHint.addEventListener('click', openPalette);
  if (backdrop) backdrop.addEventListener('click', closePalette);

  if (input) {
    input.addEventListener('input', filterCommands);
    input.addEventListener('keydown', handlePaletteKeydown);
  }

  renderCommandList('');
}

function togglePalette() {
  const palette = document.getElementById('cmdPalette');
  if (palette.classList.contains('hidden')) openPalette();
  else closePalette();
}

function openPalette() {
  const palette = document.getElementById('cmdPalette');
  const input = document.getElementById('cmdInput');
  palette.classList.remove('hidden');
  if (input) { input.value = ''; input.focus(); }
  selectedIndex = 0;
  renderCommandList('');
}

function closePalette() {
  document.getElementById('cmdPalette')?.classList.add('hidden');
}

function filterCommands() {
  const query = document.getElementById('cmdInput')?.value.toLowerCase() || '';
  filteredCommands = COMMANDS.filter((c) => c.label.toLowerCase().includes(query));
  selectedIndex = 0;
  renderCommandList(query);
}

function renderCommandList(query) {
  const results = document.getElementById('cmdResults');
  if (!results) return;

  if (!filteredCommands.length) {
    // Treat non-command input as a direct AI question
    results.innerHTML = `
      <div class="cmd-category">Ask AI</div>
      <div class="cmd-item selected" data-index="0" onclick="submitAndClose()">
        <span class="cmd-item-icon">◈</span>
        Ask: "${escHtml(query)}"
      </div>`;
    return;
  }

  results.innerHTML = filteredCommands.map((cmd, i) => `
    <div
      class="cmd-item ${i === selectedIndex ? 'selected' : ''}"
      data-index="${i}"
      onclick="executeCommand(${i})"
    >
      <span class="cmd-item-icon">${cmd.icon}</span>
      ${escHtml(cmd.label)}
    </div>`).join('');
}

function handlePaletteKeydown(e) {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    selectedIndex = Math.min(selectedIndex + 1, filteredCommands.length - 1);
    renderCommandList(document.getElementById('cmdInput')?.value || '');
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    selectedIndex = Math.max(selectedIndex - 1, 0);
    renderCommandList(document.getElementById('cmdInput')?.value || '');
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (filteredCommands.length === 0) {
      submitAndClose();
    } else {
      executeCommand(selectedIndex);
    }
  }
}

function executeCommand(index) {
  const cmd = filteredCommands[index];
  if (cmd) {
    closePalette();
    cmd.action();
  }
}

function submitAndClose() {
  const query = document.getElementById('cmdInput')?.value.trim();
  if (query) {
    closePalette();
    submitPrompt(query);
  }
}

// Helper: fill chat input and submit
function submitPrompt(text) {
  navigateTo('dashboard');
  const input = document.getElementById('chatInput');
  if (input) {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    setTimeout(sendMessage, 50);
  }
}
