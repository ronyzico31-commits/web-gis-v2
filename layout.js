// =====================================================
// layout.js - halaman "Layout dan export"
// Seluruh layout digambar ke satu <canvas>: peta, judul, legenda,
// skala, arah utara, sumber, dan pembuat. Canvas yang sama dipakai
// untuk pratinjau, JPG, dan PDF, jadi hasilnya selalu sama.
// Isi file:
//   1. Pengaturan layout
//   2. Menghitung wilayah dan skala peta
//   3. Mengambil gambar peta dasar (tile)
//   4. Menggambar peta dan elemennya
//   5. Menggambar kolom informasi
//   6. Menyusun layout lengkap
//   7. Pratinjau, export JPG, dan export PDF
// =====================================================


// ---------- 1. PENGATURAN LAYOUT ----------

const formLayout = document.getElementById("form-layout");
const KERTAS = { A4: [297, 210], A3: [420, 297] };        // mm, posisi landscape
const ISIAN_TEKS = ["judul", "subjudul", "keterangan", "sumber", "pembuat"];

Object.keys(PETA_DASAR).forEach(function (kode) {
  formLayout.elements.dasar.add(new Option(PETA_DASAR[kode].nama, kode));
});

function tanggalHariIni() {
  const t = new Date();
  return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
}

