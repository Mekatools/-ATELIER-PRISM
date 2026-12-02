import { initPrismCanvas } from './canvas-engine.js';
import { renderMarkdown, extractArtifact } from './markdown.js';
import { generateAIReply } from './ai-brain.js';

const STORAGE_BUILDS_KEY = 'atelier_prism_builds_v1';
const STORAGE_ENGINE_KEY = 'atelier_prism_engine_v1';

const state = {
  mode: 'auto',
  compass: { x: 0.5, y: 0.5 },
  history: [],
  revisions: [],
  activeRevisionIndex: -1,
  isGenerating: false,
  abortController: null,
  customProvider: 'gemini',
  customApiKey: ''
};

// DOM References
const canvasEl = document.getElementById('prism-canvas');
const workspaceSplit = document.getElementById('workspace-split');
const stageWelcome = document.getElementById('stage-welcome');
const forgeToolbar = document.getElementById('forge-toolbar');
const previewShell = document.getElementById('preview-shell');
const previewFrameWrap = document.getElementById('preview-frame-wrap');
const livePreviewFrame = document.getElementById('live-preview-frame');
const liveCodeView = document.getElementById('live-code-view');
const liveCodeContent = document.getElementById('live-code-content');
const artifactTitleEl = document.getElementById('artifact-title');
const revisionRange = document.getElementById('revision-range');
const revisionLabel = document.getElementById('revision-label');

const chatStream = document.getElementById('chat-stream');
const promptForm = document.getElementById('prompt-form');
const promptInput = document.getElementById('prompt-input');
const sendBtn = document.getElementById('send-btn');
const modelSelect = document.getElementById('model-select');
const engineStatusDot = document.getElementById('engine-status-dot');
const mobilePaneToggle = document.getElementById('mobile-pane-toggle');

const compassToggleBtn = document.getElementById('compass-toggle-btn');
const compassPopover = document.getElementById('compass-popover');
const compassPad = document.getElementById('compass-pad');
const compassKnob = document.getElementById('compass-knob');
const compassReadout = document.getElementById('compass-readout');

const drawerBackdrop = document.getElementById('drawer-backdrop');
const engineDrawer = document.getElementById('engine-drawer');
const galleryDrawer = document.getElementById('gallery-drawer');
const puterAuthStatus = document.getElementById('puter-auth-status');
const puterSigninBtn = document.getElementById('puter-signin-btn');
const customProviderEl = document.getElementById('custom-provider');
const customApiKeyEl = document.getElementById('custom-api-key');
const saveKeyBtn = document.getElementById('save-key-btn');
const savedBuildsList = document.getElementById('saved-builds-list');
const toastRegion = document.getElementById('toast-region');

const prismCanvas = initPrismCanvas(canvasEl);

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastRegion.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function loadEngineSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_ENGINE_KEY) || '{}');
    if (saved.provider) state.customProvider = saved.provider;
    if (saved.apiKey) state.customApiKey = saved.apiKey;
    customProviderEl.value = state.customProvider;
    customApiKeyEl.value = state.customApiKey;
  } catch {
    // Ignore storage issues
  }
}

