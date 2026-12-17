import type {
  ChapterCardSpec,
  ChapterChoiceRecord,
  ChapterId,
  DialogueLine,
} from './types';

export const CHAPTER_CARDS: Record<ChapterId, ChapterCardSpec> = {
  prologue: {
    id: 'prologue',
    chapterLabel: 'Prolog',
    title: 'Senin Pagi yang Biasa Saja',
    timeLabel: 'Senin, 07.45',
    doodle: 'gate',
    marginNote: 'parkiran motor sudah penuh lagi...',
    timeOfDay: 'morning',
  },
  chapter1: {
    id: 'chapter1',
    chapterLabel: 'Bab 1',
    title: 'Kantin Ten — Meja Nomor 4',
    timeLabel: '08.15',
    doodle: 'kantin',
    marginNote: 'nasi geprek level 3, es teh.',
    timeOfDay: 'morning',
  },
  chapter2: {
    id: 'chapter2',
    chapterLabel: 'Bab 2',
    title: 'Pendopo — Sepuluh Menit Lagi',
    timeLabel: '11.40',
    doodle: 'taman',
    marginNote: 'revisi makalah + tumbler Nadia',
    timeOfDay: 'noon',
  },
  chapter3: {
    id: 'chapter3',
    chapterLabel: 'Bab 3',
    title: 'Ruang Kelas Gedung D — Tidak Ada yang Lihat',
    timeLabel: '15.10',
    doodle: 'kelas',
    marginNote: 'cuma ada Oren di ambang pintu.',
    timeOfDay: 'afternoon',
  },
  epilogue: {
    id: 'epilogue',
    chapterLabel: 'Epilog',
    title: 'Jalan Pulang Jam Lima Sore',
    timeLabel: '17.05',
    doodle: 'sunset',
    marginNote: 'senja paling enak di plaza.',
    timeOfDay: 'golden',
  },
};

export function getPrologueLines(): DialogueLine[] {
  return [
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'sweep_campus',
      text: 'Senin pagi, jam delapan kurang seperempat. Parkiran motor dekat gerbang sudah kayak puzzle seribu keping.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'sweep_campus',
      text: 'KRS semester tiga untungnya udah beres dari minggu lalu. Tinggal surviving hari Senin tanpa ngantuk di jam pertama.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'player',
      text: 'Bima barusan chat, katanya udah duduk di Kantin Ten, Meja 4. Mending jalan ke sana dulu sebelum ayam geprek Bu Tini keburu diserbu anak semester satu.',
    },
  ];
}