function teksTanggal(nilai) {
  if (!nilai) return "";
  return new Date(nilai + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

// Dipanggil setiap kali halaman layout dibuka
function siapkanLayout() {
  const f = formLayout.elements;
  ISIAN_TEKS.forEach(function (nama) { f[nama].value = data[nama]; });
  if (!f.tanggal.value) f.tanggal.value = tanggalHariIni();
  f.dasar.value = dasarAktif;
  perbaruiPratinjau();
}

function ambilPengaturan() {
  const f = formLayout.elements;
  let ukuran = KERTAS[f.kertas.value].slice();
  if (f.orientasi.value === "portrait") ukuran.reverse();
  return {
    kertas: f.kertas.value, orientasi: f.orientasi.value, lebar: ukuran[0], tinggi: ukuran[1],
    k: f.kertas.value === "A3" ? Math.SQRT2 : 1,          // A3 = A4 diperbesar 1,41 kali
    dasar: f.dasar.value, wilayah: f.wilayah.value, tema: f.tema.value, tanggal: f.tanggal.value
  };
}


// ---------- 2. WILAYAH DAN SKALA PETA ----------

// Proyeksi Web Mercator: derajat menjadi angka 0 sampai 1
function proyeksi(posisi) {
  const s = Math.sin(posisi[0] * Math.PI / 180);
  return [posisi[1] / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
}
function lintangDari(y) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI; }

// Menentukan pusat peta dan skala supaya wilayah muat di bingkai.
// Hasil: pusat (0-1), dunia = lebar dunia dalam px canvas, skala = penyebut skala kertas
function hitungTampilan(bingkai, dpi, wilayah) {
  let titik;
  if (wilayah === "editor") {
    const b = map.getBounds();
    titik = [[b.getNorth(), b.getWest()], [b.getSouth(), b.getEast()]];
  } else {
    titik = semuaTitik();
  }
  const p = titik.map(proyeksi);
  const xs = p.map(function (t) { return t[0]; });
  const ys = p.map(function (t) { return t[1]; });
  const kiri = Math.min.apply(null, xs), kanan = Math.max.apply(null, xs);
  const atas = Math.min.apply(null, ys), bawah = Math.max.apply(null, ys);
  const pusat = [(kiri + kanan) / 2, (atas + bawah) / 2];

  // Sisakan ruang di tepi supaya marker tidak terpotong bingkai
  const ruang = wilayah === "editor" ? 1 : 0.86;
  const dunia = Math.min(bingkai.w * ruang / Math.max(kanan - kiri, 1e-6), bingkai.h * ruang / Math.max(bawah - atas, 1e-6));

  // Jarak sebenarnya (meter) untuk 1 px di pusat peta, lalu diubah ke skala kertas
  const kelilingBumi = 40075016.686 * Math.cos(lintangDari(pusat[1]) * Math.PI / 180);
  const pxPerMeterKertas = dpi / 0.0254;
  let skala = kelilingBumi / dunia * pxPerMeterKertas;

  // Bulatkan ke atas supaya skalanya angka rapi, misalnya 1:50.000
  const langkah = skala < 10000 ? 500 : skala < 100000 ? 2500 : 25000;
  skala = Math.max(Math.ceil(skala / langkah) * langkah, 1000);
  return { pusat: pusat, dunia: kelilingBumi * pxPerMeterKertas / skala, skala: skala, meterPerPx: skala / pxPerMeterKertas };
}


// ---------- 3. MENGAMBIL GAMBAR PETA DASAR ----------

const simpananTile = new Map();

function ambilTile(url) {
  if (!simpananTile.has(url)) {
    simpananTile.set(url, new Promise(function (selesai) {
      const gambar = new Image();
      const batasWaktu = setTimeout(function () { gagal(); }, 15000);
      function gagal() { clearTimeout(batasWaktu); simpananTile.delete(url); selesai(null); }
      gambar.crossOrigin = "anonymous";                   // tanpa CORS, canvas tidak boleh diekspor
      gambar.referrerPolicy = "strict-origin-when-cross-origin";
      gambar.onload = function () { clearTimeout(batasWaktu); selesai(gambar); };
      gambar.onerror = gagal;
      gambar.src = url;
    }));
  }
  return simpananTile.get(url);
}

// Menggambar semua tile yang menutupi bingkai. Hasil: jumlah tile yang gagal
async function gambarTile(ctx, bingkai, tampilan, dpi, dasar) {
  const d = PETA_DASAR[dasar];
  // Pilih tingkat zoom supaya tulisan di peta dasar terbaca saat dicetak (sekitar 140 px per inci)
  const zoom = Math.min(Math.max(Math.round(Math.log2(tampilan.dunia / (256 * dpi / 140))), 0), d.maxZoom);
  const jumlah = Math.pow(2, zoom);
  const ukuran = tampilan.dunia / jumlah;
  const x0 = tampilan.pusat[0] * tampilan.dunia - bingkai.w / 2;
  const y0 = tampilan.pusat[1] * tampilan.dunia - bingkai.h / 2;

  const tugas = [];
  for (let x = Math.floor(x0 / ukuran); x * ukuran < x0 + bingkai.w; x++) {
    for (let y = Math.floor(y0 / ukuran); y * ukuran < y0 + bingkai.h; y++) {
      if (y < 0 || y >= jumlah) continue;
      const url = d.url.replace("{z}", zoom).replace("{x}", (x + jumlah) % jumlah).replace("{y}", y);
      tugas.push(ambilTile(url).then(function (gambar) { return { gambar: gambar, x: x, y: y }; }));
    }
  }
  const hasil = await Promise.all(tugas);
  ctx.imageSmoothingQuality = "high";
  hasil.forEach(function (t) {
    if (!t.gambar) return;
    // Koordinat dibulatkan supaya tidak ada celah antartile
    const kiri = Math.floor(bingkai.x + t.x * ukuran - x0), kanan = Math.ceil(bingkai.x + (t.x + 1) * ukuran - x0);
    const atas = Math.floor(bingkai.y + t.y * ukuran - y0), bawah = Math.ceil(bingkai.y + (t.y + 1) * ukuran - y0);
    ctx.drawImage(t.gambar, kiri, atas, kanan - kiri, bawah - atas);
  });
  return hasil.filter(function (t) { return !t.gambar; }).length;
}


// ---------- 4. MENGGAMBAR PETA DAN ELEMENNYA ----------

// Semua ukuran di bawah ditulis dalam mm, lalu dikali "mm" (jumlah px per mm)

function aturHuruf(ctx, mm, ukuran, tebal) {
  ctx.font = (tebal || 400) + " " + (ukuran * mm) + "px Lexend, 'Segoe UI', sans-serif";
}

function kotakBulat(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function teksBerbingkai(ctx, mm, teks, x, y) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 0.8 * mm;
  ctx.strokeStyle = "#ffffff";
  ctx.strokeText(teks, x, y);
  ctx.fillStyle = "#1c2733";
  ctx.fillText(teks, x, y);
}

function gambarObjek(ctx, mm, bingkai, tampilan) {
  function keCanvas(posisi) {
    const p = proyeksi(posisi);
    return [bingkai.x + bingkai.w / 2 + (p[0] - tampilan.pusat[0]) * tampilan.dunia,
            bingkai.y + bingkai.h / 2 + (p[1] - tampilan.pusat[1]) * tampilan.dunia];
  }
  function jalur(titik) {
    ctx.beginPath();
    titik.forEach(function (t, i) {
      const c = keCanvas(t);
      if (i === 0) ctx.moveTo(c[0], c[1]); else ctx.lineTo(c[0], c[1]);
    });
  }
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  data.area.forEach(function (b) {
    jalur(b.titik);
    ctx.closePath();
    ctx.globalAlpha = 0.14; ctx.fillStyle = b.warna; ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = b.warna; ctx.lineWidth = 0.6 * mm; ctx.stroke();
  });
  data.garis.forEach(function (b) {
    jalur(b.titik);
    ctx.strokeStyle = b.warna; ctx.lineWidth = 0.9 * mm; ctx.stroke();
  });

  // Marker bernomor. Nomornya sama dengan daftar sekolah di layout
  data.sekolah
    .map(function (s, i) { return { s: s, nomor: i + 1, c: keCanvas(s.posisi) }; })
    .sort(function (a, b) { return a.c[1] - b.c[1]; })
    .forEach(function (m) { gambarMarker(ctx, mm, m.c[0], m.c[1], m.s, m.nomor); });
}

function gambarMarker(ctx, mm, x, y, s, nomor) {
  const w = 5.2 * mm, h = 4.2 * mm, ujung = 1.6 * mm;
  const tengah = x + (s.geser || 0) / 15 * 1.9 * mm;
  // Ujung runcing yang menunjuk lokasi
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 1 * mm, y - ujung - 0.3 * mm);
  ctx.lineTo(x + 1 * mm, y - ujung - 0.3 * mm);
  ctx.closePath();
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#3a4653"; ctx.lineWidth = 0.2 * mm;
  ctx.stroke(); ctx.fill();
  // Kotak berwarna sesuai kategori
  kotakBulat(ctx, tengah - w / 2, y - ujung - h, w, h, 0.7 * mm);
  ctx.strokeStyle = "#3a4653"; ctx.lineWidth = 0.9 * mm; ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 0.6 * mm; ctx.stroke();
  ctx.fillStyle = data.warna[s.kategori]; ctx.fill();
  ctx.fillStyle = warnaTeks(data.warna[s.kategori]);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  aturHuruf(ctx, mm, 2.7, 700);
  ctx.fillText(nomor, tengah, y - ujung - h / 2 + 0.1 * mm);
}

// Garis kecil dan angka koordinat di tepi atas dan kiri peta
function gambarKoordinat(ctx, mm, bingkai, tampilan) {
  const x0 = tampilan.pusat[0] - bingkai.w / 2 / tampilan.dunia, x1 = tampilan.pusat[0] + bingkai.w / 2 / tampilan.dunia;
  const y0 = tampilan.pusat[1] - bingkai.h / 2 / tampilan.dunia, y1 = tampilan.pusat[1] + bingkai.h / 2 / tampilan.dunia;
  const barat = (x0 - 0.5) * 360, timur = (x1 - 0.5) * 360, utara = lintangDari(y0), selatan = lintangDari(y1);
  const jarak = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]
    .find(function (j) { return (timur - barat) / j <= 6; }) || 20;
  const desimal = jarak < 0.01 ? 3 : 2;
  aturHuruf(ctx, mm, 2.3, 500);
  ctx.textBaseline = "middle";

  function tanda(ax, ay, bx, by) {
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
    ctx.strokeStyle = "#1c2733"; ctx.lineWidth = 0.35 * mm; ctx.stroke();
  }
  for (let i = Math.ceil(barat / jarak); i * jarak < timur; i++) {
    const x = bingkai.x + (proyeksi([0, i * jarak])[0] - x0) * tampilan.dunia;
    if (x < bingkai.x + 18 * mm || x > bingkai.x + bingkai.w - 26 * mm) continue;   // beri ruang untuk arah utara
    tanda(x, bingkai.y, x, bingkai.y + 2 * mm);
    ctx.textAlign = "center";
    teksBerbingkai(ctx, mm, angkaKoma(Math.abs(i * jarak), desimal) + "° " + (i < 0 ? "BB" : "BT"), x, bingkai.y + 4 * mm);
  }
  for (let i = Math.ceil(selatan / jarak); i * jarak < utara; i++) {
    const y = bingkai.y + (proyeksi([i * jarak, 0])[1] - y0) * tampilan.dunia;
    if (y < bingkai.y + 8 * mm || y > bingkai.y + bingkai.h - 18 * mm) continue;    // beri ruang untuk skala
    tanda(bingkai.x, y, bingkai.x + 2 * mm, y);
    ctx.textAlign = "left";
    teksBerbingkai(ctx, mm, angkaKoma(Math.abs(i * jarak), desimal) + "° " + (i < 0 ? "LS" : "LU"), bingkai.x + 2.8 * mm, y);
  }
}

