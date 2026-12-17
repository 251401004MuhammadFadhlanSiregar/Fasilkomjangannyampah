# TINGGALKAN YANG BAIK — Analisis & Prompt Game 3D
## Untuk Google AI Studio (Build Mode)

> Tagline: "Tinggalkan yang Baik, Bukan Sampah."
> Game Website Edukasi: Etika dan Tanggung Jawab Menjaga Kebersihan Kampus

---

## 1. ANALISIS PROPOSAL

### Inti Proposal
Masalahnya bukan sekadar sampah, tapi **etika**: mahasiswa meninggalkan bungkus makanan, gelas, tisu, dan sisa makanan di meja kantin, taman, dan ruang kelas karena menganggap itu tugas petugas kebersihan, menormalisasi perilaku orang lain, dan kurang rasa memiliki terhadap fasilitas bersama.

Solusi di proposal: game web berbasis skenario pilihan — pemain memilih tindakan, melihat konsekuensinya ke Skor Tanggung Jawab & Indikator Kebersihan, lalu mendapat feedback etika dan tantangan nyata.

### Kekuatan Proposal (yang harus dipertahankan di versi 3D)
1. **3 lokasi sangat konkret** — Kantin, Area Nongkrong/Taman, Ruang Kelas. Semua mahasiswa mengalaminya.
2. **Sistem skor ganda sudah jelas** — Responsibility Score + Indikator Kebersihan Kampus. Mudah diterjemahkan jadi HUD game.
3. **Setiap pilihan ada penjelasan etika** — bukan sekadar benar/salah. Ini nilai edukasinya.
4. **Ada dilema moral yang bagus**, bukan soal sepele:
   - Kantin: sampah sendiri, teman sudah pergi.
   - Taman: sampah teman + diri sendiri terburu-buru (kelas 10 menit lagi).
   - Kelas: sampah **bukan milikmu**, tidak ada yang melihat.
5. **Ada jembatan ke dunia nyata** — Real-World Challenge di akhir. Ini yang membedakan dari game biasa.

### Kelemahan Versi 2D Sebelumnya (yang diperbaiki versi 3D)
Versi sebelumnya hanya klik pilihan teks + emoji. Dampaknya:
1. Pemain **membaca** tentang sampah, tidak **mengalami** membersihkannya.
2. Lingkungan tidak berubah secara visual — skor naik, tapi meja tetap tidak terlihat bersih.
3. Tidak ada eksplorasi, tidak ada pemilahan sampah, tidak ada NPC / orang berikutnya yang terdampak.
4. Replay value rendah — jawaban benar mudah dihafal.

### Improvisasi Kunci untuk Versi 3D
| Aspek | Versi 2D | Versi 3D (Improvisasi) |
|---|---|---|
| Aksi utama | Klik pilihan | Jalan keliling kampus (WASD / joystick HP), ambil sampah dengan tombol E, bawa & buang sendiri |
| Pilihan moral | Teks pilihan ganda | Tetap ada, tapi muncul sebagai **event di dalam dunia 3D** (NPC meninggalkan sampah di depanmu) — kamu bisa bertindak atau mengabaikan |
| Dampak | Angka skor berubah | **Visual berubah**: lalat & bau hilang, meja bersih berkilau, taman jadi hijau, NPC berikutnya datang, duduk & tersenyum |
| Edukasi sampah | Umum | Ditambah **pilah sampah**: Organik (hijau), Anorganik/Plastik (kuning), Residu (merah). Buang ke tong yang benar = poin ekstra |
| Tekanan waktu | Tidak ada | Misi Taman diberi timer ringan (kelas mulai sebentar lagi) — mereplikasi dilema "terburu-buru" di proposal |
| Akhir game | Ringkasan teks | Grade S/A/B/C, refleksi personal per misi, dan Real-World Challenge |

### Batasan Teknis yang Harus Dikunci di Prompt
Google AI Studio akan gagal / berat kalau prompt terlalu bebas. Maka prompt di bawah sengaja mengunci:
- **Low-poly dari bentuk primitif Three.js saja** (box, cylinder, sphere) — TANPA model/textur eksternal, supaya pasti jalan & ringan.
- **1 map kampus kompak** berisi 3 zona, bukan 3 map terpisah yang besar.
- Kontrol desktop **DAN** HP (virtual joystick + tombol interaksi).
- Semua teks UI dalam **Bahasa Indonesia**.

---

