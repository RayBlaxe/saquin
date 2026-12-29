# SaquIn promo v2 (Shorts / Reels / TikTok)

| File | Isi |
|---|---|
| `saquin-promo-v2-9x16.mp4` | 1080×1920, 32 detik, 30 fps, H.264 + track AAC hening |
| `cover.jpg` | Sampul 1080×1920 |
| `storyboard.jpg` | 10 frame kunci |
| `SCRIPT.md` | Hook, adegan, arahan VO, SFX, caption, hashtag |
| `vo-lines.txt` | Baris VO untuk TTS, satu per adegan |
| `captions.srt` | Subtitle untuk diunggah terpisah |
| `scripts/` | Generator |

## Render ulang

Dari root repo (butuh `sharp` dari repo dan ffmpeg di `/opt/homebrew/bin`, atau set `FFMPEG`):

```bash
node marketing/video-v2/scripts/make-video-v2.js               # semua file
node marketing/video-v2/scripts/make-video-v2.js --text        # vo-lines.txt + captions.srt saja
node marketing/video-v2/scripts/make-video-v2.js --at=2.7,19   # intip detik tertentu (disimpan di folder temp)
```

- `timeline.js`: teks dan waktu VO, sumber untuk `vo-lines.txt` dan `captions.srt`.
- `scenes.js`: isi, teks, dan waktu tiap adegan.
- `art.js`: Si Koin, properti, potongan mockup.
- `engine.js`: penggerak gambar.

Kalau teks VO diganti, ubah juga teks besarnya di `scenes.js`. Font tampilan Avenir Next Heavy (bawaan macOS); di komputer lain hasilnya bisa beda.

## Pasang VO

Di `vo-lines.txt`, SaquIn sengaja ditulis "Sakuin", AI jadi "A I", dan e-wallet jadi "i-wolet" supaya TTS membacanya benar. Subtitle tetap memakai ejaan asli.

Waktu tiap baris dihitung dari jumlah suku kata, belum dicoba dengan suara TTS. Dengarkan dulu hasilnya. Baris 8 (detik 23 sampai 28) paling padat; kalau kepanjangan, naikkan kecepatan TTS sekitar 5 sampai 10%.

Simpan satu file per baris sebagai `vo/1.wav` sampai `vo/9.wav`, potong hening di depannya, lalu:

```bash
cd marketing/video-v2
ffmpeg -i saquin-promo-v2-9x16.mp4 \
  -i vo/1.wav -i vo/2.wav -i vo/3.wav -i vo/4.wav -i vo/5.wav -i vo/6.wav -i vo/7.wav -i vo/8.wav -i vo/9.wav \
  -filter_complex "[1]adelay=100:all=1[a];[2]adelay=3100:all=1[b];[3]adelay=6100:all=1[c];[4]adelay=9100:all=1[d];[5]adelay=12100:all=1[e];[6]adelay=16100:all=1[f];[7]adelay=20100:all=1[g];[8]adelay=23100:all=1[h];[9]adelay=28100:all=1[i];[a][b][c][d][e][f][g][h][i]amix=inputs=9:normalize=0,loudnorm=I=-14:TP=-1.5,apad[vo]" \
  -map 0:v -map "[vo]" -c:v copy -c:a aac -b:a 192k -ar 48000 -t 32 -movflags +faststart saquin-promo-v2-vo.mp4
```

## Musik

Tambahkan audio trending langsung di aplikasinya, volumenya sekitar 10 sampai 20% di bawah VO. Cari yang 120 BPM supaya potongan gambarnya pas di ketukan. Titik SFX ada di `SCRIPT.md`; yang paling penting detik 2.4 (huruf B), 7.1 (jepret), 10.0 (pecah), 19.0 (jebol), 26.3 (harga), 30.65 (pamit).

## Posting

- Pakai `cover.jpg` sebagai sampul. Di Shorts, kalau sampul tidak bisa diunggah, pilih frame sekitar detik 1.
- Teks sudah menempel di video, jadi matikan caption otomatis. `captions.srt` untuk YouTube.
- Akhir video nyambung lagi ke pembuka (pamit, lalu "pergi nggak bilang"). Biarkan looping, jangan ditambah outro.
- Link di caption TikTok dan Reels tidak bisa diklik, jadi pasang di bio.
- Sematkan komentar pancingan dari `SCRIPT.md` dan balas komentar pertama secepatnya.
- Mau uji hook? Ganti 3 detik pertama dengan hook B atau C, sisanya tetap, lalu bandingkan retensi di detik ke-3.
- Pastikan harga promo masih berlaku sebelum posting.

## Versi voice-over natural

`saquin-promo-v2-9x16-vo.mp4` = versi dengan VO neural Indonesia (Microsoft Edge TTS `id-ID-GadisNeural`, rate +25%), baris 2/4/5/8 di-atempo 1.02–1.19 supaya pas slot, mix `loudnorm I=-14 TP=-1.5`, 32 detik. File per baris 48 kHz mono ada di `vo/1.wav`–`9.wav`; file mentah MP3 ada di `vo-edge/id-ID-GadisNeural/`. Belum ada musik/SFX; tambahkan musik trending 120 BPM di aplikasi masing-masing (10–20% di bawah VO). Kalau mau suara laki-laki, alternatifnya `id-ID-ArdiNeural`; kalau mau voice-over lebih premium, tinggal ganti `vo/*.wav` dengan hasil ElevenLabs dan mix ulang dengan perintah di atas.
