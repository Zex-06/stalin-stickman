# Catatan Proyek — Stalin 3D Stickman

- **Format**: 9:16 vertikal (`1080x1920`, `30 fps`), tanpa teks atau caption di layar.
- **Durasi**: `voice.wav` terukur `76.79 s` (24 kHz mono 16-bit PCM, `3.685.920` data bytes); film diset `TOTAL = 2306` frame (`76.87 s`).
- **Mesin & Render**:
  - Salinan mesin `3d-stickman` (`three 0.186.1`, `postprocessing 6.39.6`, `remotion 4.0.539`).
  - `gl: "swangle"` pada `scripts/render.mjs`, `scripts/stills.mjs`, dan `remotion.config.ts` untuk runner GitHub Actions tanpa GPU.
  - `NO_MUX=1` digunakan di workflow agar proses penggabungan audio eksplisit memakai `ffmpeg` menghasilkan `out/napoleon_final.mp4` sesuai instruksi user.
- **Ekstensi `toon.ts` & Set 3D (`setpiece.ts`)**:
  - Topi tambahan: `peaked`, `flatcap`, `ushanka`, `bald`, `priest`, `helmet`.
  - Fitur wajah: `beard`, `thickMoustache`, `glasses`, `collarCol`.
  - Properti tangan: `book`, `pamphlet`, `bowl`, `suitcase`, `flag`.
  - 6 zona dunia 3D terpisah + objek `Tank` prosedural dengan recoil laras meriam.
- **Status Eksekusi Lokal**:
  - Tidak menjalankan `npm install`, `python`, `ffmpeg`, atau render di Termux sesuai instruksi; seluruh verifikasi tipe (`tsc --noEmit`), STT (`stt.py`), sintesis audio (`film_audio.py`), render video (`render.mjs`), dan mux (`ffmpeg`) berjalan otomatis di GitHub Actions workflow `.github/workflows/render.yml`.
