import { BASE_PHONK_FUNK_PROMPT, SOUNDON_SYSTEM_PROMPT } from "./prompts";

// Di dalam RESPONSE_SCHEMA.properties tambahkan:
// flow_style_refinements: { type: "ARRAY", items: { type: "STRING" } },
// Dan masukkan "flow_style_refinements" ke required.

const userPayload = `
Base Template:
${BASE_PHONK_FUNK_PROMPT}

Release Metadata:
- Artist Name: ${body.artistName.trim()}
- Track / Release Title: ${body.trackTitle.trim()}
- Label Name: ${body.labelName?.trim() || "Independent"}
- Genre Override / Sub-focus: ${body.genre.trim()}
- Mood: ${body.mood?.trim() || "Dark and driven"}
- BPM / Tempo: ${body.bpm?.trim() || "155 BPM (4/4)"}
- Additional Notes: ${body.notes?.trim() || "Instrumental running mix"}

Return JSON matching the schema:
1. google_flow_music_prompt: full ready-to-paste prompt for Google Flow Music preserving 155 BPM, 4/4, instrumental-only, dynamic form, and >=128 kbps export note.
2. flow_style_refinements: 3-4 concise post-generation Flow Music style control adjustments (tempo/duration, low-end/percussion energy, break-to-climax contrast).
3. canva_cover_prompt & canva_negative_prompt: 3000x3000 px square .jpg, zero extra text, zero logos/handles/ads.
4. youtube_post: 100% English Title, Description (mentioning 155 BPM running instrumental & no vocals), Chapters, Tags.
`;

// Gunakan model sesuai ketersediaan akun Anda (mis. gemini-3.5-flash-lite / gemini-2.5-flash)
const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
