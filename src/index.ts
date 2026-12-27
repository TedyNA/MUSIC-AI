import { BASE_PHONK_FUNK_PROMPT, SOUNDON_SYSTEM_PROMPT } from "./prompts";

export interface Env {
  GEMINI_API_KEY: string;
  GEMINI_MODEL?: string;
}

interface ReleaseInput {
  artistName: string;
  trackTitle?: string;
  labelName?: string;
  presetMode?: "phonk_funk_155" | "phonk_variants" | "custom";
  genre: string;
  mood?: string;
  bpm?: string;
  customBasePrompt?: string;
  notes?: string;
}

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    google_flow_music_prompt: { type: "STRING" },
    flow_style_refinements: { type: "ARRAY", items: { type: "STRING" } },
    audio_compliance_notes: { type: "STRING" },
    canva_cover_prompt: { type: "STRING" },
    canva_negative_prompt: { type: "STRING" },
    cover_compliance_checklist: { type: "ARRAY", items: { type: "STRING" } },
    youtube_post: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        description: { type: "STRING" },
        tags: { type: "ARRAY", items: { type: "STRING" } },
        chapters: { type: "ARRAY", items: { type: "STRING" } }
      },
      required: ["title", "description", "tags", "chapters"]
    }
  },
  required: [
    "google_flow_music_prompt",
    "flow_style_refinements",
    "audio_compliance_notes",
    "canva_cover_prompt",
    "canva_negative_prompt",
    "cover_compliance_checklist",
    "youtube_post"
  ]
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return jsonResponse({
        ok: true,
        hasKey: Boolean(env.GEMINI_API_KEY),
        model: env.GEMINI_MODEL || "gemini-3.5-flash-lite"
      });
    }

    if (url.pathname === "/api/generate" && request.method === "POST") {
      return handleGenerate(request, env);
    }

    return new Response(HTML_PAGE, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store"
      }
    });
  }
};

async function callGemini(model: string, apiKey: string, userPayload: string): Promise<Response> {
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  return fetch(geminiUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SOUNDON_SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userPayload }] }],
      generationConfig: {
        temperature: 0.75,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA
      }
    })
  });
}