export function getChapter1IntroLines(): DialogueLine[] {
  return [
    {
      speaker: 'bu_tini',
      cameraPreset: 'kantin_table4',
      worldCue: 'oren_table4',
      text: 'Pagi, Mas Raka! Biasa ya — nasi ayam geprek, es teh, sambal level tiga? Bima udah duduk tuh di Meja 4.',
    },
    {
      speaker: 'raka',
      cameraPreset: 'kantin_table4',
      text: 'Iya, Bu Tini, persis. Makasih banyak ya, Bu.',
    },
    {
      speaker: 'bima',
      cameraPreset: 'kantin_table4',
      text: 'Lama banget sih, Ka. Gue udah kelar setengah piring nih. Eh, tugas Statistik Pak Joko lo udah ngumpulin belum? Katanya portalnya tutup jam sembilan lho.',
    },
    {
      speaker: 'raka',
      cameraPreset: 'kantin_table4',
      text: 'Udah semalem, Bim. Santai dikit makannya, kesedak entar.',
    },
    {
      speaker: 'oren',
      italic: true,
      cameraPreset: 'kantin_table4',
      text: '(Kucing oranye itu melingkar seenaknya di sudut Meja 4, pas di sebelah bungkus gorengan yang berminyak.)',
    },
    {
      speaker: 'bu_tini',
      cameraPreset: 'kantin_table4',
      text: 'Tuh kan, Oren aja sampai hafal. Meja nomor 4 emang langganan ketinggalan gelas sama tisu tiap pagi, Mas...',
    },
    {
      speaker: 'bima',
      cameraPreset: 'kantin_table4',
      text: 'Eh bentar — waduh! Jam delapan dua puluh! Gue lupa fotokopi modul buat kelas Pak Joko. Duluan ya, Ka!',
    },
    {
      speaker: 'raka',
      cameraPreset: 'kantin_table4',
      text: 'Lho, Bim, gelas es teh sama bungkusmu masih di meja tuh.',
    },
    {
      speaker: 'bima',
      cameraPreset: 'kantin_table4',
      text: 'Udah, tinggalin aja, nanti juga dibersihin. Gue beneran telat nih!',
      choices: [
        {
          id: 'A',
          text: '"Bentar, Bim. Buang dulu lah, tongnya cuma tiga langkah doang kok."',
          quality: 'best',
          scoreDelta: 10,
          worldEffect: 'bima_helps_clean',
          reflectionNote:
            'Di Meja 4 Kantin Ten, kamu ngajak Bima buang gelasnya bareng sebelum buru-buru ke kelas.',
          followupLines: [
            {
              speaker: 'bima',
              cameraPreset: 'kantin_table4',
              text: 'Halah, iya deh, iya! Nih gue ambil gelas gue. Suka gitu deh lo pagi-pagi bikin gue nggak enak hati.',
            },
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'kantin_table4',
              text: 'Lho, nurut juga dia ternyata. Padahal gue sendiri juga nggak niat ceramah sih — cuma males aja duduk di depan tumpukan gelas.',
            },
          ],
        },
        {
          id: 'B',
          text: '(Biarin Bima lari, nanti gue beresin sekalian punya dia pelan-pelan.)',
          quality: 'middle',
          scoreDelta: 5,
          worldEffect: 'clean_quietly',
          reflectionNote:
            'Kamu diam-diam membereskan sampah Bima di Meja 4 Kantin Ten tanpa menegurnya.',
          followupLines: [
            {
              speaker: 'bima',
              cameraPreset: 'kantin_table4',
              text: 'Thanks ya, Ka! Nanti siang gue traktir gorengan!',
            },
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'kantin_table4',
              text: 'Ya sudahlah. Paling nggak mejanya nggak jadi sarang lalat. Meski besok-besok kayaknya Bima bakal ulangi lagi sih.',
            },
          ],
        },
        {
          id: 'C',
          text: '"Iya juga sih, nanti kan diberesin petugas."',
          quality: 'bad',
          scoreDelta: -12,
          cleanlinessPenalty: 8,
          worldEffect: 'bima_leaves_dirty',
          reflectionNote:
            'Kamu sempat mengiyakan ajakan Bima untuk meninggalkan sampah di Meja 4 Kantin Ten.',
          followupLines: [
            {
              speaker: 'bima',
              cameraPreset: 'kantin_table4',
              text: 'Nah, gitu dong! Cabut dulu ya, Ka!',
            },
            {
              speaker: 'bu_tini',
              cameraPreset: 'kantin_table4',
              text: 'Yah... Meja 4 penuh lagi deh. Nggak apa-apa, Mas Raka, habisin aja dulu makannya.',
            },
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'kantin_table4',
              text: 'Duh, nada Bu Tini nggak marah sama sekali... tapi kok malah lebih nggak enak ya dengernya. Mending gue beresin meja-meja sekitar sini deh.',
            },
          ],
        },
      ],
    },
  ];
}