function gambarUtara(ctx, mm, bingkai) {
  const w = 12 * mm, h = 16 * mm, x = bingkai.x + bingkai.w - w - 3 * mm, y = bingkai.y + 3 * mm, cx = x + w / 2;
  kotakBulat(ctx, x, y, w, h, 1 * mm);
  ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.fillStyle = "#1c2733";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  aturHuruf(ctx, mm, 3.6, 700);
  ctx.fillText("U", cx, y + 3.2 * mm);
  // Panah: separuh hitam, separuh putih
  ctx.lineWidth = 0.3 * mm; ctx.strokeStyle = "#1c2733"; ctx.lineJoin = "miter";
  [[-1, "#1c2733"], [1, "#ffffff"]].forEach(function (sisi) {
    ctx.beginPath();
    ctx.moveTo(cx, y + 5.6 * mm);
    ctx.lineTo(cx + sisi[0] * 2.8 * mm, y + 14.4 * mm);
    ctx.lineTo(cx, y + 12.4 * mm);
    ctx.closePath();
    ctx.fillStyle = sisi[1]; ctx.fill(); ctx.stroke();
  });
}

function gambarSkala(ctx, mm, bingkai, tampilan) {
  // Cari panjang rapi yang gambarnya sekitar 20-50 mm
  const maksMeter = 50 * mm * tampilan.meterPerPx;
  const pangkat = Math.pow(10, Math.floor(Math.log10(maksMeter)));
  const meter = [5, 2, 1].map(function (n) { return n * pangkat; }).find(function (m) { return m <= maksMeter; });
  const panjang = meter / tampilan.meterPerPx;
  const w = Math.max(panjang, 34 * mm) + 12 * mm, h = 12.5 * mm, x = bingkai.x + 3 * mm, y = bingkai.y + bingkai.h - h - 3 * mm;
  kotakBulat(ctx, x, y, w, h, 1 * mm);
  ctx.fillStyle = "#ffffff"; ctx.fill();

  ctx.fillStyle = "#1c2733"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  aturHuruf(ctx, mm, 2.8, 600);
  ctx.fillText("Skala 1:" + tampilan.skala.toLocaleString("id-ID"), x + 3 * mm, y + 3 * mm);

  const bx = x + 3 * mm, by = y + 5.4 * mm, tinggi = 1.6 * mm;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#1c2733" : "#ffffff";
    ctx.fillRect(bx + panjang * i / 4, by, panjang / 4, tinggi);
  }
  ctx.strokeStyle = "#1c2733"; ctx.lineWidth = 0.25 * mm; ctx.strokeRect(bx, by, panjang, tinggi);
  ctx.fillStyle = "#1c2733"; ctx.textAlign = "center";
  aturHuruf(ctx, mm, 2.3, 500);
  const km = meter >= 1000;
  [0, 0.5, 1].forEach(function (bagian) {
    const nilai = meter * bagian / (km ? 1000 : 1);
    const teks = nilai.toLocaleString("id-ID") + (bagian === 1 ? (km ? " km" : " m") : "");
    ctx.fillText(teks, bx + panjang * bagian + (bagian === 1 ? 1.2 * mm : bagian === 0 ? 0.6 * mm : 0), by + tinggi + 2.2 * mm);
  });
}

