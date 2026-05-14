/**
 * Task board — list, create, update status.
 */

async function loadTasks() {
  const filter = document.getElementById('taskStatusFilter')?.value || 'all';
  const container = document.getElementById('taskList');
  if (!container) return;

  try {
    const tasks = await API.tasks.list(filter);
    renderTaskTable(tasks, container);
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-body">Failed to load tasks. Check that the backend is running.</div></div>`;
  }
}

function renderTaskTable(tasks, container) {
  if (!tasks.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◎</div>
        <div class="empty-title">No tasks</div>
        <div class="empty-body">Ask the AI to create tasks or use the New Task button.</div>
      </div>`;
    return;
  }

  const rows = tasks.map((t) => `
    <tr>
      <td>
        <span class="status-dot ${t.status}"></span>
        ${escHtml(t.title)}
      </td>
      <td><span class="tag ${t.priority}">${t.priority}</span></td>
      <td><span class="text-data" style="font-size:12px">${t.status.replace('_', ' ')}</span></td>
      <td class="text-data" style="font-size:12px">${t.due_date ? t.due_date.slice(0, 10) : '—'}</td>
      <td>
        <select class="select btn-sm" onchange="updateTaskStatus('${t.id}', this.value)" style="font-size:11px;padding:2px 6px">
          <option value="todo" ${t.status === 'todo' ? 'selected' : ''}>To Do</option>
          <option value="in_progress" ${t.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
          <option value="blocked" ${t.status === 'blocked' ? 'selected' : ''}>Blocked</option>
          <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
        </select>
      </td>
    </tr>`).join('');

  container.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>Task</th>
          <th>Priority</th>
          <th>Status</th>
          <th>Due</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody class="stagger">${rows}</tbody>
    </table>`;
}

async function updateTaskStatus(id, status) {
  try {
    await API.tasks.update(id, { status });
    loadTasks();
  } catch (e) {
    console.error('Failed to update task', e);
  }
}

function initTaskModal() {
  const modal = document.getElementById('taskModal');
  const newBtn = document.getElementById('newTaskBtn');
  const cancelBtn = document.getElementById('taskModalCancel');
  const saveBtn = document.getElementById('taskModalSave');
  const filter = document.getElementById('taskStatusFilter');

  if (newBtn) newBtn.addEventListener('click', () => modal.classList.remove('hidden'));
  if (cancelBtn) cancelBtn.addEventListener('click', () => modal.classList.add('hidden'));
  if (filter) filter.addEventListener('change', loadTasks);

  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const title = document.getElementById('taskTitle')?.value.trim();
      if (!title) return;

      try {
        await API.tasks.create({
          title,
          priority: document.getElementById('taskPriority')?.value || 'medium',
          due_date: document.getElementById('taskDue')?.value || null,
          description: document.getElementById('taskDesc')?.value || '',
        });
        modal.classList.add('hidden');
        document.getElementById('taskTitle').value = '';
        document.getElementById('taskDesc').value = '';
        loadTasks();
      } catch (e) {
        console.error('Failed to create task', e);
      }
    });
  }
}