function getSavedBuilds() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_BUILDS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveBuildToGallery(artifact) {
  try {
    const builds = getSavedBuilds();
    const entry = {
      id: Date.now(),
      title: artifact.title,
      html: artifact.html,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    const updated = [entry, ...builds.filter((b) => b.html !== artifact.html)].slice(0, 12);
    localStorage.setItem(STORAGE_BUILDS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors
  }
}

function renderSavedBuildsList() {
  const builds = getSavedBuilds();
  savedBuildsList.innerHTML = '';

  if (!builds.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-note';
    empty.textContent = 'Your built apps will appear here automatically so you can reopen them anytime.';
    savedBuildsList.appendChild(empty);
    return;
  }

  for (const item of builds) {
    const card = document.createElement('div');
    card.className = 'saved-item-card';

    const title = document.createElement('h3');
    title.textContent = item.title;

    const meta = document.createElement('p');
    meta.textContent = `Built at ${item.createdAt}`;

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'action-pill primary-pill';
    openBtn.textContent = 'Load onto Canvas';
    openBtn.addEventListener('click', () => {
      pushRevision({ title: item.title, html: item.html }, false);
      closeAllDrawers();
      if (window.innerWidth <= 960) toggleMobilePane(true);
      showToast(`Loaded "${item.title}"`);
    });

    card.append(title, meta, openBtn);
    savedBuildsList.appendChild(card);
  }
}

function mountRevision(index) {
  const rev = state.revisions[index];
  if (!rev) return;

  state.activeRevisionIndex = index;
  stageWelcome.hidden = true;
  forgeToolbar.hidden = false;
  previewShell.hidden = false;

  artifactTitleEl.textContent = rev.title;
  livePreviewFrame.srcdoc = rev.html;
  liveCodeContent.textContent = rev.html;

  const total = state.revisions.length;
  revisionRange.min = '0';
  revisionRange.max = String(Math.max(0, total - 1));
  revisionRange.value = String(index);
  revisionLabel.textContent = `v${index + 1} / ${total}`;
}

function pushRevision(artifact, saveGallery = true) {
  state.revisions.push({ title: artifact.title, html: artifact.html });
  const newIndex = state.revisions.length - 1;
  mountRevision(newIndex);
  prismCanvas.pulseBuild();
  if (saveGallery) saveBuildToGallery(artifact);
  return newIndex;
}

function toggleMobilePane(forceCanvas) {
  const showCanvas = typeof forceCanvas === 'boolean'
    ? forceCanvas
    : !workspaceSplit.classList.contains('show-canvas');
  workspaceSplit.classList.toggle('show-canvas', showCanvas);
  mobilePaneToggle.textContent = showCanvas ? 'Chat' : 'Canvas';
}

function appendMessage(role, initialHtml = '') {
  const article = document.createElement('article');
  article.className = `msg msg-${role}`;

  const badge = document.createElement('div');
  badge.className = 'msg-badge';
  badge.textContent = role === 'user' ? 'You' : 'Prism Brain';

  const body = document.createElement('div');
  body.className = 'msg-body';
  body.innerHTML = initialHtml;

  article.append(badge, body);
  chatStream.appendChild(article);
  chatStream.scrollTop = chatStream.scrollHeight;
  return body;
}

function setGeneratingState(active) {
  state.isGenerating = active;
  prismCanvas.setThinking(active);
  engineStatusDot.classList.toggle('is-thinking', active);
  sendBtn.querySelector('.send-label').textContent = active ? 'Stop' : 'Send';
}

async function handlePromptSubmit(rawPrompt) {
  const prompt = rawPrompt.trim();
  if (!prompt) return;

  if (state.isGenerating) {
    state.abortController?.abort();
    return;
  }

  promptInput.value = '';
  promptInput.style.height = 'auto';
  compassPopover.hidden = true;
  compassToggleBtn.classList.remove('is-active');

  appendMessage('user', renderMarkdown(prompt));
  const assistantBody = appendMessage('assistant', '<p><em>Thinking...</em></p>');

  const abortController = new AbortController();
  state.abortController = abortController;
  setGeneratingState(true);

  const currentHtml = state.activeRevisionIndex >= 0
    ? state.revisions[state.activeRevisionIndex]?.html || ''
    : '';

  try {
    const finalReply = await generateAIReply({
      prompt,
      mode: state.mode,
      modelSelection: modelSelect.value,
      compass: state.compass,
      history: state.history,
      currentArtifactHtml: currentHtml,
      customProvider: state.customProvider,
      customApiKey: state.customApiKey,
      signal: abortController.signal,
      onToken: (partialText) => {
        const looksLikeCode = partialText.includes('```html') || partialText.includes('<!DOCTYPE html');
        if (looksLikeCode) {
          const splitText = partialText.split(/```html|<!DOCTYPE html/i)[0].trim();
          assistantBody.innerHTML = renderMarkdown(splitText || 'Crafting your live interactive app...') +
            '<div class="artifact-launch-card"><span>Building live app on canvas...</span></div>';
        } else {
          assistantBody.innerHTML = renderMarkdown(partialText);
        }
        chatStream.scrollTop = chatStream.scrollHeight;
      }
    });

    const parsed = extractArtifact(finalReply);
    assistantBody.innerHTML = renderMarkdown(parsed.chatText);

    if (parsed.hasArtifact) {
      const revIdx = pushRevision({ title: parsed.title, html: parsed.html });
      const card = document.createElement('div');
      card.className = 'artifact-launch-card';
      card.innerHTML = `<span><strong>${parsed.title}</strong> · v${revIdx + 1}</span>`;

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.textContent = 'View Live';
      openBtn.addEventListener('click', () => {
        mountRevision(revIdx);
        if (window.innerWidth <= 960) toggleMobilePane(true);
      });

      card.appendChild(openBtn);
      assistantBody.appendChild(card);

      if (window.innerWidth <= 960) {
        showToast(`Built "${parsed.title}" — tap Canvas to view!`);
      }
    }

    state.history.push({ role: 'user', content: prompt });
    state.history.push({ role: 'assistant', content: finalReply });
    chatStream.scrollTop = chatStream.scrollHeight;
  } catch (err) {
    assistantBody.innerHTML = renderMarkdown(`**Oops:** ${err.message}`);
  } finally {
    setGeneratingState(false);
    state.abortController = null;
  }
}

// Mode switching
document.querySelectorAll('.mode-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-pill').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    state.mode = btn.dataset.mode;
  });
});

// Starter Sparks
document.querySelectorAll('.spark-card').forEach((card) => {
  card.addEventListener('click', () => {
    const prompt = card.dataset.prompt;
    if (prompt) handlePromptSubmit(prompt);
  });
});

// Prompt Form & Auto-grow
promptForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (state.isGenerating) {
    state.abortController?.abort();
  } else {
    handlePromptSubmit(promptInput.value);
  }
});

promptInput.addEventListener('input', () => {
  promptInput.style.height = 'auto';
  promptInput.style.height = `${Math.min(promptInput.scrollHeight, 132)}px`;
});

promptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!state.isGenerating) handlePromptSubmit(promptInput.value);
  }
});

// Reset / New Session
function resetSession() {
  if (state.isGenerating) state.abortController?.abort();
  state.history = [];
  state.revisions = [];
  state.activeRevisionIndex = -1;

  stageWelcome.hidden = false;
  forgeToolbar.hidden = true;
  previewShell.hidden = true;
  livePreviewFrame.srcdoc = '';

  chatStream.innerHTML = `
    <article class="msg msg-assistant msg-intro">
      <div class="msg-badge">Prism Brain</div>
      <div class="msg-body">
        <p>Fresh canvas ready. Ask anything like <strong>ChatGPT</strong>—or tell me to build an interactive app like <strong>Lovable</strong>.</p>
      </div>
    </article>`;
  showToast('Started a fresh session');
}

document.getElementById('new-chat-btn').addEventListener('click', resetSession);
document.getElementById('home-reset-btn').addEventListener('click', resetSession);

// Toolbar Controls (Revision Scrubber, Preview/Code, Desktop/Mobile, Copy, Download)
revisionRange.addEventListener('input', (e) => {
  mountRevision(Number(e.target.value));
});

const viewPreviewBtn = document.getElementById('view-preview-btn');
const viewCodeBtn = document.getElementById('view-code-btn');

viewPreviewBtn.addEventListener('click', () => {
  viewPreviewBtn.classList.add('is-active');
  viewCodeBtn.classList.remove('is-active');
  previewFrameWrap.hidden = false;
  liveCodeView.hidden = true;
});

viewCodeBtn.addEventListener('click', () => {
  viewCodeBtn.classList.add('is-active');
  viewPreviewBtn.classList.remove('is-active');
  previewFrameWrap.hidden = true;
  liveCodeView.hidden = false;
});

const vpDesktopBtn = document.getElementById('vp-desktop-btn');
const vpMobileBtn = document.getElementById('vp-mobile-btn');

vpDesktopBtn.addEventListener('click', () => {
  vpDesktopBtn.classList.add('is-active');
  vpMobileBtn.classList.remove('is-active');
  previewFrameWrap.classList.remove('is-mobile');
});

vpMobileBtn.addEventListener('click', () => {
  vpMobileBtn.classList.add('is-active');
  vpDesktopBtn.classList.remove('is-active');
  previewFrameWrap.classList.add('is-mobile');
});

function getActiveHtml() {
  return state.activeRevisionIndex >= 0 ? state.revisions[state.activeRevisionIndex] : null;
}

document.getElementById('copy-code-btn').addEventListener('click', async () => {
  const rev = getActiveHtml();
  if (!rev) return showToast('Build an app first to copy its HTML');
  await navigator.clipboard.writeText(rev.html);
  showToast('Full HTML copied to clipboard!');
});

function downloadActiveHtml() {
  const rev = getActiveHtml();
  if (!rev) return showToast('Build an app first to download it');
  const blob = new Blob([rev.html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = rev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'prism-app';
  a.href = url;
  a.download = `${slug}.html`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Downloaded ${slug}.html`);
}

document.getElementById('download-html-btn').addEventListener('click', downloadActiveHtml);
document.getElementById('quick-export-btn').addEventListener('click', downloadActiveHtml);

mobilePaneToggle.addEventListener('click', () => toggleMobilePane());

// Tone & Craft Compass Drag Logic
compassToggleBtn.addEventListener('click', () => {
  const opening = compassPopover.hidden;
  compassPopover.hidden = !opening;
  compassToggleBtn.classList.toggle('is-active', opening);
});

let draggingCompass = false;

function updateCompassFromEvent(e) {
  const rect = compassPad.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
  state.compass = { x, y };
  compassKnob.style.left = `${x * 100}%`;
  compassKnob.style.top = `${y * 100}%`;

  const toneWord = x < 0.38 ? 'Playful' : x > 0.62 ? 'Technical' : 'Balanced';
  const depthWord = y < 0.38 ? 'Rich' : y > 0.62 ? 'Minimal' : 'Expressive';
  compassReadout.textContent = `${toneWord} · ${depthWord}`;
}

compassPad.addEventListener('pointerdown', (e) => {
  draggingCompass = true;
  compassPad.setPointerCapture(e.pointerId);
  updateCompassFromEvent(e);
});

compassPad.addEventListener('pointermove', (e) => {
  if (draggingCompass) updateCompassFromEvent(e);
});

compassPad.addEventListener('pointerup', () => {
  draggingCompass = false;
});

// Drawers & Puter / API Key Controls
function closeAllDrawers() {
  drawerBackdrop.hidden = true;
  engineDrawer.hidden = true;
  galleryDrawer.hidden = true;
}

function updatePuterStatusUI() {
  if (!window.puter?.auth) {
    puterAuthStatus.textContent = 'Puter script unavailable (Offline mode ready)';
    return;
  }
  const signedIn = window.puter.auth.isSignedIn();
  puterAuthStatus.textContent = signedIn ? 'Connected (Free Cloud AI Ready)' : 'Not signed in yet (auto-prompts on 1st msg)';
}

document.getElementById('open-engine-btn').addEventListener('click', () => {
  closeAllDrawers();
  updatePuterStatusUI();
  drawerBackdrop.hidden = false;
  engineDrawer.hidden = false;
});

document.getElementById('open-gallery-btn').addEventListener('click', () => {
  closeAllDrawers();
  renderSavedBuildsList();
  drawerBackdrop.hidden = false;
  galleryDrawer.hidden = false;
});

drawerBackdrop.addEventListener('click', closeAllDrawers);
document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
  btn.addEventListener('click', closeAllDrawers);
});

puterSigninBtn.addEventListener('click', async () => {
  if (!window.puter?.auth?.signIn) {
    return showToast('Puter cloud script is blocked or offline');
  }
  try {
    await window.puter.auth.signIn({ attempt_temp_user_creation: true });
    updatePuterStatusUI();
    showToast('Connected to Free Puter Cloud AI!');
  } catch {
    showToast('Sign-in popup closed');
  }
});

saveKeyBtn.addEventListener('click', () => {
  state.customProvider = customProviderEl.value;
  state.customApiKey = customApiKeyEl.value.trim();
  try {
    localStorage.setItem(
      STORAGE_ENGINE_KEY,
      JSON.stringify({ provider: state.customProvider, apiKey: state.customApiKey })
    );
  } catch {
    // Ignore storage issues
  }
  showToast(state.customApiKey ? 'Custom API key saved locally!' : 'Cleared custom key (using Puter zero-key)');
  closeAllDrawers();
});

loadEngineSettings();
