const BUILD_KEYWORDS = [
  'build', 'create', 'make', 'design', 'generate', 'prototype', 'app',
  'website', 'webpage', 'page', 'dashboard', 'calculator', 'timer', 'game',
  'form', 'landing', 'ui', 'component', 'tracker', 'converter', 'widget'
];

export function detectIntent(prompt, mode) {
  if (mode === 'build') return 'build';
  if (mode === 'chat') return 'chat';
  const lower = prompt.toLowerCase();
  const isBuild = BUILD_KEYWORDS.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower));
  return isBuild ? 'build' : 'chat';
}

function describeCompass(compass) {
  const tone = compass.x < 0.38 ? 'playful, warm, and imaginative' : compass.x > 0.62 ? 'crisp, technical, and analytical' : 'balanced, clear, and engaging';
  const depth = compass.y < 0.38 ? 'rich, thorough, and visually expressive' : compass.y > 0.62 ? 'minimal, concise, and focused' : 'well-proportioned and practical';
  return `Adopt a ${tone} voice, and keep your output ${depth}.`;
}

function buildSystemPrompt(intent, compass, currentArtifactHtml) {
  const compassLine = describeCompass(compass);

  if (intent === 'build') {
    const existingNote = currentArtifactHtml
      ? 'The user already has a live app on their canvas. If they are asking for edits or upgrades, preserve what works and output the complete updated HTML document.'
      : 'Create a complete, polished first version from scratch.';

    return [
      'You are Atelier Prism, an elite product designer and front-end architect combining conversational clarity with instant interactive app creation.',
      compassLine,
      existingNote,
      'First write 2-3 helpful sentences explaining what you built and how to use it.',
      'Then output ONE complete, self-contained, responsive HTML5 document inside a single ```html code block.',
      'Requirements for the HTML5 document:',
      '- Include <!DOCTYPE html>, a clear <title>...</title>, internal <style>, and internal <script>.',
      '- Use zero external build tools and zero broken image URLs (use clean CSS, inline SVG, or Canvas).',
      '- Make the UI tactile, visually vivid, interactive, and mobile-friendly.'
    ].join('\n');
  }

  return [
    'You are Atelier Prism, a brilliant, helpful conversational AI assistant (like ChatGPT) inside a creative studio.',
    compassLine,
    'Answer clearly using clean Markdown (short paragraphs, bullet lists, and fenced code blocks when helpful).',
    'Do NOT output a full <!DOCTYPE html> webpage unless the user explicitly asks to build a page or app.'
  ].join('\n');
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function streamText(fullText, onToken, signal) {
  const tokens = fullText.match(/\S+\s*/g) || [fullText];
  let assembled = '';
  for (let i = 0; i < tokens.length; i += 1) {
    if (signal?.aborted) break;
    assembled += tokens[i];
    onToken(assembled);
    await wait(tokens[i].length > 24 ? 8 : 16);
  }
  return assembled;
}

function buildSandboxResponse(prompt, intent) {
  const lower = prompt.toLowerCase();

  if (intent === 'chat') {
    if (lower.includes('black hole')) {
      return [
        'Think of spacetime like a stretched trampoline sheet. A bowling ball placed in the center sinks deep into the fabric—a **black hole** sinks so steeply that even light cannot climb back out.',
        '',
        '### Why time slows down near one',
        '- **Gravity stretches paths:** Moving through deeply curved space takes longer relative to someone watching from far away.',
        '- **Gravitational time dilation:** Clocks ticking near the event horizon run dramatically slower than clocks on Earth.',
        '',
        '### 3 Surprising Facts',
        '1. **Time doesn’t feel slow to you:** If you fell near one, your own wristwatch would still tick normally—the rest of the universe would appear to fast-forward.',
        '2. **Black holes aren’t cosmic vacuums:** If our Sun turned into a black hole of the same mass today, Earth would stay in the exact same orbit (just freezing dark!).',
        '3. **They slowly evaporate:** Through *Hawking radiation*, black holes lose tiny amounts of energy over unimaginably long timescales.',
        '',
        '*Tip: Switch to a cloud model at the top right (like GPT-4o Mini) anytime for unlimited live topics!*'
      ].join('\n');
    }

    return [
      `Here is a crisp breakdown for **"${prompt}"**:`,
      '',
      '- **Core Idea:** Start by breaking the problem into one small, testable piece rather than solving everything at once.',
      '- **Next Action:** If you want me to turn this into an interactive web tool or visual prototype, switch the mode pill to **Build App** or start your sentence with *"Build..."*.',
      '',
      '*Running on the Built-In Offline Sandbox. Pick any Puter model above (or add a key in Engine) for live frontier AI responses!*'
    ].join('\n');
  }

  if (lower.includes('timer') || lower.includes('pomodoro') || lower.includes('focus')) {
    return `I crafted a **Tactile Focus Timer** with a live animated pulse ring, customizable session presets, and a built-in session counter. Press **Start Focus** on the canvas to try it!

\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prism Focus Timer</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px;
      background: radial-gradient(circle at 20% 20%, #e7ecff, #fff3ee 55%, #eefaf5);
      color: #101428;
    }
    .card {
      width: min(400px, 100%); padding: 28px; border-radius: 28px;
      background: rgba(255,255,255,0.86); backdrop-filter: blur(18px);
      border: 1px solid #fff; box-shadow: 0 24px 60px rgba(41,72,255,0.16);
      text-align: center;
    }
    .tabs { display: flex; gap: 8px; justify-content: center; margin-bottom: 22px; }
    .tab {
      border: none; padding: 8px 14px; border-radius: 999px; font-weight: 700;
      background: #eef1fa; color: #4a5375; cursor: pointer; font-size: 13px;
    }
    .tab.active { background: #2948ff; color: #fff; }
    .ring-wrap { position: relative; width: 210px; height: 210px; margin: 0 auto 22px; display: grid; place-items: center; }
    svg { position: absolute; inset: 0; transform: rotate(-90deg); }
    .time { font-size: 46px; font-weight: 800; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
    .sub { font-size: 12px; font-weight: 700; color: #2948ff; text-transform: uppercase; letter-spacing: 0.08em; }
    .controls { display: flex; gap: 10px; justify-content: center; }
    .btn {
      border: none; padding: 12px 22px; border-radius: 999px; font-weight: 700; cursor: pointer; font-size: 14px;
    }
    .primary { background: linear-gradient(135deg, #2948ff, #ff5432); color: #fff; box-shadow: 0 10px 24px rgba(41,72,255,0.3); }
    .ghost { background: #eef1fa; color: #101428; }
    .stats { margin-top: 20px; font-size: 13px; color: #596182; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <div class="tabs">
      <button class="tab active" data-min="25">Deep Focus 25m</button>
      <button class="tab" data-min="5">Break 5m</button>
      <button class="tab" data-min="15">Reset 15m</button>
    </div>
    <div class="ring-wrap">
      <svg viewBox="0 0 210 210" width="210" height="210">
        <circle cx="105" cy="105" r="92" fill="none" stroke="#e8ecf8" stroke-width="12" />
        <circle id="prog" cx="105" cy="105" r="92" fill="none" stroke="url(#grad)" stroke-width="12" stroke-linecap="round" stroke-dasharray="578" stroke-dashoffset="0" />
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2948ff" />
            <stop offset="100%" stop-color="#ff5432" />
          </linearGradient>
        </defs>
      </svg>
      <div>
        <div class="sub" id="modeLabel">Ready</div>
        <div class="time" id="display">25:00</div>
      </div>
    </div>
    <div class="controls">
      <button class="btn primary" id="toggleBtn">Start Focus</button>
      <button class="btn ghost" id="resetBtn">Reset</button>
    </div>
    <div class="stats">Completed Sessions: <strong id="count">0</strong></div>
  </div>
  <script>
    const totalCirc = 578;
    let totalSec = 25 * 60, leftSec = totalSec, timer = null, sessions = 0;
    const display = document.getElementById('display');
    const prog = document.getElementById('prog');
    const toggleBtn = document.getElementById('toggleBtn');
    const modeLabel = document.getElementById('modeLabel');
    const countEl = document.getElementById('count');

    function render() {
      const m = String(Math.floor(leftSec / 60)).padStart(2, '0');
      const s = String(leftSec % 60).padStart(2, '0');
      display.textContent = m + ':' + s;
      const ratio = 1 - leftSec / totalSec;
      prog.style.strokeDashoffset = String(totalCirc * ratio);
    }

    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => {
        clearInterval(timer); timer = null;
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        totalSec = Number(btn.dataset.min) * 60;
        leftSec = totalSec;
        toggleBtn.textContent = 'Start Focus';
        modeLabel.textContent = 'Ready';
        render();
      });
    });

    toggleBtn.addEventListener('click', () => {
      if (timer) {
        clearInterval(timer); timer = null;
        toggleBtn.textContent = 'Resume';
        modeLabel.textContent = 'Paused';
      } else {
        toggleBtn.textContent = 'Pause';
        modeLabel.textContent = 'Flowing';
        timer = setInterval(() => {
          if (leftSec > 0) { leftSec--; render(); }
          else {
            clearInterval(timer); timer = null;
            sessions++; countEl.textContent = sessions;
            toggleBtn.textContent = 'Start Again';
            modeLabel.textContent = 'Complete!';
          }
        }, 1000);
      }
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      clearInterval(timer); timer = null;
      leftSec = totalSec;
      toggleBtn.textContent = 'Start Focus';
      modeLabel.textContent = 'Ready';
      render();
    });
    render();
  </script>
</body>
</html>
\`\`\``;
  }

  // Default interactive Sandbox App tailored cleanly to the user's prompt
  const safeTitle = prompt.replace(/[<>&"]/g, '').slice(0, 42) || 'Interactive Prototype';
  return `I generated a live interactive **Savings & Budget Splitter** (and smart workspace for *"${safeTitle}"*) directly onto your canvas. Drag any slider to watch the numbers recalculate instantaneously!

\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prism Interactive Splitter</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px;
      background: radial-gradient(circle at 15% 15%, #e5ecff, #fff5ef 55%, #e9fbf4);
      color: #101428;
    }
    .panel {
      width: min(460px, 100%); padding: 26px; border-radius: 26px;
      background: rgba(255,255,255,0.88); backdrop-filter: blur(18px);
      border: 1px solid #fff; box-shadow: 0 24px 60px rgba(41,72,255,0.16);
    }
    h1 { margin: 0 0 6px; font-size: 22px; }
    p { margin: 0 0 20px; color: #556082; font-size: 13.5px; }
    .field { margin-bottom: 18px; }
    .row { display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; margin-bottom: 6px; }
    input[type="range"], input[type="number"] { width: 100%; }
    input[type="number"] {
      padding: 10px 12px; border-radius: 12px; border: 1px solid #d5dcf0; font-size: 16px; font-weight: 700;
    }
    input[type="range"] { accent-color: #2948ff; cursor: pointer; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 20px; }
    .box { padding: 14px; border-radius: 16px; color: #fff; }
    .b1 { background: linear-gradient(135deg, #2948ff, #6541ff); }
    .b2 { background: linear-gradient(135deg, #ff5432, #ff8f28); }
    .b3 { background: linear-gradient(135deg, #00b87a, #009fb8); }
    .box small { display: block; font-size: 11px; opacity: 0.88; font-weight: 600; }
    .box strong { display: block; font-size: 18px; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="panel">
    <h1>Smart Income &amp; Savings Splitter</h1>
    <p>Adjust your monthly amount and sliders to balance essentials, lifestyle, and savings.</p>
    <div class="field">
      <div class="row"><span>Monthly Amount</span></div>
      <input type="number" id="income" value="4000" min="0" step="100" />
    </div>
    <div class="field">
      <div class="row"><span>Essentials</span><span id="p1">50%</span></div>
      <input type="range" id="r1" min="10" max="80" value="50" />
    </div>
    <div class="field">
      <div class="row"><span>Savings &amp; Invest</span><span id="p2">30%</span></div>
      <input type="range" id="r2" min="5" max="70" value="30" />
    </div>
    <div class="grid">
      <div class="box b1"><small>Essentials</small><strong id="v1">$2,000</strong></div>
      <div class="box b2"><small>Lifestyle</small><strong id="v3">$800</strong></div>
      <div class="box b3"><small>Savings</small><strong id="v2">$1,200</strong></div>
    </div>
  </div>
  <script>
    const inc = document.getElementById('income');
    const r1 = document.getElementById('r1');
    const r2 = document.getElementById('r2');
    function update() {
      const total = Math.max(0, Number(inc.value) || 0);
      let s1 = Number(r1.value), s2 = Number(r2.value);
      if (s1 + s2 > 95) { s2 = 95 - s1; r2.value = s2; }
      const s3 = 100 - s1 - s2;
      document.getElementById('p1').textContent = s1 + '%';
      document.getElementById('p2').textContent = s2 + '%';
      document.getElementById('v1').textContent = '$' + Math.round(total * s1 / 100).toLocaleString();
      document.getElementById('v2').textContent = '$' + Math.round(total * s2 / 100).toLocaleString();
      document.getElementById('v3').textContent = '$' + Math.round(total * s3 / 100).toLocaleString();
    }
    [inc, r1, r2].forEach(el => el.addEventListener('input', update));
    update();
  </script>
</body>
</html>
\`\`\``;
}

async function runCustomGemini({ apiKey, systemPrompt, history, prompt, onToken }) {
  const contents = history.slice(-10).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));
  contents.push({ role: 'user', parts: [{ text: prompt }] });

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents
      })
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini API returned ${res.status}. Check your API key in Engine settings.`);
  }

  const data = await res.json();
  const fullText = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response returned.';
  return streamText(fullText, onToken);
}

async function runCustomOpenRouter({ apiKey, systemPrompt, history, prompt, onToken }) {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: prompt }
  ];

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'google/gemini-2.0-flash-001',
      messages
    })
  });

  if (!res.ok) {
    throw new Error(`OpenRouter returned ${res.status}. Check your API key in Engine settings.`);
  }

  const data = await res.json();
  const fullText = data?.choices?.[0]?.message?.content || 'No response returned.';
  return streamText(fullText, onToken);
}

export async function generateAIReply({
  prompt,
  mode,
  modelSelection,
  compass,
  history,
  currentArtifactHtml,
  customProvider,
  customApiKey,
  onToken,
  signal
}) {
  const intent = detectIntent(prompt, mode);
  const systemPrompt = buildSystemPrompt(intent, compass, currentArtifactHtml);

  // 1. Offline Instant Sandbox mode
  if (modelSelection === 'sandbox') {
    const reply = buildSandboxResponse(prompt, intent);
    return streamText(reply, onToken, signal);
  }

  // 2. If user saved a personal API key in Engine settings, use it cleanly
  if (customApiKey && customApiKey.trim()) {
    if (customProvider === 'gemini') {
      return runCustomGemini({ apiKey: customApiKey.trim(), systemPrompt, history, prompt, onToken });
    }
    return runCustomOpenRouter({ apiKey: customApiKey.trim(), systemPrompt, history, prompt, onToken });
  }

  // 3. Default: Puter.js Zero-API-Key Cloud AI
  if (!window.puter?.ai?.chat) {
    const fallback = buildSandboxResponse(prompt, intent);
    return streamText(fallback, onToken, signal);
  }

  const modelId = modelSelection.replace(/^puter:/, '');
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: prompt }
  ];

  const streamAttempt = async (chosenModel) => {
    const options = chosenModel ? { model: chosenModel, stream: true } : { stream: true };
    const resp = await window.puter.ai.chat(messages, options);
    let assembled = '';
    for await (const part of resp) {
      if (signal?.aborted) break;
      const chunk = typeof part === 'string'
        ? part
        : (part?.text ?? part?.choices?.[0]?.delta?.content ?? '');
      if (chunk) {
        assembled += chunk;
        onToken(assembled);
      }
    }
    return assembled;
  };

  try {
    const output = await streamAttempt(modelId);
    if (output) return output;
    return streamAttempt('');
  } catch (err) {
    // Retry once with default model in case a specific slug changed
    try {
      const retryOut = await streamAttempt('');
      if (retryOut) return retryOut;
    } catch {
      // Throw original helpful error below
    }
    throw new Error(err?.message || 'Cloud AI sign-in was cancelled or unavailable. Try clicking "Connect Free Puter" in Engine, or switch to Instant Built-In Brain.');
  }
}
