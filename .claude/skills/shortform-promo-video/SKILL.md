---
name: shortform-promo-video
version: 1.0.0
author: Ray / Hermes
license: MIT
description: Use when making short-form product promo videos.
metadata:
  hermes:
    tags: [video, promo, motion-graphics, tiktok, reels, shorts]
    related_skills: [video-reference-teardown, saquin-app]
---

# Short-form product promo video (Reels / TikTok / Shorts / X)

## When to Use
Use for any promo video task: scripting, motion graphics, UI mockups, VO, editing revisions ("gerakannya chaotic", "kurang wow"), or briefing a coding agent (Claude Code / Codex) to render one. Also use when a reference video must be turned into concrete direction (pair with `video-reference-teardown`).

## Core principle

A promo is **one continuous, intentional journey**, not a bag of animation tricks. The viewer must always know where to look, read one idea per beat, and remember one line + one price/URL. Energy comes from **rhythm and contrast** (fast problem → clean reveal → calm proof → held CTA), not from everything moving at once.

Before touching code: read `references/style-modes.md`, `references/motion-rules.md`, `references/voiceover-audio.md`. If the user supplied reference videos, run the **video-reference-teardown** skill first (or read that skill's `references/reference-library.md` for the 5 studied refs).

## Format modes (pick ONE before designing)

| Mode | Feel | Best for | Reference |
|---|---|---|---|
| **Editorial Warm** | calm, premium, human; cream bg, serif headline + sans UI, floating soft cards, long holds | trust-led product film, finance/health | Claude Personal Finance |
| **Manifesto Dark** | black void, one real UI object/sentence per beat, typewriter cursor, contrast warm moment vs chaos, white flash | problem→thesis films, behavior apps | Threshold |
| **White Canvas Viral** | clean white, short bold fragment captions, open loop → reveal → stat → benefit → proof → held end card, dark UI interrupt | 30–60s Shorts, cold traffic | InsiderForce (JCode) |
| **Playful System** | editorial cream + warm accent, fixed corner props/mascot, progressive UI reveal, inline semantic highlights | feature launches, developer tools | Mistral Voxtral |
| **Kinetic App Promo** | real app UI assembling itself, type landing on VO beats, one mascot/guide, match cuts | app demo, feature montage | SaquIn v2/v3 + Loan365 |
| **Kinetic Explainer** | dark stage, big 3D keyword, cutaway/POV inserts every 5–15s, pattern-interrupt overlays, deadpan humor | longer explainers/build-in-public | HTX Studio |

Do not blend 3 modes. Borrow devices from others deliberately (e.g. one dark interrupt inside White Canvas).

## Workflow

1. **Intent & backing context first.** Fill `templates/video-brief.md`: audience, platform/aspect, sound-off-first rule, emotional promise, what must be remembered, facts/price (from source of truth — never invent), constraints, output spec, QA loop. Write it to `~/.hermes/cache/scratch/brief-<name>.md` before any creative work.
2. **References.** Pick 2–3 reference videos and extract *transferable devices*, not surface aesthetics. For each: hook, structure, motion spine, typography, pacing, sound. Note what NOT to copy.
3. **Script.** One beat per 2–5s; wordplay/diction in Indonesian conversational "kamu"; on-screen text ≤ 6 words per card; VO 60–85 words for 30s. Use `templates/storyboard.md` (timecode, visual, on-screen text, VO, SFX, transition, motion).
4. **Truth & assets.** Use real UI mockups (never invent numbers/UI), real prices from code, no fake testimonials/stats. Vertical 1080×1920: keep critical text inside ~1080×1400 centered; avoid bottom ~420px and top ~120px (platform UI). Brand palette/logo must match app.
5. **Motion design.** Declare one **motion spine** (e.g. push-through/match-cut journey with a guide mascot, or vertical scroll journey). Obey `references/motion-rules.md`: ease curves only, 3–6 frame stagger, exit faster than enter, hold 12–20 frames on readable beats, one hero technique per shot, background depth/grain, no simultaneous chaos.
6. **VO.** Generate natural Indonesian neural voice with Edge TTS (`id-ID-GadisNeural` female / `id-ID-ArdiNeural` male) — detail + exact ffmpeg recipe in `references/voiceover-audio.md`. Never use macOS `say` for final unless nothing else works (robotic). ElevenLabs only if user supplies key via vault/secrets file (never ask for it in chat).
7. **Render & iterate.** Proof frames first (mid/peak of every scene) → LOOK at them with vision/Read → fix collisions/timing → full render → extract 10–12 frames from the final MP4 → review against checklist → fix again. Never deliver an unchecked render.
8. **Deliverables & record.** Final MP4 with VO + silent variant for trending audio, `cover.jpg`, `storyboard.jpg`, `captions.srt`, `SCRIPT.md`, `README.md`, `review.md` (frames checked + what changed). Update this skill/reference library if a new lesson is learned.

## One-minute motion laws (full list in references/motion-rules.md)

- One spine, one hero transition family; max 1–2 whips in the whole film (not every scene).
- Per scene: 1 primary motion + ≤2 supporting; entrances stagger 3–6 frames; exits 6–10 frames faster; every entrance animates ≥2 properties (y/scale/clip + opacity), never a lone fade; all eases, no linear.
- Motion must be **motivated** by the VO word ("jepret" → shutter flash/match cut, "pecah" → bill splits cleanly, "satu saku" → logos converge in one wave).
- Hold readable beats 12–20 frames; CTA + price hold 15–20 frames; still images get slow Ken Burns/breath.
- One idea per frame; 1–2 highlighted keywords per beat; consistent grid/typography lockups; layered background (gradient + subtle grain/vignette), never busy.
- Mascot/guide has clear motivation and continuous arc; don't move it plus 5 objects independently.

## Pitfalls

- **Chaotic motion** = whips in random directions every scene + 5 objects flying at once. Fix flow before adding more effects.
- **Robotic voice** = macOS `say` default. Use Edge neural/Gemini/ElevenLabs; fit lines by trimming pauses + tiny atempo (≤1.2), not by speeding to 1.5x.
- **Fake claims** ("most powerful", fabricated stats/testimonials/ratings). Use true product facts or verifiable comparisons.
- **Unreadable muted**: captions must be burned-in and readable with sound off.
- **Ignoring safe zones**: price/URL under platform captions/buttons.
- **Unchecked render**: always inspect frames (script errors silently ship).
- **Changing timing without VO**: if scene length changes, regenerate/mix VO and subtitles.
- **Copyright**: no ripped music; leave silent variant + tell user to add trending audio in-app; subtle original SFX only.

## Supporting files

- `references/style-modes.md` — cues & borrow-list for all 6 modes + palette/type/pacing recipes.
- `references/motion-rules.md` — motion craft checklist distilled from skills.sh `video-motion-craft` + reference films.
- `references/voiceover-audio.md` — Edge/Gemini/ElevenLabs/macOS TTS decision tree + ffmpeg trim/fit/mix commands.
- `references/saquin-pipeline.md` — concrete SaquIn repo assets, renderer, mockup regeneration & deploy steps.
- `templates/video-brief.md` — intent + backing context + output spec + QA loop brief for agents.
- `templates/storyboard.md` — scene table template.