export function getChapter1BuTiniSpotTip(): DialogueLine[] {
  return [
    {
      speaker: 'bu_tini',
      cameraPreset: 'kantin_rack',
      text: 'Eh Mas Raka, kalau mau sekalian beresin Meja 4 sama meja sebelah, nampannya balikin aja ke rak nampan di sebelah konter situ ya.',
    },
    {
      speaker: 'bu_tini',
      cameraPreset: 'kantin_rack',
      text: 'Nampan yang dibalikin ke rak itu yang bikin meja cepat bisa dipakai lagi. Sama kalau noda di mejanya dilap dan kursinya dirapikan, orang baru datang langsung betah duduk, nggak jadi pindah.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'player',
      text: 'Oke, beresin spot-nya sampai tuntas: buang sampah ke tong, tahan E buat lap noda meja, rapikan kursi, balikin nampan ke rak, terus kalau ada barang tertinggal sekalian dikembaliin.',
    },
  ];
}

export function getChapter1PayoffLines(choiceId: 'A' | 'B' | 'C'): DialogueLine[] {
  return [
    {
      speaker: 'mahasiswa_1',
      cameraPreset: 'kantin_table4',
      worldCue: 'spawn_happy_kantin',
      text: 'Eh, Meja 4 kosong tuh! Bersih lagi, nggak ada bekas sambel sama sekali. Sini aja yuk.',
    },
    {
      speaker: 'mahasiswa_2',
      cameraPreset: 'kantin_table4',
      text: 'Tumben banget pagi-pagi udah rapi. Enak nih buat sarapan sambil buka laptop.',
    },
    {
      speaker: 'oren',
      italic: true,
      cameraPreset: 'kantin_table4',
      worldCue: 'oren_table4',
      text: '(Oren melompat naik ke sudut bangku yang bersih, mendengkur pelan lalu langsung tidur lagi.)',
    },
    {
      speaker: 'bu_tini',
      cameraPreset: 'kantin_table4',
      text:
        choiceId === 'A'
          ? 'Tuh lihat, Mas Raka. Tadi Bima aja ikut bawa gelasnya, sekarang Meja 4 jadi rebutan.'
          : choiceId === 'B'
            ? 'Makasih ya, Mas Raka. Meja 4 jarang banget kelihatan selega ini jam setengah sembilan.'
            : 'Untung akhirnya dibersihin juga ya, Mas Raka. Kalau nggak, kasihan tuh yang baru datang.',
    },
  ];
}