## 2. PROMPT UTAMA — COPY-PASTE KE GOOGLE AI STUDIO

Cara pakai:
1. Buka Google AI Studio > **Build** > buat app baru.
2. Paste seluruh prompt di dalam kotak di bawah ini.
3. Tunggu selesai, klik **Preview**, tes di HP & laptop.
4. Kalau ada yang kurang, lanjutkan dengan Prompt Perbaikan di Bagian 3 (jangan buat app baru).

```
Build a complete, playable 3D educational web game in a single web app.

TITLE: "Tinggalkan yang Baik — Campus Cleanliness Game 3D"
TAGLINE: "Tinggalkan yang Baik, Bukan Sampah."
LANGUAGE: All UI text, dialogue, missions, and feedback MUST be in Bahasa Indonesia.
TECH: React + Vite + Tailwind CSS for UI, and Three.js for the 3D world. Use ONLY low-poly primitive geometry (Box, Cylinder, Sphere, Cone, Plane) with flat colors — do NOT load any external 3D models, textures, images, or fonts. Everything must be generated in code so the game runs offline and fast on mobile phones.

=== CONCEPT ===
The player is a university student in a small 3D campus. The campus is dirty because students leave trash behind. The player walks around, picks up trash with their own hands, sorts it into the correct bins, makes moral decisions when other students litter, and visibly restores the campus. This is an educational game about ethics and personal responsibility for shared spaces — NOT just a cleaning simulator.

=== 3D WORLD (one compact map, 3 zones connected by paths) ===
Build one small, colorful, low-poly campus map with:
1. ZONE 1 - KANTIN (Canteen): 4-6 tables with benches, a food stall counter, umbrellas. Trash on tables: food wrappers, plastic cups, tissues.
2. ZONE 2 - TAMAN / AREA NONGKRONG (Garden hangout): trees, grass, benches, a small pond or flower beds. Trash scattered on benches and grass.
3. ZONE 3 - RUANG KELAS (Classroom): an open-front classroom building the player can walk into, with rows of desks, chairs, a whiteboard, and a teacher desk. Trash left on desks by the previous class.
Add: paved paths between zones, lamp posts, simple low-poly trees everywhere, 3 color-coded trash bin stations (see sorting below), and simple capsule-shaped NPC students who idle, sit, or walk slowly. Sky: bright daytime, soft fog, warm sunlight with shadows. Keep polygon count low for mobile performance.

=== PLAYER & CONTROLS ===
- Third-person character: a simple low-poly student character (capsule body, head, backpack box) that the camera follows from behind.
- Desktop: WASD / Arrow Keys to move, mouse drag or pointer movement to rotate camera, E key to interact / pick up / throw trash, Shift to run.
- Mobile (REQUIRED): virtual joystick on the bottom-left to move, and a big "AMBIL / BUANG" interaction button on the bottom-right. Touch drag on the right side rotates the camera.
- The player can carry up to 3 trash items at once (show carried items as small icons in the HUD). Player must walk to a bin and interact to throw them away.

=== TRASH SORTING MECHANIC ===
Every trash item has a type, shown by a floating icon/label and color outline when the player is near:
- ORGANIK (green): sisa makanan, daun, tisu bekas makanan
- ANORGANIK (yellow): gelas plastik, botol plastik, bungkus plastik, kaleng
- RESIDU (red): tisu kotor, puntung, masker bekas, sampah campuran
There are 3 bins with matching colors and big labels: HIJAU = Organik, KUNING = Anorganik, MERAH = Residu.
- Throwing trash into the CORRECT bin: +10 Responsibility Score, +sparkle particle effect, happy chime sound (Web Audio API, generated, no audio files).
- Throwing into the WRONG bin: feedback toast in Indonesian explaining why it is wrong, only +2 points, item still removed.
- Picking up trash: +2 points and the item visually disappears from the world.

=== GAME STRUCTURE: 3 MISSIONS, IN ORDER ===
Start Screen first (see UI below). Then missions unlock one by one. A mission is complete when all its trash is cleaned AND its decision event is resolved.

MISSION 1 — KANTIN:
Briefing: "Kamu baru selesai makan. Di mejamu masih ada bungkus makanan, gelas plastik, dan tisu. Temanmu sudah pergi duluan."
Task: clean 8 trash items from the canteen tables and sort them correctly.
Decision Event: when 50% is cleaned, an NPC friend stands up, leaves his trash on the table and says: "Udah, tinggalin aja, nanti juga dibersihin petugas." The player gets 3 dialogue choices:
  A) "Bentar, kita buang dulu ya, cuma sebentar kok." (Best: +20 Score, NPC helps and cleans his trash)
  B) Buang diam-diam sampah temanmu juga tanpa bicara. (Middle: +10 Score)
  C) "Iya juga sih." lalu ikut pergi. (Bad: -15 Score, that table stays dirty, a new NPC arrives, looks disgusted and leaves)
After the choice, show a feedback panel in Indonesian explaining the ethics: petugas kebersihan bertugas menjaga kampus, bukan membereskan sampah pribadi setiap orang; tanggung jawab atas sampah sendiri ada di tangan penghasilnya.

MISSION 2 — TAMAN / AREA NONGKRONG:
Briefing: "Teman-temanmu sudah pergi dan meninggalkan gelas dan bungkus di bangku taman. Kelasmu berikutnya mulai sebentar lagi!"
Task: clean 10 trash items with a SOFT TIMER of 3 minutes shown in the HUD (timer creates pressure but failing it does NOT game-over the player — it only lowers the mission grade and triggers feedback about priorities).
Special trash: 3 items are NOT yours (marked as "Sampah orang lain"). Cleaning them gives DOUBLE points.
Decision Event: a notification pops up: "Kelas mulai 5 menit lagi!" with choices:
  A) Selesaikan membuang sampah dulu (hanya butuh 1 menit), lalu lari ke kelas. (Best)
  B) Buang sampahmu sendiri saja, tinggalkan punya teman. (Middle)
  C) Langsung pergi, itu bukan sampahmu. (Bad)
Feedback panel: membuang sampah hanya butuh waktu sebentar; jika semua orang berpikir "bukan sampahku", area bersama akan selalu kotor.

MISSION 3 — RUANG KELAS:
Briefing: "Kelas selesai. Di mejamu ada sampah — tapi itu bukan sampahmu. Itu peninggalan kelas sebelumnya, dan tidak ada yang melihatmu."
Task: clean 8 trash items inside the classroom. There are NO NPCs watching in this mission (emphasize integrity when nobody sees).
Decision Event: when the player finds the last desk's trash, show choices:
  A) Buang sampah itu ke tempat sampah sebelum keluar. (Best: +25)
  B) Biarkan saja, bukan aku yang membuangnya. (Bad: -15)
  C) Pindahkan ke meja lain supaya mejaku bersih. (Worst: -20, show the trash reappearing on another desk)
Feedback panel: kebersihan ruang bersama bukan soal siapa yang membuang, tapi siapa yang mau menjaganya; integritas adalah tetap bertanggung jawab saat tidak ada yang melihat.

=== SCORING & HUD (always visible, in Indonesian) ===
- "Skor Tanggung Jawab" bar: starts at 50, range 0-100.
- "Kebersihan Kampus" bar: starts at 30, rises as total trash cleaned across all missions, range 0-100.
- "Sampah Dibawa: x/3" indicator.
- Current mission title, objective text, and trash remaining counter: "Sampah tersisa: X"
- Mission 2 timer when active.
- Visual world feedback tied to Kebersihan Kampus: below 40 = flies (small dark spheres buzzing) over trash and dull colors; 40-70 = normal; above 70 = sparkles, flowers appear, more NPCs come to sit and use the cleaned areas happily (with smile emoji floating above them).

=== UI SCREENS (Bahasa Indonesia, clean modern Tailwind design, green nature theme) ===
1. START SCREEN: game title, tagline, short intro paragraph about campus ethics, "Cara Bermain" section with controls for laptop & HP, and a big "Mulai Bermain" button.
2. MISSION BRIEFING CARD: shown before each mission, with "Mulai Misi" button.
3. FEEDBACK PANEL: shown after each decision event, with the score change and the ethics explanation, and a "Lanjut" button. Pause the game while it is open.
4. END SCREEN: final Responsibility Score and Kebersihan Kampus bars, a grade (S if >=90, A if >=80, B if >=65, C if >=50, D if below), a title per grade (e.g. S/A = "Penjaga Kampus", B = "Sudah di Jalur yang Benar", C/D = "Masih Bisa Lebih Peka"), a per-mission reflection summary, this exact Real-World Challenge box: "Tantangan Nyata: Setelah makan di kantin hari ini, bersihkan mejamu sendiri — buang bungkus, gelas, dan tisu ke tempat sampah sebelum pergi. Satu meja bersih, satu kebiasaan baik." and a "Main Lagi" button that fully resets the game.

=== GAME FEEL & POLISH ===
- Smooth camera follow with collision-free simple movement, player cannot walk through tables/desks/trees (simple circle collision is enough).
- Trash items gently bob and glow so players can find them. Add a subtle minimap or arrow pointer guiding the player to the nearest remaining trash in the current mission zone.
- Particles: green sparkles when cleaning correctly, grey puff when picking up.
- Simple generated sound effects with Web Audio API: pickup pop, correct-bin chime, wrong-bin buzz, mission-complete jingle. Add a mute button.
- Pause when any panel/dialogue is open.
- Fully responsive: must be playable and readable on a phone screen in portrait and landscape, and on a laptop.
- Performance: cap pixel ratio, reuse geometries/materials, no shadows on mobile if it hurts performance (use one directional light with shadows only on desktop).

=== DO NOT ===
- Do not use any external assets, APIs, login, or backend. Single self-contained web app.
- Do not make horror, violent, or shaming content. Tone is positive and encouraging, never mocking.
- Do not skip the mobile controls or the Indonesian language.
- Do not end the game after one mission — all 3 missions must be playable in sequence to reach the End Screen.

Build the complete game now, fully playable from Start Screen to End Screen.
```

