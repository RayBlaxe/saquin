# Voice-over & audio recipe

## TTS decision tree
1. **Edge neural TTS (free, good Indonesian)** — preferred default. `edge-tts` in a venv at `~/.hermes/cache/scratch/ttsvenv/bin/edge-tts`; voices `id-ID-GadisNeural` (female, friendly) / `id-ID-ArdiNeural` (male). If service says `ConnectionClosedBeforeAudio` it is a temporary IP rate-limit: wait 20–60s, retry, or switch voice; don't hammer.
2. **Gemini TTS** (if GEMINI_API_KEY exists in project `.env.local`): models `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts`, voice `Puck`/`Charon`/`Aoede`; natural but slower (~4–7s per line) — trim & atempo or allow longer slots. 4s/call; avoid long multi-call loops without flushing.
3. **ElevenLabs** — best naturalness, requires user's API key. Ask user to save it in a secrets file (e.g. `~/Documents/.saquin-secrets/elevenlabs.txt`), never paste in chat. Same per-line WAV pipeline below.
4. **macOS `say -v Damayanti`** — fallback only (robotic). Avoid for final.
5. Hermes `text_to_speech` tool may fail if edge endpoint DNS is broken; use local `edge-tts` instead.

## Per-line pipeline (fits VO to fixed video timing)
1. Write VO lines one per scene in `vo-lines.txt` with timestamps. Spell for TTS: "Sakuin" (brand), "A I" (AI), "i-wolet" (e-wallet), "lima belas ribu" etc.
2. Generate per line at slightly faster rate, e.g. Edge `--rate=+25%` (Gadis) or `+35%` (Ardi). At 25% Gadis fits a 32s script with lines 2.4–5.0s per slot; apply only tiny `atempo` (≤1.2) to dense lines.
3. Trim leading/trailing silence and compress internal pauses (keep ~0.25s natural pause):
```bash
ffmpeg -y -i line.mp3 -af "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB:stop_periods=-1:stop_duration=0.25:stop_threshold=-45dB,areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,areverse" -ar 48000 -ac 1 line.wav
```
   - `stop_duration=0.10` trims pauses harder (can sound rushed); 0.25 keeps rhythm.
4. Measure with `ffprobe`; compute `slot = next_start - start - 0.15`; if line > slot, apply `atempo = dur/slot` (cap ~1.25). If still longer, rewrite the VO line shorter — don't push tempo beyond 1.3.
5. Mix into video at absolute start times:
```bash
ffmpeg -y -i video-silent.mp4 -i vo/1.wav ... -i vo/9.wav \
 -filter_complex "[1]adelay=100:all=1[a];[2]adelay=3100:all=1[b];...;[a][b]...amix=inputs=9:normalize=0,loudnorm=I=-14:TP=-1.5,apad[vo]" \
 -map 0:v -map "[vo]" -c:v copy -c:a aac -b:a 192k -ar 48000 -t 32 -movflags +faststart final.mp4
```
   (0-based input index: `[1]` = first `-i` after video.)
6. Verify: `ffprobe` duration/streams; `ffmpeg -i final.mp4 -af volumedetect -f null -` → mean ≈ -14 dB, max ≤ -1.5 dB. Deliver both VO and silent versions.

## SFX & music
- Add subtle original SFX only (synthesized whoosh/tick/pop/impact) at accent frames; mix 10–14 dB below VO; avoid clutter.
- Copyrighted/trending music: leave silent variant and tell user to add trending audio in the app (10–20% under VO; ~120 BPM for kinetic cuts).

## Script rhythm tips
- ~65–85 Indonesian words for 30s at energetic promo pace; short sentences; one idea per sentence.
- Wordplay works when meaning lands on the visual ("Uangmu nggak hilang. Cuma pergi nggak bilang." → HILANG/BILANG flip).
- Read aloud with a stopwatch; if a line cannot be said comfortably in its slot at normal speed, fix the script before animating.
