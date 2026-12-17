# PROMPT GANTI MEKANIK — Buang Sampah Berkategori DIBUANG
## Untuk proyek AI Studio: "Tinggalkan yang Baik — Campus Cleanliness Game 3D"

### Alasan ganti (konteks, jangan dimasukkan ke prompt)
Kelompok lain sudah membuat game khusus pemilahan sampah. Kalau game ini tetap soal memilah Organik/Anorganik/Residu, dua game itu akan terlihat sama di depan dosen. Jadi mekanik inti diganti total:

**Mekanik lama (DIBUANG):** ambil sampah → pilih tong Hijau/Kuning/Merah → benar/salah kategori.
**Mekanik baru: "BERESKAN SPOT-NYA" — tinggalkan tempat persis seperti kamu ingin menemukannya.**

Fokus game bergeser dari *jenis sampah* ke *etika memakai ruang bersama* — yang justru lebih sesuai proposal PDF: tanggung jawab pengguna, merapikan area sebelum ditinggalkan, dan dampaknya bagi orang berikutnya. Sampah tetap dibuang, tapi ke **satu tong umum** tanpa kategori. Yang jadi permainan adalah membereskan satu spot sampai tuntas: angkat sampahnya, lap noda-nya, rapikan barangnya, kembalikan barang orang yang tertinggal.

---

## MEKANIK BARU — RINGKASAN DESAIN

### 1. Spot
Setiap zona dibagi menjadi **Spot** — satu meja kantin, satu bangku taman, satu deret meja kelas. Setiap Spot punya daftar beres-beres sendiri yang muncul sebagai **catatan kertas kecil** di layar hanya saat pemain dekat Spot itu, contoh:

> **Meja 4** — ☐ Angkat sampah (2/3) · ☐ Lap meja · ☐ Rapikan kursi (0/2) · ☐ Balikin nampan

Spot selesai = semua kotak tercentang → muncul **stempel kecil "BERES ✓"** di catatan itu, bunyi stempel, dan Spot itu dinyatakan selesai. Pemain tidak bisa "setengah beres lalu lupa" — catatan Spot selalu menunjukkan sisa pekerjaannya.

### 2. Empat jenis aksi beres-beres (variasi gameplay pengganti kategori tong)
1. **ANGKAT & BUANG** — ambil sampah (tap E), bawa maks. 3, buang ke **satu Tong Umum** hijau tua bertuliskan "TONG SAMPAH" (ada beberapa, isinya sama, tidak ada kategori, tidak ada benar/salah tong). Perjalanan bolak-balik ke tong tetap jadi ritme permainan.
2. **LAP / HAPUS (tahan E)** — tahan tombol interaksi ±2 detik dengan lingkaran progres gambar tangan: lap noda saus & tumpahan di meja kantin, hapus papan tulis untuk kelas berikutnya, lap bangku taman yang basah/kotor. Noda memudar seiring progres — terlihat jelas sebelum/sesudahnya.
3. **RAPIKAN (tap E pada barang)** — dorong kursi kembali ke posisi semula, luruskan deretan meja kelas, tegakkan pot bunga yang miring, susun buku yang berserakan. Barang beranimasi pendek kembali ke tempatnya dengan bunyi "klik" kecil.
4. **KEMBALIKAN (barang tertinggal)** — barang yang **bukan sampah**: tumbler, buku, payung, charger, kunci. Pemain mengambilnya lalu mengantarnya ke pemiliknya yang masih ada di area itu, atau ke **Kotak Barang Tertinggal** dekat pintu. Aksi ini poinnya paling besar, karena ini etika level berikutnya: bukan cuma bereskan sampah, tapi jaga barang orang.

