// =====================================================
// data.js - data awal peta
// Semua perubahan lewat aplikasi disimpan terpisah di browser,
// jadi isi file ini selalu bisa dipulihkan dengan tombol
// "Kembalikan data awal".
// =====================================================

// Kategori jenjang sekolah dan warna awalnya (warna seragam)
const KATEGORI = {
  TK:  { nama: "TK",      warna: "#b45309" },
  SD:  { nama: "SD",      warna: "#c1121f" },
  SMP: { nama: "SMP/MTs", warna: "#1d3b72" },
  SMA: { nama: "SMA/SMK", warna: "#5b6470" }
};

const DATA_AWAL = {
  judul: "Peta Sebaran Sekolah di Sekitar Desa Kluwut",
  subjudul: "Kecamatan Wonosari dan Kromengan, Kabupaten Malang",
  keterangan: "Peta ini menunjukkan letak sekolah dari jenjang TK sampai SMA/SMK di Desa Kluwut dan sekitarnya.",
  sumber: "Titik sekolah: Google Maps. Jumlah siswa: Kemendikdasmen. Batas desa: cahyadsn/wilayah_boundaries (disederhanakan).",
  pembuat: "Rony Zico Nurdin Puji Prasetyo\nNIM 202402011030, INFORMATIKA-KK",

  // Titik (Point). posisi = [latitude, longitude]
  // geser = pergeseran label marker yang berdekatan (tidak wajib)
  sekolah: [
      { nama: "SDN 1 Kluwut", kategori: "SD", posisi: [-8.115612, 112.508518],
       alamat: "Jl. Desa Kluwut, Kluwut, Kec. Wonosari",
        deskripsi: "Sekolah dasar negeri di Kluwut bagian selatan, dekat Masjid Al-Hidayah.",
        siswa: 104, npsn: "20518679" },
      { nama: "SDN 2 Kluwut", kategori: "SD", posisi: [-8.098799, 112.503158],
       alamat: "Jl. Raya Gunung Kawi No. 267, Ngrejo, Kluwut, Kec. Wonosari",
        deskripsi: "Sekolah dasar negeri di Dusun Ngrejo, di tepi jalan utama.",
        siswa: 141, npsn: "20518493", geser: 15 },
      { nama: "SDN 3 Kluwut", kategori: "SD", posisi: [-8.119763, 112.501241],
       alamat: "Mulyosari, Kluwut, Kec. Wonosari",
        deskripsi: "Sekolah dasar negeri di Mulyosari, Kluwut bagian barat daya.",
        siswa: 30, npsn: "20518557" },
      { nama: "TK Dharma Wanita Persatuan 02 Kluwut", kategori: "TK", posisi: [-8.100197, 112.502958],
       alamat: "Ngrejo, Kluwut, Kec. Wonosari",
        deskripsi: "Taman kanak-kanak di Dusun Ngrejo, berdekatan dengan SDN 2 Kluwut.",
        siswa: "", npsn: "", geser: -15 },
      { nama: "SDN 2 Plandi", kategori: "SD", posisi: [-8.113717, 112.512914],
       alamat: "Jl. Juanda No. 16, Plandi, Kec. Wonosari",
        deskripsi: "Sekolah dasar negeri di Desa Plandi, dekat batas timur Desa Kluwut.",
        siswa: "", npsn: "" },
      { nama: "SDN 1 Ngadirejo", kategori: "SD", posisi: [-8.128609, 112.516087],
       alamat: "Jl. Raya Ngadirejo No. 133, Ngadirejo, Kec. Kromengan",
        deskripsi: "Sekolah dasar negeri di Desa Ngadirejo, dekat SMPN 1 Kromengan.",
        siswa: 176, npsn: "20517196", geser: 15 },
      { nama: "SMPN 1 Kromengan", kategori: "SMP", posisi: [-8.127325, 112.515950],
       alamat: "Jl. Keramat, Ngadirejo, Kec. Kromengan",
        deskripsi: "Sekolah menengah pertama negeri di sebelah tenggara Desa Kluwut.",
        siswa: 562, npsn: "20517474", geser: -15 },
      { nama: "MTs Miftahul Huda Kromengan", kategori: "SMP", label: "MTs", posisi: [-8.133169, 112.498597],
       alamat: "Jl. Raya Krajan, Kromengan, Kec. Kromengan",
        deskripsi: "Madrasah tsanawiyah (setingkat SMP), satu lokasi dengan MA Miftahul Huda.",
        siswa: "", npsn: "" },
      { nama: "SMA PGRI 1 Kromengan", kategori: "SMA", posisi: [-8.128238, 112.491175],
       alamat: "Jl. Dr. Soetomo No. 1, Kromengan, Kec. Kromengan",
        deskripsi: "Sekolah menengah atas swasta, satu lokasi dengan SMP PGRI 1 Kromengan.",
        siswa: 55, npsn: "20517819" },
      { nama: "SMK PGRI Kromengan", kategori: "SMA", label: "SMK", posisi: [-8.142961, 112.525249],
       alamat: "Jl. Kalibiru No. 20, Slorok, Kec. Kromengan",
        deskripsi: "Sekolah menengah kejuruan swasta di Desa Slorok.",
        siswa: 130, npsn: "20549522" },
    // --- 5 marker baru di minggu 10 ---
    { nama: "SDN 1 Bangelan", kategori: "SD", posisi: [-8.103300, 112.498200],
      alamat: "Dusun Bangelan, Bangelan, Kec. Wonosari",
      deskripsi: "Sekolah dasar negeri di Desa Bangelan, sebelah barat Desa Kluwut.",
      siswa: 94, npsn: "20518649" },
    { nama: "SDN 1 Plandi", kategori: "SD", posisi: [-8.108921, 112.524356],
      alamat: "Pandanploso, Plandi, Kec. Wonosari",
      deskripsi: "Sekolah dasar negeri di Pandanploso, Desa Plandi.",
      siswa: "", npsn: "" },
    { nama: "TK PGRI 5 Ngadirejo", kategori: "TK", posisi: [-8.126247, 112.504511],
      alamat: "Jl. Slorok, Cendol, Ngadirejo, Kec. Kromengan",
      deskripsi: "PAUD dan taman kanak-kanak di Dusun Cendol.",
      siswa: "", npsn: "" },
    { nama: "SMP Dharma Wanita 09 Kromengan", kategori: "SMP", posisi: [-8.131398, 112.491215],
      alamat: "Jl. Nailun Selatan No. 22, Kromengan, Kec. Kromengan",
      deskripsi: "Sekolah menengah pertama swasta di pusat Kromengan.",
      siswa: 36, npsn: "20517404", geser: 15 },
    { nama: "SMK Roudlotul Ulum Kromengan", kategori: "SMA", label: "SMK", posisi: [-8.131019, 112.490535],
      alamat: "Jl. Prambanan No. 12, Kromengan, Kec. Kromengan",
      deskripsi: "Sekolah menengah kejuruan swasta di pusat Kromengan.",
      siswa: "", npsn: "", geser: -15 }
  ],

  // Garis (Line)
  garis: [
    { nama: "Jalan utama Wonosari–Ngadirejo", keterangan: "Jalan yang melewati Desa Kluwut.",
      warna: "#7a3e9d", titik: [
      [-8.07516, 112.49990], [-8.07628, 112.50017], [-8.07668, 112.50033], [-8.07681, 112.50049],
      [-8.07735, 112.50084], [-8.07812, 112.50162], [-8.07924, 112.50176], [-8.07983, 112.50192],
      [-8.08023, 112.50189], [-8.08029, 112.50195], [-8.08119, 112.50184], [-8.08304, 112.50187],
      [-8.08322, 112.50200], [-8.08496, 112.50189], [-8.08616, 112.50192], [-8.09215, 112.50260],
      [-8.09348, 112.50268], [-8.09784, 112.50324], [-8.09824, 112.50324], [-8.09832, 112.50316],
      [-8.09890, 112.50316], [-8.09898, 112.50324], [-8.09989, 112.50330], [-8.10024, 112.50340],
      [-8.10184, 112.50351], [-8.10240, 112.50346], [-8.10395, 112.50349], [-8.10513, 112.50359],
      [-8.10596, 112.50376], [-8.10654, 112.50376], [-8.10791, 112.50354], [-8.10865, 112.50354],
      [-8.11159, 112.50419], [-8.11253, 112.50462], [-8.11266, 112.50462], [-8.11392, 112.50529],
      [-8.11450, 112.50613], [-8.11456, 112.50651], [-8.11469, 112.50667], [-8.11480, 112.50670],
      [-8.11480, 112.50680], [-8.11536, 112.50699], [-8.11571, 112.50726], [-8.11571, 112.50751],
      [-8.11549, 112.50805], [-8.11530, 112.50834], [-8.11528, 112.50856], [-8.11536, 112.50869],
      [-8.11557, 112.50883], [-8.11573, 112.50885], [-8.11589, 112.50904], [-8.11597, 112.51026],
      [-8.11595, 112.51252], [-8.11656, 112.51255], [-8.11768, 112.51242], [-8.12075, 112.51247],
      [-8.12201, 112.51255], [-8.12377, 112.51298], [-8.12468, 112.51328], [-8.12650, 112.51350],
      [-8.12791, 112.51355], [-8.12799, 112.51360], [-8.12821, 112.51487], [-8.12866, 112.51654]
    ] }
  ],

  // Area (Polygon)
  area: [
    { nama: "Batas Desa Kluwut", keterangan: "Desa Kluwut, Kecamatan Wonosari.",
      warna: "#1b7f4b", titik: [
      [-8.08467, 112.50191], [-8.08491, 112.50305], [-8.08550, 112.50300], [-8.08541, 112.50369],
      [-8.08598, 112.50374], [-8.08661, 112.50447], [-8.08794, 112.50419], [-8.08836, 112.50360],
      [-8.08928, 112.50390], [-8.09012, 112.50375], [-8.09147, 112.50388], [-8.09301, 112.50451],
      [-8.09344, 112.50450], [-8.09555, 112.50553], [-8.09598, 112.50623], [-8.09642, 112.50795],
      [-8.09624, 112.50866], [-8.09674, 112.50918], [-8.09689, 112.50965], [-8.09751, 112.51016],
      [-8.09850, 112.50941], [-8.09913, 112.50950], [-8.09980, 112.50924], [-8.10148, 112.50905],
      [-8.10256, 112.50912], [-8.10327, 112.50939], [-8.10353, 112.51126], [-8.10491, 112.51102],
      [-8.10744, 112.51021], [-8.10773, 112.51058], [-8.10833, 112.51080], [-8.10951, 112.51036],
      [-8.11030, 112.51118], [-8.11053, 112.51118], [-8.11105, 112.51167], [-8.11189, 112.51196],
      [-8.11284, 112.51273], [-8.11650, 112.51255], [-8.11647, 112.51234], [-8.11735, 112.51226],
      [-8.12018, 112.51233], [-8.12142, 112.51219], [-8.12202, 112.51225], [-8.12232, 112.51240],
      [-8.12241, 112.51267], [-8.12414, 112.51313], [-8.12517, 112.51035], [-8.12658, 112.50998],
      [-8.12665, 112.50984], [-8.12621, 112.50867], [-8.12625, 112.50804], [-8.12565, 112.50739],
      [-8.12546, 112.50630], [-8.12499, 112.50605], [-8.12465, 112.50607], [-8.12411, 112.50642],
      [-8.12389, 112.50632], [-8.12376, 112.50602], [-8.12332, 112.50594], [-8.12226, 112.50628],
      [-8.12170, 112.50672], [-8.12130, 112.50670], [-8.12126, 112.50513], [-8.12049, 112.50499],
      [-8.11937, 112.50522], [-8.11936, 112.50495], [-8.11959, 112.50493], [-8.11973, 112.50426],
      [-8.11959, 112.50396], [-8.12092, 112.50363], [-8.12096, 112.50302], [-8.12140, 112.50270],
      [-8.12236, 112.50368], [-8.12366, 112.50348], [-8.12387, 112.50401], [-8.12420, 112.50408],
      [-8.12463, 112.50383], [-8.12549, 112.50375], [-8.12562, 112.50321], [-8.12582, 112.50307],
      [-8.12617, 112.50311], [-8.12625, 112.50337], [-8.12669, 112.50324], [-8.12634, 112.50150],
      [-8.12738, 112.50108], [-8.12682, 112.49982], [-8.12685, 112.49893], [-8.12647, 112.49888],
      [-8.12597, 112.49851], [-8.12404, 112.49841], [-8.12394, 112.49859], [-8.12303, 112.49866],
      [-8.12261, 112.49858], [-8.12168, 112.49796], [-8.11919, 112.49805], [-8.11846, 112.49883],
      [-8.11657, 112.49939], [-8.11642, 112.50011], [-8.11671, 112.50138], [-8.11688, 112.50139],
      [-8.11696, 112.50220], [-8.11612, 112.50235], [-8.11565, 112.50277], [-8.11453, 112.50295],
      [-8.11393, 112.50214], [-8.11284, 112.50262], [-8.11248, 112.50259], [-8.11163, 112.50210],
      [-8.11040, 112.50175], [-8.10996, 112.50123], [-8.10954, 112.50121], [-8.10904, 112.50146],
      [-8.10846, 112.50120], [-8.10805, 112.50153], [-8.10685, 112.50184], [-8.10613, 112.50072],
      [-8.10591, 112.49981], [-8.10555, 112.49978], [-8.10480, 112.50024], [-8.10429, 112.50026],
      [-8.10411, 112.50003], [-8.10406, 112.49939], [-8.10388, 112.49925], [-8.10183, 112.50016],
      [-8.10084, 112.49923], [-8.10017, 112.50002], [-8.09968, 112.50021], [-8.09923, 112.49952],
      [-8.09878, 112.49932], [-8.09837, 112.49878], [-8.09837, 112.49776], [-8.09814, 112.49753],
      [-8.09748, 112.49733], [-8.09706, 112.49666], [-8.09682, 112.49685], [-8.09655, 112.49751],
      [-8.09537, 112.49694], [-8.09388, 112.49679], [-8.09219, 112.49694], [-8.09197, 112.49973],
      [-8.09221, 112.50109], [-8.09208, 112.50254], [-8.08625, 112.50190]
    ] }
  ]
};