function gambarKredit(ctx, mm, bingkai, dasar) {
  aturHuruf(ctx, mm, 2, 400);
  const teks = PETA_DASAR[dasar].kredit;
  const w = ctx.measureText(teks).width + 2 * mm, h = 3.6 * mm;
  ctx.fillStyle = "rgba(255,255,255,.88)";
  ctx.fillRect(bingkai.x + bingkai.w - w, bingkai.y + bingkai.h - h, w, h);
  ctx.fillStyle = "#1c2733"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
  ctx.fillText(teks, bingkai.x + bingkai.w - 1 * mm, bingkai.y + bingkai.h - h / 2);
}


// ---------- 5. KOLOM INFORMASI ----------

// Memecah teks panjang menjadi beberapa baris sesuai lebar kolom
function pecahBaris(ctx, teks, lebar) {
  const baris = [];
  String(teks).split("\n").forEach(function (paragraf) {
    let isi = "";
    paragraf.split(" ").forEach(function (kata) {
      const coba = isi ? isi + " " + kata : kata;
      if (isi && ctx.measureText(coba).width > lebar) { baris.push(isi); isi = kata; } else isi = coba;
    });
    baris.push(isi);
  });
  return baris;
}

// Setiap blok menggambar isinya mulai dari y dan mengembalikan y akhirnya.
// u = ukuran satuan (mm x faktor kecil/besar), gambar = false berarti hanya menghitung tinggi.
function judulBlok(ctx, u, teks, x, y, w, gambar) {
  aturHuruf(ctx, u, 3.4, 700);
  if (gambar) {
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#1c2733";
    ctx.fillText(teks, x, y + 2 * u);
  }
  return y + 5.6 * u;
}