### 3. Isi Spot per Bab (tetap 3 bab, cerita & karakter TIDAK berubah)
- **Bab 1 — Kantin (Meja 4 + 1 meja tetangga):** angkat 8 sampah ke Tong Umum, lap 1 noda tumpahan di Meja 4, rapikan 2 kursi, balikin 1 nampan ke **Rak Pengembalian Nampan** (aksi KEMBALIKAN khas kantin), 1 tumbler tertinggal dikembalikan ke mahasiswa di meja sebelah.
- **Bab 2 — Taman (2 bangku):** angkat 10 sampah (sampah orang lain tetap poin dobel), lap 1 bangku yang kotor, rapikan 1 pot miring + 1 bangku geser, 1 buku tertinggal dikembalikan ke Nadia / Kotak Barang Tertinggal. Timer lembut & dialog Pak Darman tetap ada.
- **Bab 3 — Kelas (deret meja Raka + meja guru):** angkat 8 sampah, hapus papan tulis (tahan E, tulisan kapur memudar), luruskan 3 meja yang miring, rapikan spidol & penghapus ke tempatnya, 1 charger tertinggal dibawa ke Kotak Barang Tertinggal di koridor. Pilihan 3 (integritas, hanya Oren yang lihat) tetap ada dan tidak berubah.

### 4. Skor (menggantikan skor benar/salah kategori)
- Angkat sampah **+2** · Buang ke Tong Umum **+5** per item
- Lap/Hapus selesai **+10** · Rapikan barang **+5** per barang
- Kembalikan barang tertinggal **+15** · Nampan ke rak **+10**
- **Spot tuntas tanpa ditinggal di tengah jalan** (semua aksi 1 Spot diselesaikan sebelum menyelesaikan Spot lain): bonus **"Beres Sekaligus" +10** — menghargai kebiasaan membereskan sampai selesai, bukan menyicil lalu lupa
- Sampah orang lain tetap poin dobel seperti sebelumnya
- Indikator Kebersihan Kampus naik dari **semua** aksi beres-beres (bobot terbesar dari Spot yang tuntas), bukan hanya dari buang sampah
- TIDAK ADA lagi: poin benar/salah tong, penalti tong, label kategori di item (item cukup bernama saja: "Gelas Plastik Es Teh", tanpa label Organik/Anorganik/Residu)

### 5. Yang berubah di UI (gaya kertas anti-AI-slop TETAP dipertahankan)
- Panel bawah pemilih tong (seperti di screenshot: "Buang: … / Tong terdekat: … / 1 Hijau 2 Kuning 3 Merah") **DIHAPUS TOTAL**.
- Diganti **panel buang sederhana** saat membawa sampah & dekat Tong Umum: satu kertas kecil "Buang 3 sampah? [E]" — selesai, tidak ada pilihan.
- Tiga tong berwarna diganti **satu model Tong Umum** hijau tua yang sama di semua lokasi, label "TONG SAMPAH".
- HUD "Sisa 8/8" diganti dua angka: **"Spot beres: 0/2"** per bab + **"Pekerjaan tersisa"** total dari catatan Spot aktif.
- Catatan Spot memakai gaya yang sama dengan UI sekarang: kertas krem, border tinta, coretan tangan — BUKAN kartu kaca, BUKAN checklist digital generik.
- Dialog yang wajib ditulis ulang (hanya ini): adegan Bu Tini yang dulu mengajarkan 3 tong diganti — Bu Tini sekarang menunjuk **rak nampan** dan bilang nampan yang dibalikin itu yang bikin meja cepat bisa dipakai lagi. Semua dialog lain tetap persis seperti sekarang.

---

## PROMPT UTAMA — COPY-PASTE KE AI STUDIO

