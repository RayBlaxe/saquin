# SaquIn promo video pipeline (repo specifics)

Repo: `/Users/ray/Documents/saquin` (live https://saquin.rapikan.id).

## Assets
- Real UI mockups (landing + promo): `public/mockups/{hero-phone,split-bill-phone,ai-advisor-phone,devices}.webp`.
- Mockup greeting uses **"Halo, Quin"** (not a personal name). Source screenshots: `.mockup-shots/*.png` (gitignored) — patched from `~/.hermes/cache/scratch/shots/`; regenerate with `node scripts/compose-mockups.js` then `node scripts/compose-og.js`, `node marketing/scripts/make-slides.js`, `node marketing/scripts/make-video.js`, `node marketing/profile/scripts/make-profile-kit.js`.
- OG share image: `public/og/saquin-og.png`.

## Video folders
- `marketing/video/` — v1 23s silent draft.
- `marketing/video-v2/` — 32s wordplay promo; script "Uangmu nggak hilang. Cuma pergi nggak bilang."; natural VO (`vo/1.wav`–`9.wav`, Edge `id-ID-GadisNeural` +25%), `saquin-promo-v2-9x16-vo.mp4` & silent, `SCRIPT.md`, `captions.srt`, `cover.jpg`, `storyboard.jpg`, generator in `scripts/`.
- `marketing/video-v3/` — flow/movement redesign applying `video-motion-craft` (same 32s timeline & VO starts `[0.1,3.1,6.1,9.1,12.1,16.1,20.1,23.1,28.1]`), natural VO + optional subtle SFX, review notes.
- `marketing/video-v2/vo/` 48 kHz mono WAVs are the canonical VO lines for the 32s timeline.

## Pipeline facts
- Renderer: custom sharp frame compositing + ffmpeg (no Remotion installed); 960 frames at 30fps takes several minutes — iterate with proof frames first.
- TTS helper: `~/.hermes/cache/scratch/ttsvenv/bin/edge-tts`; trim filter & mix commands in `voiceover-audio.md`.
- Briefs for Claude Code lanes live in `~/.hermes/cache/scratch/brief-video*.md`; worktrees `../saquin-wt-videoN` branch `phase/videoN`; Claude Code can read skill files from `~/.hermes/cache/scratch/skill-video-motion-craft/` and `marketing/video-playbook/`.
- Never commit raw `.mockup-shots/`, `vo-edge/`, or secrets.
