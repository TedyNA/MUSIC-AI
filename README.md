# SoundOn Release Studio

Cloudflare Worker + Gemini API release kit generator for:
- **Google Flow Music** (defaults to 155 BPM instrumental Phonk-Funk running preset, plus sibling variants & custom base prompts)
- **Canva Cover Art** (SoundOn-compliant square `.jpg`, 1400×1400 to 6000×6000 px, 3000×3000 px recommended, zero extra text/logos/handles/ads)
- **YouTube Post (English)**

## Deploy
1. Push to GitHub (`main`).
2. Connect repo to **Cloudflare Workers** or configure GitHub Secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
3. Add `GEMINI_API_KEY` secret in Cloudflare Worker settings (`npx wrangler secret put GEMINI_API_KEY`).