```
Make one major gameplay change to this game. Keep the story, characters, dialogue, 3D campus, chapters, paper-notebook art style, controls, and scoring bars exactly as they are — EXCEPT for everything this prompt says to replace.

REMOVE COMPLETELY — trash sorting by category:
- Delete the 3 color-coded bins (Hijau Organik / Kuning Anorganik / Merah Residu), the bottom bin-picker panel ("Buang: ... / Tong terdekat: ... / 1 / 2 / 3"), the nearest-bin detection, the 1/2/3 bin keys, correct/wrong-bin toasts, wrong-bin rules, and all category labels on trash items. Trash items keep only their names (e.g. "Gelas Plastik Es Teh") with no category.
- Replace all bins with ONE single general bin model, dark green, labeled "TONG SAMPAH", placed at several spots on campus. Every bin works the same. Throwing carried trash into any general bin: +5 points per item, one simple paper toast "Sampah dibuang ✓", no choices, no right or wrong bin ever.

NEW CORE MECHANIC — "BERESKAN SPOT-NYA" (Restore the Spot):
The game is no longer about what type the trash is. It is about leaving a shared place exactly as you would want to find it. Each zone is divided into SPOTS (one canteen table, one garden bench, one classroom desk row). Every Spot has its own tidy-up checklist, shown as a small cream paper note on screen ONLY while the player is near that Spot, in Bahasa Indonesia, for example:
"Meja 4 — ☐ Angkat sampah (2/3) · ☐ Lap meja · ☐ Rapikan kursi (0/2) · ☐ Balikin nampan"
When every box on a Spot is checked, a small red stamp animation says "BERES ✓" on that note, a stamp sound plays, and the Spot is complete.

FOUR TIDY-UP ACTIONS (these replace category sorting as the gameplay variety):
1. ANGKAT & BUANG — tap E to pick up trash (carry max 3, pickup +2), throw it into any general bin (+5 each). Unchanged from before except there is only one bin type.
2. LAP / HAPUS — HOLD E for about 2 seconds with a small hand-drawn circular progress ring: wipe a sauce stain and drink spill on the canteen table, erase the whiteboard for the next class, wipe a dirty garden bench. The stain/chalk visibly fades as the progress fills. Completed wipe: +10.
3. RAPIKAN — tap E on a displaced object: push chairs back into place, straighten tilted classroom desks into their row, stand up a tilted flower pot, stack scattered books. The object animates briefly back to its proper place with a small click sound. +5 each.
4. KEMBALIKAN — some items are NOT trash: a left-behind tumbler, book, umbrella, charger, keys. Picking one up shows whose it is; the player carries it to its owner still present in the area, or to a "Kotak Barang Tertinggal" (lost & found box) near the door, and returns it with E. +15 — the highest-value action. In the canteen, returning a used tray to the "Rak Pengembalian Nampan" (tray return rack) counts as this action (+10).

SPOT CONTENTS PER CHAPTER (story, dialogue, choices, timers, and characters stay the same, except the one dialogue rewrite below):
- Chapter 1 Kantin (Meja 4 + one neighbouring table): 8 trash to the general bin, wipe 1 spill stain on Meja 4, straighten 2 chairs, return 1 tray to the tray rack, return 1 left-behind tumbler to the student at the next table.
- Chapter 2 Taman (2 benches): 10 trash (other people's trash still gives double points), wipe 1 dirty bench, straighten 1 tilted pot and 1 shifted bench, return 1 left-behind book to Nadia or the lost & found box. The soft class timer and the Pak Darman conversation stay.
- Chapter 3 Kelas (Raka's desk row + teacher's desk): 8 trash, erase the whiteboard (hold E), straighten 3 tilted desks, tidy the markers and eraser back to their tray, carry 1 left-behind charger to the lost & found box in the corridor. Choice 3 (integrity, only Oren watching) stays exactly as it is.

SCORING CHANGES:
- Remove all bin-accuracy scoring. New values: pickup +2, general-bin throw +5, wipe/erase complete +10, tidy an object +5, return a lost item +15, return a tray +10, other people's trash still double.
- "Beres Sekaligus" bonus: finishing ALL actions of one Spot before completing any other Spot gives +10 and a small handwritten note on the Spot checklist — it rewards finishing what you started.
- Campus Cleanliness now rises from ALL tidy-up actions, with completed Spots giving the biggest rise — not only from throwing trash.
- HUD: replace the "Sisa 8/8" counter with "Spot beres: 0/2" for the chapter plus the active Spot's remaining jobs. The Responsibility Score and Cleanliness bars stay.

ONE DIALOGUE REWRITE (only this one):
Bu Tini no longer teaches the 3 sorting bins. In that same scene she now points at the tray return rack and says, in her usual everyday Indonesian, that trays returned to the rack are what let the next student sit down quickly — and that a wiped table is the difference between people sitting or moving away. Keep her voice, keep the scene's length and the other characters' lines in it as close as possible. Every other dialogue in the game stays word for word.

STYLE (unchanged, keep enforcing it):
All new UI uses the existing paper system — cream paper, ink borders, Caveat handwriting for notes and the BERES stamp, Plus Jakarta Sans for body text, flat colors, hard offset shadows, no gradients, no glassmorphism, no glow, no pill badges, no emoji decoration. The Spot checklist must look like a note taped to the table, not a digital quest tracker. Mobile: the hold-E actions must work by holding the BUANG/AMBIL action button, all targets still at least 48px, and the Spot note must never be covered by the joystick or buttons.

Do not change: the prologue, chapter cards, all three moral choices, the epilogue, the results screen structure, the characters, the campus layout, or the music. After the change, verify in the preview: no bin-picker panel anywhere, one Spot in Chapter 1 can be completed through all four action types, and the BERES stamp appears.
```

