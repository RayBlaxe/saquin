# Motion craft rules (checklist)

Distilled from skills.sh `vibegameengine/video-motion-craft` (Apache-2.0) + reference-film teardown. Apply before rendering and in QA.

## Spine & continuity
- [ ] Declare **one motion spine** in writing (e.g. "one continuous push-through the phone screen with match cuts; Koin leads").
- [ ] Use **one hero transition family** for most scene changes (push-through / match cut / vertical journey); accents allowed once or twice total.
- [ ] Every transition is **motivated** by the VO word or visual logic ("jepret"→flash, "pecah"→split, "satu saku"→converge, "tukang bakso"→calm beat).
- [ ] Motion direction is consistent and predictable; if something enters from left, exit continues left (don't ping-pong).
- [ ] A guide/mascot with a continuous arc (motivation clear: runs away → reports → guides → waves goodbye).

## Per-shot discipline
- [ ] One idea per frame; 1 primary motion + at most 2 supporting micro-motions.
- [ ] Entrances **stagger 3–6 frames**; exits **6–10 frames faster** than entrances.
- [ ] No lone opacity fade: animate 2–3 properties (y/scale/clip/rotate + opacity).
- [ ] Easing only: cubic-bezier / spring-like (e.g. `0.22,1,0.36,1`), **no linear**; settle overshoot small (≤4%).
- [ ] Readable hold **12–20 frames** per beat; CTA/price/URL hold **15–20 frames**.
- [ ] Stills get subtle Ken Burns/breath; background has depth (gradient + grain/vignette), never busy.
- [ ] Max 1–2 highlighted keywords per beat; headline lockup/grid consistent across scenes.
- [ ] No text collisions; safe zones respected (1080×1920: keep key content within ~1080×1400 centered, bottom ~420px clear).

## Rhythm
- [ ] Beat map: HIT → hold/read → build → HIT; change visual every 1.5–2.5s in promo, but don't make every cut a whip.
- [ ] Contrast tempo: fast/snappy for problem/energy, slower calm holds for proof/price.
- [ ] Big payoff once (word flip, reveal, price slam), then calm completion.
- [ ] Scene removal test: if a scene has no unique idea or motion motivation, cut it.

## Background & finish
- [ ] Layer background: base gradient/mesh + subtle grid/checker/grain + vignette + slow drift.
- [ ] Depth: foreground type/UI (sharp + shadow), midground props, background texture.
- [ ] Consistent palette tokens; accents used semantically (highlight ≠ decoration).
- [ ] Subtle original SFX at accent frames (whoosh/tick/pop/impact), 10–14 dB under VO; no copyrighted music.

## Review gate (must pass before delivery)
- [ ] Proof frames at every scene peak inspected via vision/Read; collisions/timing fixed.
- [ ] 10–12 frames extracted from final MP4 inspected; list frame timestamps in `review.md`.
- [ ] At least one real iteration documented (what was wrong in pass 1 → what changed).
- [ ] ffprobe: 1080×1920, 30fps, exact duration, H.264 yuv420p + AAC, faststart; volumedetect mean ≈ -14 dB, peak ≤ -1.5 dB.
- [ ] Muted readability check: every key line readable in a still frame with no audio.