export function getChapter2IntroLines(ch1Choice?: ChapterChoiceRecord): DialogueLine[] {
  return [
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'taman_benches',
      text: 'Jam sebelas empat puluh. Diskusi kelompok di pendopo baru kelar — revisi Bab 2 akhirnya kelar juga, walau yang ngetik cuma Nadia sama gue.',
    },
    {
      speaker: 'nadia',
      cameraPreset: 'taman_benches',
      text: 'Ka! Sepuluh menit lagi kelas Bu Ratna mulai lho! Anak-anak kelompok kita udah pada kabur ke Gedung C semua!',
    },
    {
      speaker: 'raka',
      cameraPreset: 'taman_benches',
      text: 'Lah, cepat amat mereka ngilangnya. Gelas kopi sama bungkus gorengan mereka masih berceceran semua di bangku taman pendopo.',
    },
    {
      speaker: 'nadia',
      cameraPreset: 'taman_benches',
      text: 'Aku udah beresin tumblerku sendiri sih, tapi tuh lihat — di rumput dekat pendopo juga ada masker bekas sama puntung punya anak lain. Gimana nih, Ka? Kelas bentar lagi!',
      choices: [
        {
          id: 'A',
          text: '"Bentar Nad, semenit doang buat beresin taman pendopo ini, habis itu kita lari bareng ke kelas."',
          quality: 'best',
          scoreDelta: 10,
          worldEffect: 'nadia_waits_happy',
          reflectionNote:
            'Meski kelas Bu Ratna tinggal 10 menit, kamu menyempatkan waktu membereskan bangku taman pendopo bersama Nadia.',
          followupLines: [
            {
              speaker: 'nadia',
              cameraPreset: 'taman_benches',
              text: 'Oke deh, aku tungguin di jalan setapak ya! Cepetan tapi, Bu Ratna kalau nutup pintu nggak pakai kompromi!',
            },
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'player',
              text:
                ch1Choice?.choiceId === 'A'
                  ? 'Abis ngajak Bima pagi tadi, masa sekarang gue sendiri yang kabur? Pungut sampah orang lain di taman pendopo ini berasa lebih berat... tapi nilai kepeduliannya juga dobel sih.'
                  : 'Oke, gerak cepat. Di taman pendopo ada tiga sampah yang jelas bukan punya kelompok kami — kalau sekalian diberesin, dampaknya pasti dobel.',
            },
          ],
        },
        {
          id: 'B',
          text: '"Gue buang punya kelompok kita aja deh, Nad. Yang di rumput kan bukan punya kita."',
          quality: 'middle',
          scoreDelta: 3,
          worldEffect: 'only_own_trash',
          reflectionNote:
            'Di pendopo, kamu memilih fokus membereskan sampah kelompokmu sendiri dulu karena terburu-buru.',
          followupLines: [
            {
              speaker: 'nadia',
              cameraPreset: 'taman_benches',
              text: 'Hmm, ya udah, yang penting cepetan ya Ka. Tapi kalau sempat sekalian ambil yang di pinggir bangku juga enak sih dilihatnya.',
            },
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'player',
              text: 'Bener juga sih, kalau udah sekalian jalan ke tong sampah, ambil sampah orang lain di taman pendopo ini nilainya dobel kok.',
            },
          ],
        },
        {
          id: 'C',
          text: '"Ya udah langsung cabut aja yuk, bukan sampah kita juga kok."',
          quality: 'bad',
          scoreDelta: -12,
          cleanlinessPenalty: 8,
          worldEffect: 'abandon_taman',
          reflectionNote:
            'Kamu sempat ingin langsung pergi dari pendopo karena takut terlambat ke kelas Bu Ratna.',
          followupLines: [
            {
              speaker: 'nadia',
              cameraPreset: 'taman_benches',
              text: 'Eh serius nih ditinggal gini? Yah... aku nggak tega ninggalin gelas jatuh dekat pendopo gitu, Ka. Tiga menit aja yuk, masih keburu kok!',
            },
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'player',
              text: 'Kena sindir halus lagi sama Nadia. Ya udah deh, sikat cepat — sampah orang lain yang nyangkut di rumput sekalian gue angkut.',
            },
          ],
        },
      ],
    },
  ];
}

export function getChapter2PakDarmanLines(ch1Choice?: ChapterChoiceRecord): DialogueLine[] {
  return [
    {
      speaker: 'pak_darman',
      cameraPreset: 'taman_darman',
      text: 'Eh, Mas. Lagi pada beresin bangku taman pendopo ya?',
    },
    {
      speaker: 'raka',
      cameraPreset: 'taman_darman',
      text: 'Iya, Pak Darman. Tadi abis kerja kelompok, masih ada sisa gelas sama bungkus di rumput.',
    },
    {
      speaker: 'pak_darman',
      cameraPreset: 'taman_darman',
      text:
        ch1Choice?.choiceId === 'A'
          ? 'Tadi pagi Bu Tini juga cerita Meja 4 udah rapi duluan sebelum saya sapu. Makasih ya, Dek. Yang begini jarang.'
          : 'Makasih ya, Dek. Yang begini jarang.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'player',
      text: 'Cuma kalimat pendek, tapi entah kenapa rasanya lebih ngena daripada poster "Buanglah Sampah pada Tempatnya" ukuran dua meter.',
    },
  ];
}

export function getChapter2PayoffLines(): DialogueLine[] {
  return [
    {
      speaker: 'mahasiswa_2',
      cameraPreset: 'taman_benches',
      worldCue: 'spawn_happy_taman',
      text: 'Wah, bangku dekat pendopo teduh banget, bersih lagi! Sini aja ngerjain presentasinya.',
    },
    {
      speaker: 'oren',
      italic: true,
      cameraPreset: 'taman_benches',
      worldCue: 'oren_bench',
      text: '(Kupu-kupu mulai berputar di atas bunga dekat pendopo. Oren meregangkan badan, lalu tidur siang di bawah bangku taman pendopo yang teduh.)',
    },
    {
      speaker: 'nadia',
      cameraPreset: 'taman_benches',
      text: 'Lihat tuh, Ka, masih sisa empat menit buat ke kelas! Nggak sampai telat kan? Ayo jalan!',
    },
  ];
}