---

## PROMPT LANJUTAN — kalau ada sisa-sisa mekanik lama

```
There are leftovers of the removed trash-sorting mechanic. Remove every remaining trace: any text mentioning Organik, Anorganik, Residu, categories, correct/wrong bins, or bin colors anywhere in the UI, toasts, feedback panels, reflections, tutorial text, and the end screen. The words "pilah" and "kategori" must not appear in the game at all. Where a feedback panel or reflection previously talked about sorting trash correctly, rewrite that one passage in Bahasa Indonesia to talk about finishing a spot completely — wiping, tidying, returning things, and leaving the place ready for the next person. Change nothing else.
```

## PROMPT LANJUTAN — penyeimbang skor (kalau skor akhir jadi terlalu mudah/sulit)

```
Rebalance the scoring only: with the new tidy-up actions, a player who makes the best moral choices and completes every Spot fully (including all "Beres Sekaligus" bonuses) should finish with Responsibility Score 95-100 and Cleanliness 95-100. A player who only throws trash but skips wiping, tidying, and returning items should NOT be able to pass 70 Cleanliness. A player who makes the worst moral choices should finish below 50 Responsibility. Adjust only the point values and cleanliness weights to hit those three targets — do not change any gameplay, dialogue, or visuals.
```

---

## Checklist cek setelah generate (untuk pengujian)
- [ ] Tidak ada lagi panel pemilih tong, tombol 1/2/3 untuk tong, atau kata Organik/Anorganik/Residu di mana pun
- [ ] Semua tong bentuknya sama: hijau tua, "TONG SAMPAH"
- [ ] Catatan Spot muncul hanya saat dekat Spot, dan isinya berkurang saat aksi dikerjakan
- [ ] 4 aksi terasa beda: tap ambil, tahan lap/hapus, tap rapikan, antar barang tertinggal
- [ ] Stempel "BERES ✓" muncul saat 1 Spot tuntas + bonus "Beres Sekaligus" keluar kalau tidak pindah Spot
- [ ] Dialog Bu Tini soal tong pilah sudah hilang, diganti soal rak nampan
- [ ] Bab 1–3, pilihan moral, epilog, dan layar hasil tetap jalan seperti sebelumnya
- [ ] Di HP: tahan tombol aksi untuk lap/hapus berfungsi, catatan Spot tidak tertutup joystick

## Kalimat pembeda untuk presentasi ke dosen
Game kelompok lain mengajarkan *sampahnya jenis apa*. Game ini mengajarkan *tempatnya ditinggalkan seperti apa* — karena masalah di proposal kami bukan mahasiswa tidak tahu kategori sampah, tapi mahasiswa meninggalkan tempat kotor untuk orang berikutnya.