function blokLegenda(ctx, u, x, y, w, gambar) {
  y = judulBlok(ctx, u, "Legenda", x, y, w, gambar);
  const isi = [];
  Object.keys(KATEGORI).forEach(function (kode) {
    if (data.sekolah.some(function (s) { return s.kategori === kode; })) isi.push(["titik", data.warna[kode], KATEGORI[kode].nama]);
  });
  const kolom = w / 2;
  isi.forEach(function (item, i) {
    const ix = x + (i % 2) * kolom, iy = y + Math.floor(i / 2) * 4.8 * u;
    if (!gambar) return;
    kotakBulat(ctx, ix, iy + 0.4 * u, 6 * u, 3.2 * u, 0.6 * u);
    ctx.fillStyle = item[1]; ctx.fill();
    aturHuruf(ctx, u, 2.7, 400); ctx.fillStyle = "#1c2733"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(item[2], ix + 8 * u, iy + 2 * u);
  });
  y += Math.ceil(isi.length / 2) * 4.8 * u;

  data.garis.map(function (b) { return ["garis", b]; }).concat(data.area.map(function (b) { return ["area", b]; }))
    .forEach(function (item) {
      aturHuruf(ctx, u, 2.7, 400);
      const baris = pecahBaris(ctx, item[1].nama, w - 8 * u);
      if (gambar) {
        ctx.strokeStyle = item[1].warna;
        if (item[0] === "garis") {
          ctx.lineWidth = 0.9 * u; ctx.beginPath(); ctx.moveTo(x, y + 2 * u); ctx.lineTo(x + 6 * u, y + 2 * u); ctx.stroke();
        } else {
          ctx.globalAlpha = 0.14; ctx.fillStyle = item[1].warna; ctx.fillRect(x + 0.3 * u, y + 0.4 * u, 5.4 * u, 3.2 * u);
          ctx.globalAlpha = 1; ctx.lineWidth = 0.6 * u; ctx.strokeRect(x + 0.3 * u, y + 0.4 * u, 5.4 * u, 3.2 * u);
        }
        ctx.fillStyle = "#1c2733"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        baris.forEach(function (b, i) { ctx.fillText(b, x + 8 * u, y + (2 + i * 3.7) * u); });
      }
      y += (4.8 + (baris.length - 1) * 3.7) * u;
    });
  return y;
}

function blokDaftar(ctx, u, x, y, w, gambar) {
  y = judulBlok(ctx, u, "Daftar sekolah", x, y, w, gambar);
  data.sekolah.forEach(function (s, i) {
    aturHuruf(ctx, u, 2.6, 400);
    const baris = pecahBaris(ctx, s.nama, w - 6.6 * u);
    if (gambar) {
      kotakBulat(ctx, x, y + 0.3 * u, 4.9 * u, 3.4 * u, 0.6 * u);
      ctx.fillStyle = data.warna[s.kategori]; ctx.fill();
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = warnaTeks(data.warna[s.kategori]);
      aturHuruf(ctx, u, 2.3, 700);
      ctx.fillText(i + 1, x + 2.45 * u, y + 2.05 * u);
      aturHuruf(ctx, u, 2.6, 400); ctx.textAlign = "left"; ctx.fillStyle = "#1c2733";
      baris.forEach(function (b, j) { ctx.fillText(b, x + 6.6 * u, y + (2 + j * 3.4) * u); });
    }
    y += (4.3 + (baris.length - 1) * 3.4) * u;
  });
  return y;
}