export function getChapter3IntroLines(): DialogueLine[] {
  return [
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'kelas_desk',
      worldCue: 'oren_door',
      text: 'Jam tiga lewat sepuluh. Kelas terakhir baru bubar, ruangan langsung sepi. Matahari sore masuk miring dari jendela.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'kelas_desk',
      text: 'Di mejaku — dan hampir semua meja baris depan — masih banyak botol minum, tisu, sama bungkus permen. Jelas bukan punya gue; ini peninggalan kelas sesi sebelumnya.',
    },
    {
      speaker: 'oren',
      italic: true,
      cameraPreset: 'kelas_door_oren',
      text: '(Nggak ada satu pun manusia di ruang kelas Gedung D ini. Cuma Oren yang duduk tegak di ambang pintu, menatap ke dalam tanpa berkedip.)',
      choices: [
        {
          id: 'A',
          text: '(Buang sampah di mejaku — sekalian beresin semua meja di ruang kelas Gedung D sebelum pulang.)',
          quality: 'best',
          scoreDelta: 10,
          worldEffect: 'throw_last_trash',
          reflectionNote:
            'Saat ruang kelas Gedung D kosong tanpa ada yang melihat, kamu tetap memilih membereskan seluruh ruang kelas Gedung D sampai tuntas.',
          followupLines: [
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'kelas_desk',
              text: 'Nggak ada Bu Tini, nggak ada Nadia, nggak ada Pak Darman. Ya udah, beresin pelan-pelan semua meja sebelum pulang deh.',
            },
            {
              speaker: 'oren',
              italic: true,
              cameraPreset: 'kelas_door_oren',
              text: '(Oren berkedip pelan — tanda setuju versi kucing — lalu duduk santai menunggu di ambang pintu.)',
            },
          ],
        },
        {
          id: 'B',
          text: '(Biarin aja deh, bukan gue yang buang kok. Capek juga.)',
          quality: 'bad',
          scoreDelta: -10,
          cleanlinessPenalty: 8,
          worldEffect: 'leave_last_trash',
          reflectionNote:
            'Saat tidak ada yang melihat di ruang kelas Gedung D, kamu sempat ingin membiarkan sampah orang lain di meja.',
          followupLines: [
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'kelas_desk',
              text: 'Lagian bukan salah gue kan... tapi kenapa langkah keluar kelas malah berasa ada yang ketinggalan ya. Ya udah deh, tanggung — beresin aja sekalian sebelum pulang.',
            },
          ],
        },
        {
          id: 'C',
          text: '(Geser pelan ke meja sebelah aja biar meja yang gue duduki kelihatan bersih.)',
          quality: 'worst',
          scoreDelta: -16,
          cleanlinessPenalty: 12,
          worldEffect: 'move_trash_other_desk',
          reflectionNote:
            'Kamu sempat memindahkan sampah di mejamu ke meja sebelah, dan Oren menatap datar dari ambang pintu.',
          followupLines: [
            {
              speaker: 'narator',
              italic: true,
              cameraPreset: 'kelas_desk',
              text: 'Sampah itu berpindah rapi ke meja sebelah. Mejamu kosong — meja sebelah yang kena getahnya.',
            },
            {
              speaker: 'oren',
              italic: true,
              cameraPreset: 'kelas_door_oren',
              text: '(Oren menatapmu datar. Lama sekali. Tidak mengeong, tidak berkedip. Cuma menatap.)',
            },
            {
              speaker: 'raka_inner',
              italic: true,
              cameraPreset: 'kelas_door_oren',
              text: '...Oke, tatapan kucing barusan jujur lebih nyelekit dari nilai kuis. Iya deh, iya, gue beresin semuanya sekarang.',
            },
          ],
        },
      ],
    },
  ];
}

