import { BASE_PHONK_FUNK_PROMPT, SOUNDON_SYSTEM_PROMPT } from "./prompts";

export interface Env {
  GEMINI_API_KEY: string;
  GEMINI_MODEL?: string;
}

interface ReleaseInput {
  artistName: string;
  trackTitle: string;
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
    if (url.pathname === "/api/generate" && request.method === "POST") {
      return handleGenerate(request, env);
    }
    return new Response(HTML_PAGE, {
      headers: { "content-type": "text/html; charset=utf-8" }
    });
  }
};

async function handleGenerate(request: Request, env: Env): Promise<Response> {
  if (!env.GEMINI_API_KEY) {
    return jsonResponse({ error: "GEMINI_API_KEY is not configured in Worker secrets." }, 500);
  }

  let body: ReleaseInput;
  try {
    body = await request.json<ReleaseInput>();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  if (!body.artistName?.trim() || !body.trackTitle?.trim() || !body.genre?.trim()) {
    return jsonResponse({ error: "artistName, trackTitle, and genre are required." }, 400);
  }

  const mode = body.presetMode || "phonk_funk_155";
  const basePrompt =
    mode === "custom" && body.customBasePrompt?.trim()
      ? body.customBasePrompt.trim()
      : mode === "phonk_variants"
        ? `${BASE_PHONK_FUNK_PROMPT}\n\nVariation directive: explore a sibling sub-genre angle while preserving original hooks, no vocals, and strict SoundOn compliance.`
        : BASE_PHONK_FUNK_PROMPT;

  const userPayload = `
Preset Mode: ${mode}
Base Music Prompt:
${basePrompt}

Release Metadata:
- Artist Name: ${body.artistName.trim()}
- Track / Release Title: ${body.trackTitle.trim()}
- Label Name: ${body.labelName?.trim() || "Independent"}
- Genre / Target Style: ${body.genre.trim()}
- Mood: ${body.mood?.trim() || "Dark and driven"}
- Tempo / BPM: ${body.bpm?.trim() || (mode === "custom" ? "Match genre" : "155 BPM (4/4)")}
- Additional Notes: ${body.notes?.trim() || "None"}

Generate JSON matching the schema with strict SoundOn compliance (audio >= 128 kbps, Canva cover 3000x3000 px square .jpg, zero extra text/logos/handles/ads, YouTube post in English).
`;

  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const geminiRes = await fetch(geminiUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": env.GEMINI_API_KEY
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

  if (!geminiRes.ok) {
    const errText = await geminiRes.text();
    return jsonResponse({ error: "Gemini API error", details: errText }, 502);
  }

  const data = await geminiRes.json<{
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  }>();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    return jsonResponse({ error: "Empty response from Gemini API." }, 502);
  }

  try {
    return jsonResponse(JSON.parse(rawText), 200);
  } catch {
    return jsonResponse({ error: "Failed to parse Gemini JSON output.", raw: rawText }, 502);
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

const HTML_PAGE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>SoundOn Release Studio</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 960px; margin: 2rem auto; padding: 0 1rem; background: #0f1115; color: #e6e8ee; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.75rem; }
    label { display: block; font-size: 0.85rem; color: #a8b0c0; margin-bottom: 0.25rem; }
    input, select, textarea, button { width: 100%; box-sizing: border-box; padding: 0.65rem; border-radius: 8px; border: 1px solid #2b3140; background: #171b22; color: #fff; }
    button { cursor: pointer; font-weight: 600; }
    .btn-primary { margin-top: 1rem; background: #2563eb; border: none; padding: 0.8rem; }
    .btn-copy { width: auto; padding: 0.35rem 0.7rem; font-size: 0.8rem; background: #232a38; border: 1px solid #3a4458; }
    .card { margin-top: 1.25rem; padding: 1rem; border-radius: 10px; background: #171b22; border: 1px solid #2b3140; }
    .card-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
    pre { white-space: pre-wrap; word-break: break-word; background: #0f1115; padding: 0.75rem; border-radius: 8px; border: 1px solid #242a37; margin: 0.5rem 0; }
    .badge { display: inline-block; padding: 0.2rem 0.55rem; border-radius: 999px; background: #163227; color: #6ee7b7; font-size: 0.78rem; margin-right: 0.35rem; }
    .history-item { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0; border-bottom: 1px solid #242a37; font-size: 0.9rem; }
  </style>
</head>
<body>
  <h1>SoundOn Release Studio</h1>
  <p>
    <span class="badge">Audio ≥ 128 kbps</span>
    <span class="badge">Cover 3000×3000 JPG</span>
    <span class="badge">No Extra Text/Logos</span>
    <span class="badge">YouTube EN</span>
  </p>

  <form id="releaseForm" class="card">
    <div class="grid">
      <div><label>Artist Name *</label><input name="artistName" required placeholder="e.g. Nova Drift" /></div>
      <div><label>Track / Release Title *</label><input name="trackTitle" required placeholder="e.g. Midnight Horizon" /></div>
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

    <div id="customPromptBox" style="display:none; margin-top:0.75rem;">
      <label>Custom Base Music Prompt (Optional — overrides Phonk-Funk template)</label>
      <textarea name="customBasePrompt" rows="4" placeholder="Paste your new genre prompt here..."></textarea>
    </div>

    <div style="margin-top:0.75rem;">
      <label>Additional Notes</label>
      <textarea name="notes" rows="2" placeholder="No vocals, strong cowbell hook, running workout..."></textarea>
    </div>
    <button id="submitBtn" class="btn-primary" type="submit">Generate SoundOn Prompts & YouTube Post</button>
  </form>

  <div id="result" style="display:none;">
    <div class="card">
      <div class="card-head"><h3>Google Flow Music Prompt</h3><button class="btn-copy" data-copy="flowPrompt">Copy</button></div>
      <pre id="flowPrompt"></pre>
      <div class="card-head" style="margin-top:0.75rem;"><strong>Style Refinements</strong><button class="btn-copy" data-copy="flowRefinements">Copy</button></div>
      <pre id="flowRefinements"></pre>
      <pre id="audioNotes"></pre>
    </div>

    <div class="card">
      <div class="card-head"><h3>Canva Cover Prompt</h3><button class="btn-copy" data-copy="canvaPrompt">Copy</button></div>
      <pre id="canvaPrompt"></pre>
      <div class="card-head" style="margin-top:0.75rem;"><strong>Negative Prompt</strong><button class="btn-copy" data-copy="canvaNeg">Copy</button></div>
      <pre id="canvaNeg"></pre>
      <ul id="checklist"></ul>
    </div>

    <div class="card">
      <div class="card-head"><h3>YouTube Post (English)</h3><button class="btn-copy" data-copy="ytOut">Copy All</button></div>
      <pre id="ytOut"></pre>
    </div>
  </div>

  <div class="card">
    <h3>Recent Generations (Local)</h3>
    <div id="historyList"></div>
  </div>

  <script>
    const form = document.getElementById("releaseForm");
    const btn = document.getElementById("submitBtn");
    const presetMode = document.getElementById("presetMode");
    const customBox = document.getElementById("customPromptBox");
    const STORAGE_KEY = "soundon_studio_history_v1";

    presetMode.addEventListener("change", () => {
      customBox.style.display = presetMode.value === "custom" ? "block" : "none";
    });

    async function copyText(text, buttonEl) {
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
      const prev = buttonEl.textContent;
      buttonEl.textContent = "Copied!";
      setTimeout(() => (buttonEl.textContent = prev), 1200);
    }

    document.addEventListener("click", (e) => {
      const target = e.target.closest("[data-copy]");
      if (!target) return;
      const el = document.getElementById(target.dataset.copy);
      if (el) copyText(el.textContent || "", target);
    });

    function renderOutput(data) {
      document.getElementById("flowPrompt").textContent = data.google_flow_music_prompt || "";
      document.getElementById("flowRefinements").textContent = (data.flow_style_refinements || []).map((r, i) => (i + 1) + ". " + r).join("\\n");
      document.getElementById("audioNotes").textContent = data.audio_compliance_notes || "";
      document.getElementById("canvaPrompt").textContent = data.canva_cover_prompt || "";
      document.getElementById("canvaNeg").textContent = data.canva_negative_prompt || "";

      const ul = document.getElementById("checklist");
      ul.innerHTML = "";
      (data.cover_compliance_checklist || []).forEach(item => {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
      });

      const yt = data.youtube_post || {};
      document.getElementById("ytOut").textContent =
        "Title: " + (yt.title || "") + "\\n\\n" +
        "Description:\\n" + (yt.description || "") + "\\n\\n" +
        "Chapters:\\n" + (yt.chapters || []).join("\\n") + "\\n\\n" +
        "Tags: " + (yt.tags || []).join(", ");

      document.getElementById("result").style.display = "block";
    }

    function saveAndRenderHistory(meta, data) {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      list.unshift({ id: Date.now(), meta, data });
      const trimmed = list.slice(0, 10);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      renderHistory();
    }

    function renderHistory() {
      const container = document.getElementById("historyList");
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!list.length) {
        container.innerHTML = "<p style='color:#8e96a8'>No saved runs yet.</p>";
        return;
      }
      container.innerHTML = "";
      list.forEach(item => {
        const row = document.createElement("div");
        row.className = "history-item";
        row.innerHTML = "<span><strong>" + item.meta.trackTitle + "</strong> — " + item.meta.artistName + " (" + item.meta.genre + ")</span>";
        const loadBtn = document.createElement("button");
        loadBtn.className = "btn-copy";
        loadBtn.textContent = "Load";
        loadBtn.onclick = () => renderOutput(item.data);
        row.appendChild(loadBtn);
        container.appendChild(row);
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      btn.disabled = true;
      btn.textContent = "Generating...";
      const payload = Object.fromEntries(new FormData(form).entries());
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Request failed");
        renderOutput(data);
        saveAndRenderHistory(payload, data);
      } catch (err) {
        alert(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = "Generate SoundOn Prompts & YouTube Post";
      }
    });

    renderHistory();
  </script>
</body>
</html>`;