function blokTeks(judul, isi) {
  return function (ctx, u, x, y, w, gambar) {
    if (!isi) return y;
    y = judulBlok(ctx, u, judul, x, y, w, gambar);
    aturHuruf(ctx, u, 2.6, 400);
    pecahBaris(ctx, isi, w).forEach(function (b) {
      if (gambar) { ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#1c2733"; ctx.fillText(b, x, y + 1.5 * u); }
      y += 3.7 * u;
    });
    return y;
  };
}

// Menggambar beberapa blok dari atas ke bawah. Kalau isinya terlalu panjang,
// semua huruf di kolom itu dikecilkan sampai muat.
function gambarKolom(ctx, mm, blok, x, y, w, h) {
  const jeda = 3.4;
  function susun(u, gambar) {
    let posisi = y;
    blok.forEach(function (b) {
      const akhir = b(ctx, u, x, posisi, w, gambar);
      if (akhir > posisi) posisi = akhir + jeda * u;
    });
    return posisi - jeda * u - y;
  }
  let faktor = 1;
  while (susun(mm * faktor, false) > h && faktor > 0.35) faktor -= 0.02;
  susun(mm * faktor, true);
}


// ---------- 6. MENYUSUN LAYOUT LENGKAP ----------

// Menggambar layout lengkap ke canvas pada resolusi dpi. Hasil: { canvas, gagal }
async function gambarLayout(dpi) {
  const a = ambilPengaturan();
  await Promise.all([document.fonts.load("400 20px Lexend"), document.fonts.load("700 20px Lexend")]).catch(function () {});

  const px = dpi / 25.4;              // px per mm kertas
  const mm = px * a.k;                // px per mm desain (A3 ikut membesar)
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(a.lebar * px);
  canvas.height = Math.round(a.tinggi * px);
  const ctx = canvas.getContext("2d");
  const L_ = canvas.width, T_ = canvas.height, tepi = 8 * mm;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, L_, T_);

  // Judul
  const tinggiJudul = 17 * mm, lebarIsi = L_ - 2 * tepi;
  ctx.fillStyle = a.tema;
  ctx.fillRect(tepi, tepi, lebarIsi, tinggiJudul);
  ctx.fillStyle = warnaTeks(a.tema);
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  let besar = 6.4;
  aturHuruf(ctx, mm, besar, 700);
  while (ctx.measureText(data.judul).width > lebarIsi - 10 * mm && besar > 3) { besar -= 0.2; aturHuruf(ctx, mm, besar, 700); }
  ctx.fillText(data.judul, tepi + 5 * mm, tepi + (data.subjudul ? 6.6 : 8.7) * mm);
  aturHuruf(ctx, mm, 3.4, 400);
  ctx.fillText(data.subjudul, tepi + 5 * mm, tepi + 12.8 * mm, lebarIsi - 10 * mm);

  // Bingkai peta: di kiri untuk landscape, di atas untuk portrait
  const atas = tepi + tinggiJudul + 4 * mm;
  const landscape = a.orientasi === "landscape";
  const bingkai = landscape
    ? { x: tepi, y: atas, w: lebarIsi - 77 * mm, h: T_ - tepi - atas }
    : { x: tepi, y: atas, w: lebarIsi, h: T_ - tepi - atas - 86 * mm };
  const tampilan = hitungTampilan(bingkai, dpi, a.wilayah);

  ctx.save();
  ctx.beginPath(); ctx.rect(bingkai.x, bingkai.y, bingkai.w, bingkai.h); ctx.clip();
  ctx.fillStyle = "#eef0f2"; ctx.fillRect(bingkai.x, bingkai.y, bingkai.w, bingkai.h);
  const gagal = await gambarTile(ctx, bingkai, tampilan, dpi, a.dasar);
  gambarObjek(ctx, mm, bingkai, tampilan);
  gambarKoordinat(ctx, mm, bingkai, tampilan);
  gambarKredit(ctx, mm, bingkai, a.dasar);
  gambarSkala(ctx, mm, bingkai, tampilan);
  gambarUtara(ctx, mm, bingkai);
  ctx.restore();
  ctx.strokeStyle = "#1c2733"; ctx.lineWidth = 0.4 * mm;
  ctx.strokeRect(bingkai.x, bingkai.y, bingkai.w, bingkai.h);

  // Kolom informasi
  const info = [
    blokTeks("Keterangan", data.keterangan),
    blokTeks("Sistem koordinat", "WGS 84, proyeksi Web Mercator"),
    blokTeks("Sumber data", data.sumber),
    blokTeks("Pembuat", data.pembuat),
    blokTeks("Tanggal pembuatan", teksTanggal(a.tanggal))
  ];
  if (landscape) {
    gambarKolom(ctx, mm, [blokLegenda, blokDaftar].concat(info), bingkai.x + bingkai.w + 5 * mm, atas, 72 * mm, bingkai.h);
  } else {
    const y = bingkai.y + bingkai.h + 5 * mm, h = 81 * mm, w = (lebarIsi - 12 * mm) / 3;
    gambarKolom(ctx, mm, [blokLegenda, info[0], info[1]], tepi, y, w, h);
    gambarKolom(ctx, mm, [blokDaftar], tepi + w + 6 * mm, y, w, h);
    gambarKolom(ctx, mm, info.slice(2), tepi + 2 * (w + 6 * mm), y, w, h);
  }
  return { canvas: canvas, gagal: gagal, pengaturan: a };
}