---

## 3. PROMPT LANJUTAN (pakai setelah game jadi, satu per satu)

### Prompt Perbaikan 1 — Kalau kontrol HP susah / kamera bermasalah
```
Fix the mobile controls and camera: make the virtual joystick bigger and more responsive, make the AMBIL/BUANG button reachable with the thumb, slow down camera rotation on touch so it is not dizzy, and make sure the player character never gets stuck on tables, benches, desks, or trees. Test that all 3 missions can still be completed on a small phone screen.
```

### Prompt Perbaikan 2 — Kalau game terasa sepi / kurang hidup
```
Make the campus feel more alive without adding external assets: add more NPC students who sit at cleaned tables and benches with happy reactions, add birds flying in circles, falling leaves particles in the Taman zone, and a day sky gradient. When Kebersihan Kampus passes 70, make cleaned zones visibly more beautiful: flowers bloom, grass becomes greener, and more NPCs arrive.
```

### Prompt Perbaikan 3 — Untuk kebutuhan laporan / presentasi dosen
```
Add a final "Lembar Refleksi" on the End Screen: 3 short reflection questions in Bahasa Indonesia that the player can answer in text fields (Apa yang kamu rasakan saat membersihkan sampah orang lain? Apa satu kebiasaan yang akan kamu ubah? Kenapa kebersihan fasilitas bersama adalah tanggung jawab pengguna?), plus a "Salin Hasil & Refleksi" button that copies the final scores, grade, and reflection answers to the clipboard so students can paste them into their assignment report.
```

