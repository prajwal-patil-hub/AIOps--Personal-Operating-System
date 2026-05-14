/**
 * Chat interface — SSE streaming, message rendering, quick actions.
 */

let sessionId = crypto.randomUUID();
let activeStream = null;
let isStreaming = false;

function initChat() {
  const input = document.getElementById('chatInput');
  const submit = document.getElementById('chatSubmit');
  const quickActions = document.querySelectorAll('.quick-action');

  // Auto-resize textarea as user types
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 160) + 'px';
  });

  // Submit on Enter (Shift+Enter = newline)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  submit.addEventListener('click', sendMessage);

  // Quick action chips
  quickActions.forEach((btn) => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.prompt;
      input.dispatchEvent(new Event('input'));
      sendMessage();
    });
  });
}

function sendMessage() {
  if (isStreaming) return;

  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  if (!message) return;

  // Clear input immediately
  input.value = '';
  input.style.height = 'auto';

  // Hide welcome message after first send
  const welcome = document.querySelector('.chat-welcome');
  if (welcome) welcome.style.display = 'none';

  // Hide quick actions after first message
  const quickActions = document.getElementById('quickActions');
  if (quickActions) quickActions.style.display = 'none';

  appendMessage('user', message);
  const assistantEl = appendMessage('assistant', '', true);
  setAgentStatus('thinking');
  isStreaming = true;
  setSubmitDisabled(true);

  let fullResponse = '';
  let finalCards = [];

  activeStream = chatStream(message, sessionId, (event) => {
    switch (event.type) {
      case 'thinking':
        // Show thinking indicator in the message
        showThinkingBubble(event.content);
        break;

      case 'result':
        // Final structured result
        removeThinkingBubble();
        fullResponse = event.data?.response || '';
        finalCards = event.data?.cards || [];
        renderMessageContent(assistantEl, fullResponse);
        if (finalCards.length > 0) {
          renderCards(finalCards);
        }
        break;

      case 'error':
        removeThinkingBubble();
        renderMessageContent(assistantEl, `⚠ ${event.message || 'Something went wrong. Please try again.'}`);
        break;

      case 'done':
        setAgentStatus('Ready');
        isStreaming = false;
        setSubmitDisabled(false);
        activeStream = null;
        scrollChatToBottom();
        break;
    }
  });
}

function appendMessage(role, content, isEmpty = false) {
  const messages = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `chat-message ${role} fade-in`;

  const roleLabel = document.createElement('div');
  roleLabel.className = 'message-role';
  roleLabel.textContent = role === 'user' ? 'You' : 'AIPOS';

  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';

  if (!isEmpty) {
    contentDiv.textContent = content;
  } else {
    // Placeholder with blinking cursor while streaming
    contentDiv.classList.add('streaming-cursor');
  }

  div.appendChild(roleLabel);
  div.appendChild(contentDiv);
  messages.appendChild(div);
  scrollChatToBottom();
  return contentDiv;
}

function renderMessageContent(el, text) {
  el.classList.remove('streaming-cursor');
  // Simple markdown-lite: bold **text**, code `text`, line breaks
  el.innerHTML = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code style="font-family:var(--font-mono);font-size:12px;background:rgba(255,255,255,0.05);padding:1px 4px;border-radius:2px;">$1</code>')
    .replace(/\n/g, '<br>');
}

let thinkingEl = null;

function showThinkingBubble(text) {
  if (!thinkingEl) {
    const messages = document.getElementById('chatMessages');
    thinkingEl = document.createElement('div');
    thinkingEl.className = 'chat-message thinking';
    thinkingEl.innerHTML = `
      <div class="message-content">
        <div class="thinking-dots">
          <span></span><span></span><span></span>
        </div>
        <span id="thinkingText" style="font-size:11px;color:var(--text-muted)"></span>
      </div>`;
    messages.appendChild(thinkingEl);
  }
  const textEl = thinkingEl.querySelector('#thinkingText');
  if (textEl) textEl.textContent = text.slice(0, 80);
  scrollChatToBottom();
}

function removeThinkingBubble() {
  if (thinkingEl) {
    thinkingEl.remove();
    thinkingEl = null;
  }
}

function scrollChatToBottom() {
  const messages = document.getElementById('chatMessages');
  messages.scrollTop = messages.scrollHeight;
}

function setAgentStatus(text) {
  const el = document.getElementById('agentStatus');
  if (!el) return;
  el.textContent = text;
  el.className = 'status-indicator' + (text === 'thinking' || text.includes('...') ? ' thinking' : '');
}

function setSubmitDisabled(disabled) {
  const btn = document.getElementById('chatSubmit');
  if (btn) btn.disabled = disabled;
}

// Update welcome heading based on time of day
function updateWelcomeGreeting() {
  const hour = new Date().getHours();
  const heading = document.getElementById('welcomeHeading');
  if (!heading) return;
  if (hour < 12) heading.textContent = 'Good morning.';
  else if (hour < 18) heading.textContent = 'Good afternoon.';
  else heading.textContent = 'Good evening.';
}