async function handleGenerate(request: Request, env: Env): Promise<Response> {
  if (!env.GEMINI_API_KEY) {
    return jsonResponse(
      { error: "GEMINI_API_KEY is not configured in Worker secrets." },
      500
    );
  }

  let body: ReleaseInput;
  try {
    body = await request.json<ReleaseInput>();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  if (!body.artistName?.trim() || !body.genre?.trim()) {
    return jsonResponse({ error: "artistName and genre are required." }, 400);
  }

  const mode = body.presetMode || "phonk_funk_155";
  const effectiveTitle = body.trackTitle?.trim() || "Untitled Track (Pending Final Title)";
  const basePrompt =
    mode === "custom" && body.customBasePrompt?.trim()
      ? body.customBasePrompt.trim()
      : mode === "phonk_variants"
        ? `${BASE_PHONK_FUNK_PROMPT}\n\nVariation directive: explore a sibling running sub-genre angle while preserving original hooks, no vocals, and strict SoundOn compliance.`
        : BASE_PHONK_FUNK_PROMPT;

  const userPayload = `
Preset Mode: ${mode}
Base Music Prompt:
${basePrompt}

Release Metadata:
- Artist Name: ${body.artistName.trim()}
- Track / Release Title: ${effectiveTitle}
- Label Name: ${body.labelName?.trim() || "Independent"}
- Genre / Target Style: ${body.genre.trim()}
- Mood: ${body.mood?.trim() || "Dark and driven"}
- Tempo / BPM: ${body.bpm?.trim() || (mode === "custom" ? "Match genre" : "155 BPM (4/4)")}
- Additional Notes: ${body.notes?.trim() || "None"}

Generate JSON matching the schema with strict SoundOn compliance:
- Audio bitrate >= 128 kbps (recommend 320 kbps / WAV master).
- Canva cover: 3000x3000 px square .jpg (within 1400x1400 to 6000x6000 px), zero extra text, zero logos/handles/contact info/ads.
- YouTube post: 100% in English.
`;

  const primaryModel = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  let usedModel = primaryModel;
  let geminiRes = await callGemini(primaryModel, env.GEMINI_API_KEY, userPayload);

  if (geminiRes.status === 404 && !env.GEMINI_MODEL) {
    usedModel = "gemini-2.5-flash";
    geminiRes = await callGemini(usedModel, env.GEMINI_API_KEY, userPayload);
  }

  if (!geminiRes.ok) {
    const errText = await geminiRes.text();
    return jsonResponse(
      {
        error: `Gemini API error (${geminiRes.status}) on model ${usedModel}`,
        details: errText
      },
      502
    );
  }

  const data = await geminiRes.json<{
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  }>();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    return jsonResponse({ error: "Empty response from Gemini API." }, 502);
  }

  try {
    const parsed = JSON.parse(rawText);
    return jsonResponse({ ...parsed, _meta: { model: usedModel } }, 200);
  } catch {
    return jsonResponse({ error: "Failed to parse Gemini JSON output.", raw: rawText }, 502);
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

const HTML_PAGE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>SoundOn Release Studio — Music, Cover & YouTube Generator</title>
  <style>
    :root {
      --bg: #0b0e14;
      --surface: #121722;
      --surface-2: #182030;
      --border: #263147;
      --text: #eef2f9;
      --muted: #9aa7bd;
      --accent: #4f8cff;
      --accent-2: #22c55e;
      --danger: #ef4444;
      --radius: 14px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: radial-gradient(circle at top, #152036 0%, var(--bg) 55%);
      color: var(--text);
      line-height: 1.55;
    }
    .container { max-width: 1060px; margin: 0 auto; padding: 0 1.25rem 4rem; }
    header.nav {
      display: flex; justify-content: space-between; align-items: center; gap: 1rem;
      padding: 1.25rem 0; border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .brand { font-weight: 700; font-size: 1.05rem; display: flex; align-items: center; gap: 0.5rem; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent-2); }
    .nav-links { display: flex; gap: 1rem; font-size: 0.9rem; color: var(--muted); }
    .nav-links a { color: inherit; text-decoration: none; }
    .nav-links a:hover { color: var(--text); }

    .hero { padding: 2.75rem 0 1.5rem; text-align: center; }
    .pill {
      display: inline-flex; align-items: center; gap: 0.45rem;
      padding: 0.35rem 0.85rem; border-radius: 999px;
      background: rgba(79, 140, 255, 0.14); border: 1px solid rgba(79, 140, 255, 0.35);
      color: #b7d0ff; font-size: 0.82rem; font-weight: 600;
    }
    h1 { font-size: clamp(2rem, 4.5vw, 3rem); line-height: 1.12; margin: 1rem auto 0.75rem; max-width: 780px; }
    .hero p { color: var(--muted); max-width: 680px; margin: 0 auto 1.4rem; font-size: 1.02rem; }

    .features {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 0.85rem; margin: 1.25rem 0 2rem;
    }
    .feat {
      background: rgba(18, 23, 34, 0.85); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 1rem;
    }
    .feat strong { display: block; font-size: 0.95rem; margin-bottom: 0.25rem; }
    .feat span { color: var(--muted); font-size: 0.86rem; }

    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 1.35rem; margin-top: 1.25rem;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.25);
    }
    .card-head {
      display: flex; justify-content: space-between; align-items: center;
      gap: 0.75rem; flex-wrap: wrap; margin-bottom: 0.65rem;
    }
    .card-head h2, .card-head h3 { margin: 0; font-size: 1.08rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.85rem; }
    label { display: block; font-size: 0.84rem; color: var(--muted); margin-bottom: 0.3rem; }
    input, select, textarea {
      width: 100%; padding: 0.72rem 0.85rem; border-radius: 10px;
      border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
      font-size: 0.94rem;
    }
    input:focus, select:focus, textarea:focus { outline: 2px solid rgba(79, 140, 255, 0.45); border-color: var(--accent); }
    button {
      border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
      border-radius: 10px; padding: 0.68rem 1rem; font-weight: 600; cursor: pointer;
    }
    button:hover:not(:disabled) { background: #222d42; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-primary {
      background: linear-gradient(135deg, #4f8cff, #2563eb); border: none;
      padding: 0.85rem 1.25rem; font-size: 0.98rem;
    }
    .btn-accent { background: rgba(34, 197, 94, 0.16); border-color: rgba(34, 197, 94, 0.45); color: #86efac; }
    .btn-sm { padding: 0.4rem 0.75rem; font-size: 0.82rem; }

    .status-box {
      display: none; margin-top: 0.9rem; padding: 0.8rem 1rem;
      border-radius: 10px; font-size: 0.9rem; border: 1px solid var(--border);
      background: var(--surface-2); white-space: pre-wrap; word-break: break-word;
    }
    .status-box.info { display: block; border-color: rgba(79, 140, 255, 0.45); color: #c7dcff; }
    .status-box.ok { display: block; border-color: rgba(34, 197, 94, 0.45); color: #a7f3d0; }
    .status-box.err { display: block; border-color: rgba(239, 68, 68, 0.55); color: #fecaca; background: rgba(127, 29, 29, 0.25); }

    .step-banner {
      display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: flex-end;
      background: rgba(79, 140, 255, 0.09); border: 1px solid rgba(79, 140, 255, 0.3);
      border-radius: 12px; padding: 0.95rem;
    }
    .step-banner .field { flex: 1 1 240px; }
    pre {
      white-space: pre-wrap; word-break: break-word;
      background: var(--bg); border: 1px solid var(--border);
      border-radius: 10px; padding: 0.9rem; margin: 0.4rem 0 0.85rem;
      font-size: 0.9rem;
    }
    ul.checklist { margin: 0.5rem 0 0; padding-left: 1.2rem; color: #b7f7cc; font-size: 0.9rem; }
    .history-row {
      display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;
      padding: 0.65rem 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 0.9rem;
    }
    .history-row:last-child { border-bottom: none; }
    footer { text-align: center; color: var(--muted); font-size: 0.85rem; margin-top: 2.5rem; }
  </style>
</head>
<body>
  <div class="container">
    <header class="nav">
      <div class="brand"><span class="dot"></span> SoundOn Release Studio</div>
      <nav class="nav-links">
        <a href="#studio">Studio</a>
        <a href="#rules">SoundOn Rules</a>
        <a href="#history">History</a>
      </nav>
    </header>

    <section class="hero">
      <span class="pill">Google Flow Music · Canva Cover · YouTube EN</span>
      <h1>Generate music prompts first, add your final track title after.</h1>
      <p>Cloudflare Workers + Gemini API with SoundOn compliance: audio ≥ 128 kbps, square JPG cover (3000×3000 px recommended), zero extra text/logos/ads, and English YouTube metadata.</p>
    </section>

    <section class="features" id="rules">
      <div class="feat"><strong>Audio ≥ 128 kbps</strong><span>Defaults to 155 BPM instrumental Phonk-Funk preset; supports custom prompts.</span></div>
      <div class="feat"><strong>Square JPG Cover</strong><span>1400×1400 to 6000×6000 px (3000×3000 px ideal), crisp & unpixelated.</span></div>
      <div class="feat"><strong>Zero Extra Text / Logos</strong><span>Blocks unapproved text, brand logos, social handles, contact info, or ads.</span></div>
      <div class="feat"><strong>2-Step Title Workflow</strong><span>Generate audio prompts first, then inject final track title locally or regenerate.</span></div>
    </section>

    <section id="studio" class="card">
      <div class="card-head">
        <h2>Step 1 — Release & Music Prompt Setup</h2>
        <button class="btn-sm" id="checkHealthBtn" type="button">Check Worker Health</button>
      </div>
      <form id="releaseForm">
        <div class="grid">
          <div><label>Artist Name *</label><input name="artistName" required placeholder="e.g. Nova Drift" /></div>
          <div><label>Track Title (Optional for Step 1)</label><input name="trackTitle" placeholder="Leave blank until audio is generated" /></div>
          <div><label>Label Name</label><input name="labelName" placeholder="e.g. Independent" /></div>
          <div>
            <label>Preset Mode</label>
            <select name="presetMode" id="presetMode">
              <option value="phonk_funk_155" selected>Phonk-Funk 155 BPM (Default)</option>
              <option value="phonk_variants">Phonk-Funk Sibling / Variant</option>
              <option value="custom">Custom Base Prompt / Other Genre</option>
            </select>
          </div>
          <div><label>Genre / Sub-focus *</label><input name="genre" required value="Instrumental Phonk-Funk" /></div>
          <div><label>Mood</label><input name="mood" value="Dark and driven" /></div>
          <div><label>BPM / Tempo</label><input name="bpm" value="155 BPM (4/4)" /></div>
        </div>

        <div id="customPromptBox" style="display:none;margin-top:0.85rem;">
          <label>Custom Base Music Prompt (Overrides Phonk-Funk template)</label>
          <textarea name="customBasePrompt" rows="4" placeholder="Paste your new genre prompt here..."></textarea>
        </div>

        <div style="margin-top:0.85rem;">
          <label>Additional Notes</label>
          <textarea name="notes" rows="2" placeholder="Running mix, dynamic breakdown, no vocals..."></textarea>
        </div>

        <button id="submitBtn" class="btn-primary" style="width:100%;margin-top:1rem;" type="submit">
          Generate Flow Music Prompt & Draft Kit
        </button>
        <div id="statusBox" class="status-box" role="status" aria-live="polite"></div>
      </form>
    </section>

    <section id="result" style="display:none;">
      <div class="card">
        <div class="card-head">
          <h2>Step 2 — Finalize Track Title (Post-Audio)</h2>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button class="btn-sm" id="exportJsonBtn" type="button">Export JSON</button>
            <button class="btn-sm" id="exportTxtBtn" type="button">Export TXT</button>
          </div>
        </div>
        <div class="step-banner">
          <div class="field">
            <label>Final Track Title (exact match with SoundOn metadata)</label>
            <input id="finalTitleInput" placeholder="Enter final song title after Flow Music output..." />
          </div>
          <button class="btn-accent" id="applyLocalBtn" type="button">Apply Title (Instant, 0 Token)</button>
          <button id="regenWithTitleBtn" type="button">Regenerate Cover & YT</button>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>Google Flow Music Prompt</h3><button class="btn-sm" type="button" data-copy="flowPrompt">Copy</button></div>
        <pre id="flowPrompt"></pre>
        <div class="card-head"><h3>Style Control Refinements</h3><button class="btn-sm" type="button" data-copy="flowRefinements">Copy</button></div>
        <pre id="flowRefinements"></pre>
        <pre id="audioNotes"></pre>
      </div>

      <div class="card">
        <div class="card-head"><h3>Canva Cover Prompt (Square JPG, No Extra Text/Logos)</h3><button class="btn-sm" type="button" data-copy="canvaPrompt">Copy</button></div>
        <pre id="canvaPrompt"></pre>
        <div class="card-head"><h3>Negative Prompt</h3><button class="btn-sm" type="button" data-copy="canvaNeg">Copy</button></div>
        <pre id="canvaNeg"></pre>
        <ul class="checklist" id="checklist"></ul>
      </div>

      <div class="card">
        <div class="card-head"><h3>YouTube Post (English)</h3><button class="btn-sm" type="button" data-copy="ytOut">Copy All</button></div>
        <pre id="ytOut"></pre>
      </div>
    </section>

    <section id="history" class="card">
      <div class="card-head"><h3>Recent Generations (Local Browser)</h3><button class="btn-sm" id="clearHistoryBtn" type="button">Clear</button></div>
      <div id="historyList"></div>
    </section>

    <footer>SoundOn Release Studio · Cloudflare Workers + Gemini API</footer>
  </div>

  <script>
    const STORAGE_KEY = "soundon_release_history_v3";
    const form = document.getElementById("releaseForm");
    const submitBtn = document.getElementById("submitBtn");
    const presetMode = document.getElementById("presetMode");
    const customBox = document.getElementById("customPromptBox");
    const finalTitleInput = document.getElementById("finalTitleInput");
    const statusBox = document.getElementById("statusBox");

    let lastMeta = null;
    let lastResult = null;

    function setStatus(type, msg) {
      statusBox.className = "status-box " + type;
      statusBox.textContent = msg;
    }

    presetMode.addEventListener("change", () => {
      customBox.style.display = presetMode.value === "custom" ? "block" : "none";
    });

    document.getElementById("checkHealthBtn").addEventListener("click", async () => {
      setStatus("info", "Checking /api/health...");
      try {
        const res = await fetch("/api/health");
        const data = await res.json();
        setStatus(data.hasKey ? "ok" : "err", JSON.stringify(data, null, 2));
      } catch (err) {
        setStatus("err", "Health check failed: " + (err && err.message ? err.message : String(err)));
      }
    });

    async function copyText(text, btn) {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      const orig = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = orig), 1200);
    }

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      const el = document.getElementById(btn.dataset.copy);
      if (el) copyText(el.textContent || "", btn);
    });

    function formatYtText(yt) {
      return (
        "Title: " + (yt.title || "") + "\n\n" +
        "Description:\n" + (yt.description || "") + "\n\n" +
        "Chapters:\n" + (yt.chapters || []).join("\n") + "\n\n" +
        "Tags: " + (yt.tags || []).join(", ")
      );
    }

    function renderOutput(data) {
      lastResult = data;
      document.getElementById("flowPrompt").textContent = data.google_flow_music_prompt || "";
      document.getElementById("flowRefinements").textContent = (data.flow_style_refinements || [])
        .map((r, i) => (i + 1) + ". " + r).join("\n");
      document.getElementById("audioNotes").textContent = data.audio_compliance_notes || "";
      document.getElementById("canvaPrompt").textContent = data.canva_cover_prompt || "";
      document.getElementById("canvaNeg").textContent = data.canva_negative_prompt || "";

      const ul = document.getElementById("checklist");
      ul.innerHTML = "";
      (data.cover_compliance_checklist || []).forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
      });

      document.getElementById("ytOut").textContent = formatYtText(data.youtube_post || {});
      document.getElementById("result").style.display = "block";
    }

    function saveHistory(meta, data) {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      list.unshift({ id: Date.now(), meta, data });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
      renderHistory();
    }

    function renderHistory() {
      const container = document.getElementById("historyList");
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!list.length) {
        container.innerHTML = "<p style='color:var(--muted);margin:0'>No saved runs yet.</p>";
        return;
      }
      container.innerHTML = "";
      list.forEach((item) => {
        const row = document.createElement("div");
        row.className = "history-row";
        const title = item.meta.trackTitle || "Untitled Track";
        row.innerHTML = "<span><strong>" + title + "</strong> · " + item.meta.artistName + " (" + item.meta.genre + ")</span>";
        const loadBtn = document.createElement("button");
        loadBtn.className = "btn-sm";
        loadBtn.type = "button";
        loadBtn.textContent = "Load";
        loadBtn.onclick = () => {
          lastMeta = item.meta;
          finalTitleInput.value = item.meta.trackTitle || "";
          renderOutput(item.data);
        };
        row.appendChild(loadBtn);
        container.appendChild(row);
      });
    }

    async function callGenerate(payload) {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload)
      });
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Non-JSON response (" + res.status + "): " + text.slice(0, 300));
      }
      if (!res.ok) {
        throw new Error((data.error || "Request failed") + (data.details ? "\n" + String(data.details).slice(0, 400) : ""));
      }
      return data;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      submitBtn.textContent = "Generating...";
      setStatus("info", "Calling /api/generate -> Gemini API...");
      const payload = Object.fromEntries(new FormData(form).entries());
      try {
        const data = await callGenerate(payload);
        lastMeta = payload;
        finalTitleInput.value = payload.trackTitle || "";
        renderOutput(data);
        saveHistory(payload, data);
        const modelInfo = data._meta && data._meta.model ? " (model: " + data._meta.model + ")" : "";
        setStatus("ok", "Generated successfully" + modelInfo + ".");
      } catch (err) {
        setStatus("err", err && err.message ? err.message : String(err));
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Generate Flow Music Prompt & Draft Kit";
      }
    });

    document.getElementById("applyLocalBtn").addEventListener("click", () => {
      const newTitle = finalTitleInput.value.trim();
      if (!lastResult || !newTitle) {
        setStatus("err", "Generate a kit first and enter a final track title.");
        return;
      }
      const oldTitle = (lastMeta?.trackTitle || "").trim();
      const cloned = JSON.parse(JSON.stringify(lastResult));
      const replaceFn = (str) => (oldTitle ? str.replaceAll(oldTitle, newTitle) : str);

      cloned.canva_cover_prompt = replaceFn(cloned.canva_cover_prompt || "");
      if (cloned.youtube_post) {
        cloned.youtube_post.title = oldTitle
          ? replaceFn(cloned.youtube_post.title || "")
          : newTitle + " — " + (cloned.youtube_post.title || "");
        cloned.youtube_post.description = oldTitle
          ? replaceFn(cloned.youtube_post.description || "")
          : "Track: " + newTitle + "\n\n" + (cloned.youtube_post.description || "");
      }
      lastMeta = { ...(lastMeta || {}), trackTitle: newTitle };
      renderOutput(cloned);
      saveHistory(lastMeta, cloned);
      setStatus("ok", "Applied final title locally: " + newTitle);
    });

    const regenBtn = document.getElementById("regenWithTitleBtn");
    regenBtn.addEventListener("click", async () => {
      const newTitle = finalTitleInput.value.trim();
      if (!lastMeta || !newTitle) {
        setStatus("err", "Generate a kit first and enter a final track title.");
        return;
      }
      regenBtn.disabled = true;
      regenBtn.textContent = "Regenerating...";
      setStatus("info", "Regenerating cover & YouTube post with final title...");
      try {
        const payload = { ...lastMeta, trackTitle: newTitle };
        const data = await callGenerate(payload);
        lastMeta = payload;
        renderOutput(data);
        saveHistory(payload, data);
        setStatus("ok", "Regenerated with title: " + newTitle);
      } catch (err) {
        setStatus("err", err && err.message ? err.message : String(err));
      } finally {
        regenBtn.disabled = false;
        regenBtn.textContent = "Regenerate Cover & YT";
      }
    });

    function downloadFile(filename, content, mime) {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }

    document.getElementById("exportJsonBtn").addEventListener("click", () => {
      if (!lastResult) return;
      const slug = (lastMeta?.trackTitle || "release").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      downloadFile(slug + "-soundon.json", JSON.stringify({ meta: lastMeta, output: lastResult }, null, 2), "application/json");
    });

    document.getElementById("exportTxtBtn").addEventListener("click", () => {
      if (!lastResult) return;
      const slug = (lastMeta?.trackTitle || "release").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const txt = [
        "=== GOOGLE FLOW MUSIC PROMPT ===",
        lastResult.google_flow_music_prompt,
        "\n=== STYLE REFINEMENTS ===",
        (lastResult.flow_style_refinements || []).join("\n"),
        "\n=== CANVA COVER PROMPT ===",
        lastResult.canva_cover_prompt,
        "\n=== NEGATIVE PROMPT ===",
        lastResult.canva_negative_prompt,
        "\n=== YOUTUBE POST (EN) ===",
        formatYtText(lastResult.youtube_post || {})
      ].join("\n");
      downloadFile(slug + "-soundon.txt", txt, "text/plain;charset=utf-8");
    });

    document.getElementById("clearHistoryBtn").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      renderHistory();
    });

    renderHistory();
  </script>
</body>
</html>`;