### Prompt Perbaikan 4 — Kalau terlalu berat / lag
```
Optimize performance: reduce shadow quality, merge static geometry where possible, reuse materials, limit the number of active NPC animations, and cap the frame rate work for low-end Android phones. The game must stay smooth at 30 FPS on a budget phone while keeping all gameplay, missions, and scoring unchanged.
```

---

## 4. TIPS PAKAI DI GOOGLE AI STUDIO

1. Pakai mode **Build**, bukan Chat — supaya langsung jadi aplikasi yang bisa di-preview.
2. Paste Prompt Utama **sekaligus**, jangan dicicil — AI Studio butuh konteks utuh (3 misi + skor + kontrol HP) dalam satu perintah.
3. Setelah jadi, tes urutan ini: Start > Misi 1 selesai > event NPC muncul > Misi 2 timer jalan > Misi 3 selesai > End Screen + grade muncul.
4. Kalau satu bagian rusak, pakai prompt perbaikan yang spesifik (Bagian 3), jangan regenerate dari nol — skor & misi yang sudah benar bisa ikut berubah.
5. Untuk dibagikan ke teman/dosen: pakai tombol **Share / Deploy** di AI Studio, atau download project-nya dan upload ke hosting statis. Jangan lupa screenshot tiap misi untuk laporan.
6. Sesuai proposal: game ini untuk edukasi & survei sebelum-sesudah. Jadi setelah teman main, tanya 1 hal: "Setelah main, apakah kamu akan merapikan mejamu sebelum pergi?" — itu indikator keberhasilan yang tertulis di proposal.
