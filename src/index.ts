import { SOUNDON_SYSTEM_PROMPT } from "./prompts";

export interface Env {
  GEMINI_API_KEY: string;
}

interface ReleaseInput {
  artistName: string;
  trackTitle: string;
  labelName?: string;
  genre: string;
  mood: string;
  bpm?: string;
  language?: string;
  notes?: string;
}

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    google_flow_music_prompt: { type: "STRING" },
    audio_compliance_notes: { type: "STRING" },
    canva_cover_prompt: { type: "STRING" },
    canva_negative_prompt: { type: "STRING" },
    cover_compliance_checklist: {
      type: "ARRAY",
      items: { type: "STRING" }
    },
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

  const userPayload = `
Release Metadata:
- Artist Name: ${body.artistName.trim()}
- Track / Release Title: ${body.trackTitle.trim()}
- Label Name: ${body.labelName?.trim() || "Independent"}
- Genre: ${body.genre.trim()}
- Mood: ${body.mood?.trim() || "Balanced"}
- BPM / Tempo: ${body.bpm?.trim() || "Auto"}
- Additional Notes: ${body.notes?.trim() || "None"}

Produce the JSON output following the schema. Ensure:
1. Google Flow Music prompt specifies clean mastering and export >= 128 kbps (recommend 320 kbps).
2. Canva cover prompt specifies 3000x3000 px square .jpg (within 1400x1400 to 6000x6000 px), zero extra text, zero logos/handles, zero contact/ad info.
3. YouTube post is 100% in English.
`;

  const geminiUrl =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

  const geminiRes = await fetch(geminiUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": env.GEMINI_API_KEY
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SOUNDON_SYSTEM_PROMPT }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPayload }]
        }
      ],
      generationConfig: {
        temperature: 0.7,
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
    const parsed = JSON.parse(rawText);
    return jsonResponse(parsed, 200);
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
  <title>SoundOn Release Studio — Gemini + CF Worker</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 920px; margin: 2rem auto; padding: 0 1rem; background: #0f1115; color: #e6e8ee; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; }
    label { display: block; font-size: 0.85rem; color: #a8b0c0; margin-bottom: 0.25rem; }
    input, textarea, button { width: 100%; box-sizing: border-box; padding: 0.65rem; border-radius: 8px; border: 1px solid #2b3140; background: #171b22; color: #fff; }
    button { margin-top: 1rem; background: #2563eb; border: none; font-weight: 600; cursor: pointer; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .card { margin-top: 1.25rem; padding: 1rem; border-radius: 10px; background: #171b22; border: 1px solid #2b3140; }
    pre { white-space: pre-wrap; word-break: break-word; background: #0f1115; padding: 0.75rem; border-radius: 8px; border: 1px solid #242a37; }
    .badge { display: inline-block; padding: 0.2rem 0.5rem; border-radius: 999px; background: #163227; color: #6ee7b7; font-size: 0.78rem; }
  </style>
</head>
<body>
  <h1>SoundOn Release Studio</h1>
  <p><span class="badge">Audio ≥ 128 kbps</span> <span class="badge">Cover 3000×3000 JPG (No Extra Text/Logos)</span> <span class="badge">YouTube EN</span></p>

  <form id="releaseForm" class="card">
    <div class="grid">
      <div><label>Artist Name *</label><input name="artistName" required placeholder="e.g. Nova Drift" /></div>
      <div><label>Track / Release Title *</label><input name="trackTitle" required placeholder="e.g. Midnight Horizon" /></div>
      <div><label>Label Name</label><input name="labelName" placeholder="e.g. Independent" /></div>
      <div><label>Genre *</label><input name="genre" required placeholder="e.g. Synthwave / Lo-Fi" /></div>
      <div><label>Mood</label><input name="mood" placeholder="e.g. Dreamy, nostalgic" /></div>
      <div><label>BPM / Tempo</label><input name="bpm" placeholder="e.g. 108 BPM" /></div>
    </div>
    <div style="margin-top:0.75rem">
      <label>Additional Notes</label>
      <textarea name="notes" rows="2" placeholder="Instrumental only, warm analog pads..."></textarea>
    </div>
    <button id="submitBtn" type="submit">Generate SoundOn Prompts & YouTube Post</button>
  </form>

  <div id="result" style="display:none">
    <div class="card"><h3>Google Flow Music Prompt</h3><pre id="flowPrompt"></pre><pre id="audioNotes"></pre></div>
    <div class="card"><h3>Canva Cover Prompt (SoundOn Safe)</h3><pre id="canvaPrompt"></pre><label>Negative Prompt</label><pre id="canvaNeg"></pre><ul id="checklist"></ul></div>
    <div class="card"><h3>YouTube Post (English)</h3><pre id="ytOut"></pre></div>
  </div>

  <script>
    const form = document.getElementById("releaseForm");
    const btn = document.getElementById("submitBtn");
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

        document.getElementById("flowPrompt").textContent = data.google_flow_music_prompt;
        document.getElementById("audioNotes").textContent = data.audio_compliance_notes;
        document.getElementById("canvaPrompt").textContent = data.canva_cover_prompt;
        document.getElementById("canvaNeg").textContent = data.canva_negative_prompt;

        const ul = document.getElementById("checklist");
        ul.innerHTML = "";
        (data.cover_compliance_checklist || []).forEach(item => {
          const li = document.createElement("li");
          li.textContent = item;
          ul.appendChild(li);
        });

        const yt = data.youtube_post;
        document.getElementById("ytOut").textContent =
          "Title: " + yt.title + "\\n\\n" +
          "Description:\\n" + yt.description + "\\n\\n" +
          "Chapters:\\n" + (yt.chapters || []).join("\\n") + "\\n\\n" +
          "Tags: " + (yt.tags || []).join(", ");

        document.getElementById("result").style.display = "block";
      } catch (err) {
        alert(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = "Generate SoundOn Prompts & YouTube Post";
      }
    });
  </script>
</body>
</html>`;
