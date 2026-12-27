import { BASE_PHONK_FUNK_PROMPT, SOUNDON_COVER_RULES } from "./prompts";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return new Response(JSON.stringify({ ok: true, mode: "local-template-no-gemini" }), {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store"
        }
      });
    }

    return new Response(buildHtmlPage(), {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store"
      }
    });
  }
};

function buildHtmlPage(): string {
  const safeBasePrompt = JSON.stringify(BASE_PHONK_FUNK_PROMPT);
  const safeCoverRules = JSON.stringify(SOUNDON_COVER_RULES);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>SoundOn Release Studio — Offline Prompt & Metadata Builder</title>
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
      --danger: #f87171;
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

    .hero { padding: 2.5rem 0 1.35rem; text-align: center; }
    .pill {
      display: inline-flex; align-items: center; gap: 0.45rem;
      padding: 0.35rem 0.85rem; border-radius: 999px;
      background: rgba(79, 140, 255, 0.14); border: 1px solid rgba(79, 140, 255, 0.35);
      color: #b7d0ff; font-size: 0.82rem; font-weight: 600;
    }
    h1 { font-size: clamp(2rem, 4.5vw, 3rem); line-height: 1.12; margin: 1rem auto 0.75rem; max-width: 780px; }
    .hero p { color: var(--muted); max-width: 700px; margin: 0 auto 1.2rem; font-size: 1.02rem; }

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
    button:hover { background: #222d42; }
    .btn-primary {
      background: linear-gradient(135deg, #4f8cff, #2563eb); border: none;
      padding: 0.85rem 1.25rem; font-size: 0.98rem;
    }
    .btn-accent { background: rgba(34, 197, 94, 0.16); border-color: rgba(34, 197, 94, 0.45); color: #86efac; }
    .btn-sm { padding: 0.4rem 0.75rem; font-size: 0.82rem; }

    .step-banner {
      display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: flex-end;
      background: rgba(79, 140, 255, 0.09); border: 1px solid rgba(79, 140, 255, 0.3);
      border-radius: 12px; padding: 0.95rem;
    }
    .step-banner .field { flex: 1 1 260px; }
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
    .toast {
      margin-top: 0.75rem; font-size: 0.9rem; color: #86efac; min-height: 1.25rem;
    }
    .toast.err { color: var(--danger); font-weight: 600; }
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
      <span class="pill">Zero API · Instant Client-Side Builder</span>
      <h1>Generate music prompts first, add your final track title after.</h1>
      <p>No Gemini API required. Builds Google Flow Music prompts, SoundOn-compliant Canva cover prompts, and English YouTube metadata directly in your browser.</p>
    </section>

    <section class="features" id="rules">
      <div class="feat"><strong>Audio ≥ 128 kbps</strong><span>Default 155 BPM instrumental Phonk-Funk running preset + custom prompts.</span></div>
      <div class="feat"><strong>Square JPG Cover</strong><span>1400×1400 to 6000×6000 px (3000×3000 px recommended), crisp & unpixelated.</span></div>
      <div class="feat"><strong>Zero Extra Text / Logos</strong><span>Blocks unapproved text, brand logos, social handles, contact info, or ads.</span></div>
      <div class="feat"><strong>2-Step Title Workflow</strong><span>Generate Flow Music prompt first, then inject final title after audio finishes.</span></div>
    </section>

    <section id="studio" class="card">
      <div class="card-head">
        <h2>Step 1 — Release & Music Prompt Setup</h2>
        <span style="color:var(--muted);font-size:0.84rem;">Track Title is optional until audio is ready</span>
      </div>
      <form id="releaseForm" novalidate>
        <div class="grid">
          <div><label for="artistName">Artist Name *</label><input id="artistName" name="artistName" placeholder="e.g. Nova Drift" /></div>
          <div><label for="trackTitle">Track Title (Optional for Step 1)</label><input id="trackTitle" name="trackTitle" placeholder="Leave blank until audio is ready" /></div>
          <div><label for="labelName">Label Name</label><input id="labelName" name="labelName" placeholder="e.g. Independent" /></div>
          <div>
            <label for="presetMode">Preset Mode</label>
            <select name="presetMode" id="presetMode">
              <option value="phonk_funk_155" selected>Phonk-Funk 155 BPM (Default)</option>
              <option value="phonk_variants">Phonk-Funk Sibling / Variant</option>
              <option value="custom">Custom Base Prompt / Other Genre</option>
            </select>
          </div>
          <div><label for="genre">Genre / Sub-focus *</label><input id="genre" name="genre" value="Instrumental Phonk-Funk" /></div>
          <div><label for="mood">Mood</label><input id="mood" name="mood" value="Dark and driven" /></div>
          <div><label for="bpm">BPM / Tempo</label><input id="bpm" name="bpm" value="155 BPM (4/4)" /></div>
        </div>

        <div id="customPromptBox" style="display:none;margin-top:0.85rem;">
          <label for="customBasePrompt">Custom Base Music Prompt (Overrides Phonk-Funk template)</label>
          <textarea id="customBasePrompt" name="customBasePrompt" rows="4" placeholder="Paste your new genre prompt here..."></textarea>
        </div>

        <div style="margin-top:0.85rem;">
          <label for="notes">Additional Notes</label>
          <textarea id="notes" name="notes" rows="2" placeholder="Running mix, dynamic breakdown, no vocals..."></textarea>
        </div>

        <button id="generateBtn" class="btn-primary" style="width:100%;margin-top:1rem;" type="submit">
          Build Release Kit (Instant)
        </button>
        <div id="toast" class="toast" role="alert" aria-live="polite"></div>
      </form>
    </section>

    <section id="result" style="display:none;">
      <div class="card">
        <div class="card-head">
          <h2>Step 2 — Finalize Track Title (Post-Audio)</h2>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button class="btn-sm" type="button" id="exportJsonBtn">Export JSON</button>
            <button class="btn-sm" type="button" id="exportTxtBtn">Export TXT</button>
          </div>
        </div>
        <div class="step-banner">
          <div class="field">
            <label for="finalTitleInput">Final Track Title (exact match with SoundOn metadata)</label>
            <input id="finalTitleInput" placeholder="Enter final track title after Flow Music output..." />
          </div>
          <button class="btn-accent" type="button" id="applyTitleBtn">Apply Title & Rebuild</button>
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
      <div class="card-head"><h3>Recent Releases (Local Browser)</h3><button class="btn-sm" type="button" id="clearHistoryBtn">Clear</button></div>
      <div id="historyList"></div>
    </section>

    <footer>SoundOn Release Studio · Cloudflare Workers (Offline Builder)</footer>
  </div>

  <script>
    (function () {
      const BASE_PROMPT = ${safeBasePrompt};
      const COVER_RULES = ${safeCoverRules};
      const STORAGE_KEY = "soundon_offline_history_v2";
      const NL = String.fromCharCode(10);

      const form = document.getElementById("releaseForm");
      const presetMode = document.getElementById("presetMode");
      const customBox = document.getElementById("customPromptBox");
      const finalTitleInput = document.getElementById("finalTitleInput");
      const toast = document.getElementById("toast");

      let currentMeta = null;
      let currentKit = null;

      function showToast(msg, isError) {
        toast.textContent = msg;
        toast.className = isError ? "toast err" : "toast";
      }

      presetMode.addEventListener("change", function () {
        customBox.style.display = presetMode.value === "custom" ? "block" : "none";
      });

      function buildKit(meta) {
        const artist = (meta.artistName || "").trim();
        const title = (meta.trackTitle || "").trim() || "Untitled Track";
        const label = (meta.labelName || "").trim() || "Independent";
        const genre = (meta.genre || "Instrumental Phonk-Funk").trim();
        const mood = (meta.mood || "Dark and driven").trim();
        const bpm = (meta.bpm || "155 BPM (4/4)").trim();
        const notes = (meta.notes || "").trim();

        let base = BASE_PROMPT;
        if (meta.presetMode === "custom" && (meta.customBasePrompt || "").trim()) {
          base = meta.customBasePrompt.trim();
        } else if (meta.presetMode === "phonk_variants") {
          base = BASE_PROMPT + NL + NL + "Sub-genre variation: " + genre + " (" + mood + ", " + bpm + ").";
        }

        const flowLines = [
          base,
          "",
          "Release context: " + artist + " - " + title + " (" + genre + ", " + mood + ", " + bpm + ").",
          notes ? "Notes: " + notes : "",
          "Export requirement: audio bitrate must NOT be lower than 128 kbps (320 kbps or WAV master recommended)."
        ].filter(Boolean);

        const refinements = [
          "Raise or lower BPM slightly (+/-3-5 BPM) in Flow Music style controls to match cadence.",
          "Extend total duration to 2:30-3:30 with a longer mid-track break before the final drop.",
          "Boost low-end clarity and transient punch while keeping instrumental-only arrangement.",
          "Trim outro tail cleanly for seamless SoundOn distribution."
        ];

        const textAllowList = label !== "Independent"
          ? 'ONLY exact metadata text if included: "' + artist + '" and "' + title + '" (label: "' + label + '").'
          : 'ONLY exact metadata text if included: "' + artist + '" and "' + title + '".';

        const canvaPrompt = [
          "Create a sharp, high-contrast square album cover in Canva (3000x3000 px, export as .jpg).",
          "Visual direction: " + mood + " " + genre + " aesthetic tailored for running sessions, bold geometric lighting, dynamic motion grain, zero blur or pixelation.",
          textAllowList,
          "Strictly NO extra taglines, NO brand logos, NO social media handles, NO contact info, NO store names, NO ads."
        ].join(NL);

        const canvaNeg = "extra text, subtitles, watermarks, brand logos, third-party logos, @handles, QR codes, contact info, addresses, ads, blur, low resolution, pixelation, non-square crop";

        const ytTitle = title + " - " + artist + " (" + bpm + " " + genre + " Instrumental)";
        const ytDesc = [
          "Original instrumental " + genre + " track by " + artist + " built for running sessions.",
          "Tempo: " + bpm + " | Mood: " + mood + " | Label: " + label,
          "Instrumental only - no vocals, no lyrics, no vocal chops, no uncleared samples.",
          notes ? "Production notes: " + notes : "",
          "Audio quality target: >= 128 kbps (320 kbps / lossless master)."
        ].filter(Boolean).join(NL);

        const ytChapters = [
          "0:00 Intro",
          "0:20 Main Groove",
          "1:10 Break & Build",
          "1:45 Final Drive",
          "2:35 Clean Ending"
        ];

        const ytTags = [
          genre.toLowerCase(),
          "running music",
          "instrumental",
          bpm.toLowerCase(),
          artist.toLowerCase(),
          "no vocals",
          "workout mix"
        ];

        return {
          google_flow_music_prompt: flowLines.join(NL),
          flow_style_refinements: refinements,
          audio_compliance_notes: "SoundOn Audio Rule: Bitrate must NOT be lower than 128 kbps (recommend 320 kbps MP3/WAV master).",
          canva_cover_prompt: canvaPrompt,
          canva_negative_prompt: canvaNeg,
          cover_compliance_checklist: COVER_RULES,
          youtube_post: {
            title: ytTitle,
            description: ytDesc,
            chapters: ytChapters,
            tags: ytTags
          }
        };
      }

      function formatYt(yt) {
        return [
          "Title: " + (yt.title || ""),
          "",
          "Description:",
          yt.description || "",
          "",
          "Chapters:",
          (yt.chapters || []).join(NL),
          "",
          "Tags: " + (yt.tags || []).join(", ")
        ].join(NL);
      }

      function renderKit(meta, kit, shouldScroll) {
        currentMeta = meta;
        currentKit = kit;
        finalTitleInput.value = meta.trackTitle || "";

        document.getElementById("flowPrompt").textContent = kit.google_flow_music_prompt;
        document.getElementById("flowRefinements").textContent = kit.flow_style_refinements
          .map(function (r, i) { return (i + 1) + ". " + r; }).join(NL);
        document.getElementById("audioNotes").textContent = kit.audio_compliance_notes;
        document.getElementById("canvaPrompt").textContent = kit.canva_cover_prompt;
        document.getElementById("canvaNeg").textContent = kit.canva_negative_prompt;

        const ul = document.getElementById("checklist");
        ul.innerHTML = "";
        kit.cover_compliance_checklist.forEach(function (item) {
          const li = document.createElement("li");
          li.textContent = item;
          ul.appendChild(li);
        });

        document.getElementById("ytOut").textContent = formatYt(kit.youtube_post);
        const resultEl = document.getElementById("result");
        resultEl.style.display = "block";
        if (shouldScroll) {
          resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }

      function saveHistory(meta, kit) {
        try {
          const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
          list.unshift({ id: Date.now(), meta: meta, kit: kit });
          localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 15)));
          renderHistory();
        } catch (_e) {}
      }

      function renderHistory() {
        const box = document.getElementById("historyList");
        let list = [];
        try {
          list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        } catch (_e) {}
        if (!list.length) {
          box.innerHTML = "<p style='color:var(--muted);margin:0'>No saved releases yet.</p>";
          return;
        }
        box.innerHTML = "";
        list.forEach(function (item) {
          const row = document.createElement("div");
          row.className = "history-row";
          const t = item.meta.trackTitle || "Untitled Track";
          row.innerHTML = "<span><strong>" + t + "</strong> · " + item.meta.artistName + " (" + item.meta.genre + ")</span>";
          const btn = document.createElement("button");
          btn.className = "btn-sm";
          btn.type = "button";
          btn.textContent = "Load";
          btn.onclick = function () { renderKit(item.meta, item.kit, true); };
          row.appendChild(btn);
          box.appendChild(row);
        });
      }

      async function copyText(text, btn) {
        try {
          await navigator.clipboard.writeText(text);
        } catch (_e) {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        const prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(function () { btn.textContent = prev; }, 1200);
      }

      document.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-copy]");
        if (!btn) return;
        const el = document.getElementById(btn.dataset.copy);
        if (el) copyText(el.textContent || "", btn);
      });

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const meta = Object.fromEntries(new FormData(form).entries());
        if (!(meta.artistName || "").trim()) {
          showToast("Artist Name is required before building the release kit.", true);
          document.getElementById("artistName").focus();
          return;
        }
        if (!(meta.genre || "").trim()) {
          showToast("Genre is required.", true);
          document.getElementById("genre").focus();
          return;
        }
        const kit = buildKit(meta);
        renderKit(meta, kit, true);
        saveHistory(meta, kit);
        showToast("Release kit built locally (no API call).", false);
      });

      document.getElementById("applyTitleBtn").addEventListener("click", function () {
        if (!currentMeta) {
          showToast("Generate a release kit first.", true);
          return;
        }
        const updated = Object.assign({}, currentMeta, { trackTitle: finalTitleInput.value.trim() });
        const kit = buildKit(updated);
        renderKit(updated, kit, false);
        saveHistory(updated, kit);
        showToast("Updated cover prompt & YouTube post with final title.", false);
      });

      function downloadFile(name, content, mime) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.click();
        URL.revokeObjectURL(url);
      }

      document.getElementById("exportJsonBtn").addEventListener("click", function () {
        if (!currentKit) return;
        const slug = (currentMeta && currentMeta.trackTitle ? currentMeta.trackTitle : "release")
          .toLowerCase().replace(/[^a-z0-9]+/g, "-");
        downloadFile(slug + "-soundon.json", JSON.stringify({ meta: currentMeta, kit: currentKit }, null, 2), "application/json");
      });

      document.getElementById("exportTxtBtn").addEventListener("click", function () {
        if (!currentKit) return;
        const slug = (currentMeta && currentMeta.trackTitle ? currentMeta.trackTitle : "release")
          .toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const txt = [
          "=== GOOGLE FLOW MUSIC PROMPT ===",
          currentKit.google_flow_music_prompt,
          NL + "=== STYLE REFINEMENTS ===",
          currentKit.flow_style_refinements.join(NL),
          NL + "=== CANVA COVER PROMPT ===",
          currentKit.canva_cover_prompt,
          NL + "=== NEGATIVE PROMPT ===",
          currentKit.canva_negative_prompt,
          NL + "=== YOUTUBE POST (EN) ===",
          formatYt(currentKit.youtube_post)
        ].join(NL);
        downloadFile(slug + "-soundon.txt", txt, "text/plain;charset=utf-8");
      });

      document.getElementById("clearHistoryBtn").addEventListener("click", function () {
        try { localStorage.removeItem(STORAGE_KEY); } catch (_e) {}
        renderHistory();
      });

      renderHistory();
    })();
  </script>
</body>
</html>`;
}