export function getChapter3PayoffLines(ch3ChoiceId: 'A' | 'B' | 'C'): DialogueLine[] {
  return [
    {
      speaker: 'mahasiswa_1',
      cameraPreset: 'kelas_desk',
      worldCue: 'spawn_next_class',
      text:
        ch3ChoiceId === 'A'
          ? 'Eh, kelasnya bersih banget sore ini! Enak nih duduk baris depan, mejanya nggak lengket.'
          : 'Lumayan bersih sih dibanding kemarin, cuma masih ada satu bekas tisu tuh di pojok meja.',
    },
    {
      speaker: 'mahasiswa_2',
      cameraPreset: 'kelas_desk',
      text:
        ch3ChoiceId === 'A'
          ? 'Iya lho, jarang-jarang habis jam tiga masih serapi ini. Siapa ya yang kelas sebelumnya?'
          : 'Ya udah sini aja duduknya, masih mending kok.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'player',
      text: 'Mereka nggak tahu siapa yang tadi beresin. Dan aku juga nggak bilang apa-apa. Anehnya, justru itu bagian yang paling enak.',
    },
  ];
}

export function getEpilogueLines(params: {
  cleanliness: number;
  choices: ChapterChoiceRecord[];
}): DialogueLine[] {
  const ch1 = params.choices.find((c) => c.chapterIndex === 0);
  const orenFollows = params.cleanliness >= 65;

  return [
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'epilogue_kantin',
      worldCue: orenFollows ? 'oren_follow' : undefined,
      text: 'Jam lima lewat lima. Langit kampus berubah oranye hangat. Waktunya pulang sebelum parkiran macet total.',
    },
    {
      speaker: 'bu_tini',
      cameraPreset: 'epilogue_kantin',
      text: 'Hati-hati di jalan, Mas Raka! Besok nasi geprek level tiga lagi ya. Meja 4 hari ini aman sampai sore lho.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'epilogue_taman',
      text: 'Di plaza, anak-anak angkatan baru lagi duduk melingkar dekat pendopo. Bangku yang tadi siang penuh bungkus sekarang dipakai latihan gitar pelan-pelan.',
    },
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'epilogue_kelas',
      text: 'Lampu Ruang Kelas Gedung D menyala buat kelas sore. Nggak ada yang tahu soal satu jam kecil hari ini — selain mungkin satu kucing oranye.',
    },
    {
      speaker: 'narator',
      italic: true,
      cameraPreset: 'epilogue_gate_bima',
      worldCue: 'bima_throw_cup',
      text: 'Di dekat gerbang plaza, Bima berjalan sambil menghabiskan es kopinya. Tanpa ada yang mengingatkan, ia berhenti sebentar di depan tong sampah, lalu memasukkan gelas plastiknya ke sana.',
    },
    {
      speaker: 'bima',
      cameraPreset: 'epilogue_gate_bima',
      text:
        ch1?.choiceId === 'A'
          ? 'Eh, Ka! Duluan ya, motor gue parkir di ujung. Besok ketemu Meja 4 lagi!'
          : 'Eh, Ka! Baru pulang juga? Duluan ya, takut kena macet!',
    },
    ...(orenFollows
      ? [
          {
            speaker: 'oren' as const,
            italic: true,
            cameraPreset: 'epilogue_gate_bima' as const,
            text: '(Oren berjalan santai tiga langkah di belakang Raka sampai batas plaza, lalu duduk mengantar dari jauh.)',
          },
        ]
      : []),
    {
      speaker: 'raka_inner',
      italic: true,
      cameraPreset: 'sweep_campus',
      text: 'Kita memang nggak selalu bisa ninggalin hal besar di kampus ini. Tapi meja yang bersih buat orang berikutnya... kayaknya itu juga peninggalan yang layak.',
    },
  ];
}
