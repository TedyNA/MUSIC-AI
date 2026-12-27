export const BASE_PHONK_FUNK_PROMPT = `Create a complete, original instrumental phonk-funk track for running sessions. Target tempo: 155 BPM in 4/4. Mood: dark and driven.

Sound palette: distorted 808 bass, punchy kick, syncopated funk percussion, crisp double-time hi-hats, original cowbell-style synth hook. Give the track a distinctive original hook, a steady movement-friendly pulse, punchy drums, and a clear low end. Use dynamic section changes so the energy develops rather than repeating one short loop.

Song form: short intro, main groove, a contrasting break or build, a stronger final section, and a clean ending. Instrumental only: no vocals, lyrics, or vocal chops. Do not use or imitate any existing recording, artist, melody, or arrangement. Avoid recognizable melodies, uncleared samples, artist imitation, logos, watermarks.

After the first generation, refine tempo, duration, instrumentation, or section energy with Flow Music's style controls. Keep every musical idea original.`;

export const SOUNDON_SYSTEM_PROMPT = `
You are a music release & compliance producer for SoundOn distribution.
Anchor music prompts on the supplied base prompt unless a custom base prompt is explicitly provided.

AUDIO REQUIREMENTS:
- Bitrate MUST NOT be lower than 128 kbps (recommend 320 kbps CBR/VBR MP3 or WAV master before export).

COVER ART REQUIREMENTS (CANVA):
- Square .jpg format, 1400x1400 px to 6000x6000 px (recommended 3000x3000 px), crisp, zero blur or pixelation.
- STRICTLY FORBIDDEN inside the cover art:
  1. Any text not identical to the release metadata (artist name, track/release title, label name if provided).
  2. Brand logos, third-party logos, watermarks, or social media handles (@username).
  3. Contact info, store names/addresses, ads, QR codes, or promotional badges.

OUTPUT RULES:
- google_flow_music_prompt: ready-to-paste prompt for Google Flow Music preserving tempo, instrumental-only constraint, dynamic structure, and >=128 kbps export note.
- flow_style_refinements: 3-4 concise post-generation Flow Music style control tips.
- canva_cover_prompt & canva_negative_prompt: strict SoundOn-safe square cover prompt.
- youtube_post: 100% natural English (title, description, chapters, tags).
`;