// ---------- 7. PRATINJAU DAN EXPORT ----------

const PESAN_TILE = "Sebagian peta dasar gagal dimuat. Periksa internet, lalu coba lagi.";
let urutan = 0;
let penunda = null;

// Pratinjau memakai resolusi rendah supaya cepat
async function perbaruiPratinjau() {
  const nomor = ++urutan;
  const hasil = await gambarLayout(110);
  if (nomor !== urutan) return;                           // sudah ada perubahan yang lebih baru
  const tujuan = el("pratinjau");
  tujuan.width = hasil.canvas.width;
  tujuan.height = hasil.canvas.height;
  tujuan.getContext("2d").drawImage(hasil.canvas, 0, 0);
  el("status-export").textContent = hasil.gagal > 0 ? PESAN_TILE : "";
}

formLayout.addEventListener("input", function () {
  ISIAN_TEKS.forEach(function (nama) { data[nama] = formLayout.elements[nama].value; });
  el("judul-aplikasi").textContent = data.judul;
  simpanData();
  clearTimeout(penunda);
  penunda = setTimeout(perbaruiPratinjau, 250);
});
formLayout.addEventListener("submit", function (e) { e.preventDefault(); });

// Mengunduh file dari Blob
function unduh(blob, nama) {
  const tautan = document.createElement("a");
  tautan.href = URL.createObjectURL(blob);
  tautan.download = nama;
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  setTimeout(function () { URL.revokeObjectURL(tautan.href); }, 10000);
}

async function jalankanExport(nama, proses) {
  const tombol = [el("export-jpg"), el("export-pdf")];
  tombol.forEach(function (t) { t.disabled = true; });
  el("status-export").textContent = "Menyiapkan " + nama + "...";
  try {
    const hasil = await gambarLayout(Number(formLayout.elements.dpi.value));
    await proses(hasil);
    el("status-export").textContent = nama + " sudah diunduh." + (hasil.gagal > 0 ? " " + PESAN_TILE : "");
  } catch (e) {
    console.error(e);
    el("status-export").textContent = nama + " gagal dibuat. Coba resolusi yang lebih kecil atau peta dasar lain.";
  }
  tombol.forEach(function (t) { t.disabled = false; });
}

function exportJPG() {
  return jalankanExport("Map.jpg", function (hasil) {
    return new Promise(function (selesai, gagal) {
      hasil.canvas.toBlob(function (blob) {
        if (!blob) return gagal(new Error("Canvas terlalu besar"));
        unduh(blob, "Map.jpg");
        selesai();
      }, "image/jpeg", 0.92);                             // kualitas 92%
    });
  });
}

function exportPDF() {
  return jalankanExport("Map.pdf", function (hasil) {
    const a = hasil.pengaturan;
    const pdf = new jspdf.jsPDF({ orientation: a.orientasi, unit: "mm", format: a.kertas.toLowerCase() });
    pdf.setProperties({ title: data.judul, author: data.pembuat.split("\n")[0] });
    pdf.addImage(hasil.canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, a.lebar, a.tinggi);
    unduh(pdf.output("blob"), "Map.pdf");
  });
}

el("export-jpg").addEventListener("click", exportJPG);
el("export-pdf").addEventListener("click", exportPDF);
