// =====================================================
// script.js - halaman "Edit peta"
// Isi file:
//   1. Menyimpan dan memuat data
//   2. Fungsi bantu
//   3. Peta dan peta dasar
//   4. Menggambar marker, garis, dan area
//   5. Memilih objek dan form edit
//   6. Menambah marker, garis, dan area
//   7. Daftar, pencarian, filter, dan warna
//   8. Pindah halaman
// =====================================================


// ---------- 1. MENYIMPAN DAN MEMUAT DATA ----------

const KUNCI = "peta-sekolah-kluwut-minggu10";

function salin(objek) { return JSON.parse(JSON.stringify(objek)); }

// Data yang sedang dipakai: hasil edit yang tersimpan, atau data awal
function muatData() {
  const awal = salin(DATA_AWAL);
  awal.warna = {};
  Object.keys(KATEGORI).forEach(function (kode) { awal.warna[kode] = KATEGORI[kode].warna; });
  try {
    const simpanan = JSON.parse(localStorage.getItem(KUNCI));
    if (simpanan && Array.isArray(simpanan.sekolah)) return Object.assign(awal, simpanan);
  } catch (e) { /* penyimpanan tidak tersedia, pakai data awal */ }
  return awal;
}

function simpanData() {
  try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch (e) { /* abaikan */ }
}

let data = muatData();


// ---------- 2. FUNGSI BANTU ----------

function el(id) { return document.getElementById(id); }

// Mengubah tanda khusus HTML supaya teks dari pengguna aman ditampilkan
function aman(teks) {
  const div = document.createElement("div");
  div.textContent = teks;
  return div.innerHTML;
}

// Teks putih di warna gelap, teks hitam di warna terang
function warnaTeks(latar) {
  const r = parseInt(latar.slice(1, 3), 16);
  const g = parseInt(latar.slice(3, 5), 16);
  const b = parseInt(latar.slice(5, 7), 16);
  return (r * 0.299 + g * 0.587 + b * 0.114) > 150 ? "#1c2733" : "#ffffff";
}

function angkaKoma(nilai, desimal) { return nilai.toFixed(desimal).replace(".", ","); }

// Panjang garis = jumlah jarak antartitik yang berurutan (meter)
function hitungPanjang(titik) {
  let total = 0;
  for (let i = 1; i < titik.length; i++) total += map.distance(titik[i - 1], titik[i]);
  return total;
}

// Luas area dengan rumus Shoelace, setelah derajat diubah ke meter (m2)
function hitungLuas(titik) {
  const lintang = titik.reduce(function (jumlah, t) { return jumlah + t[0]; }, 0) / titik.length;
  const mLat = 110600;
  const mLng = 111320 * Math.cos(lintang * Math.PI / 180);
  let jumlah = 0;
  titik.forEach(function (a, i) {
    const b = titik[(i + 1) % titik.length];
    jumlah += (a[1] * b[0] - b[1] * a[0]);
  });
  return Math.abs(jumlah) / 2 * mLat * mLng;
}

function teksUkuran(jenis, titik) {
  if (jenis === "garis") {
    const m = hitungPanjang(titik);
    return "Panjang sekitar " + (m < 1000 ? Math.round(m) + " m" : angkaKoma(m / 1000, 1) + " km");
  }
  const m2 = hitungLuas(titik);
  return "Luas sekitar " + (m2 < 100000 ? Math.round(m2) + " m²" : angkaKoma(m2 / 1000000, 2) + " km²");
}


// ---------- 3. PETA DAN PETA DASAR ----------

// Daftar ini juga dipakai layout.js untuk menggambar peta ke canvas
const PETA_DASAR = {
  jalan: {
    nama: "Peta jalan", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxZoom: 19,
    kredit: "© OpenStreetMap contributors"
  },
  satelit: {
    nama: "Satelit", maxZoom: 18,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    kredit: "Citra © Esri dan penyedia datanya"
  },
  terrain: {
    nama: "Terrain", url: "https://a.tile.opentopomap.org/{z}/{x}/{y}.png", maxZoom: 17,
    kredit: "Data © OpenStreetMap contributors, SRTM. Gaya peta © OpenTopoMap (CC-BY-SA)"
  }
};

const map = L.map("map", { zoomControl: false });
L.control.zoom({ position: "topright", zoomInTitle: "Perbesar", zoomOutTitle: "Perkecil" }).addTo(map);
L.control.scale({ imperial: false }).addTo(map);

let dasarAktif = "jalan";
const pilihanDasar = {};

Object.keys(PETA_DASAR).forEach(function (kode) {
  const d = PETA_DASAR[kode];
  const lapisan = L.tileLayer(d.url, {
    maxZoom: 19, maxNativeZoom: d.maxZoom, attribution: d.kredit,
    crossOrigin: "anonymous",                              // izin CORS, perlu untuk export
    referrerPolicy: "strict-origin-when-cross-origin"
  });
  lapisan.on("tileerror", function () { el("pesan-peta").hidden = false; });
  lapisan.on("tileload", function () { el("pesan-peta").hidden = true; });
  lapisan.on("add", function () { dasarAktif = kode; });
  pilihanDasar[d.nama] = lapisan;
});
pilihanDasar["Peta jalan"].addTo(map);

const lapisanArea = L.layerGroup().addTo(map);
const lapisanGaris = L.layerGroup().addTo(map);
const lapisanSekolah = L.layerGroup().addTo(map);

L.control.layers(pilihanDasar,
  { "Sekolah": lapisanSekolah, "Garis": lapisanGaris, "Area": lapisanArea },
  { collapsed: window.innerWidth <= 800 }
).addTo(map);

// Semua titik dari marker, garis, dan area
function semuaTitik() {
  let titik = data.sekolah.map(function (s) { return s.posisi; });
  data.garis.concat(data.area).forEach(function (b) { titik = titik.concat(b.titik); });
  return titik.length > 0 ? titik : [[-8.1293, 112.4967], [-8.0847, 112.5131]];
}

// Tampilan awal: semua sekolah terlihat
function lihatSemua() {
  const titik = data.sekolah.length > 0 ? data.sekolah.map(function (s) { return s.posisi; }) : semuaTitik();
  map.fitBounds(titik, { padding: [40, 40], maxZoom: 17 });
}

const tombolSemua = L.control({ position: "topleft" });
tombolSemua.onAdd = function () {
  const wadah = L.DomUtil.create("div", "leaflet-bar");
  const tombol = L.DomUtil.create("button", "tombol-semua", wadah);
  tombol.type = "button";
  tombol.textContent = "Lihat semua";
  L.DomEvent.disableClickPropagation(wadah);
  L.DomEvent.on(tombol, "click", lihatSemua);
  return wadah;
};
tombolSemua.addTo(map);


// ---------- 4. MENGGAMBAR MARKER, GARIS, DAN AREA ----------

let kategoriAktif = "semua";
let terpilih = null;              // { jenis: "sekolah" | "garis" | "area", objek: ... }
const gambarDiPeta = new Map();   // pasangan objek data dengan layer Leaflet-nya

function gayaLencana(kategori) {
  const warna = data.warna[kategori];
  return "background:" + warna + ";color:" + warnaTeks(warna);
}
function teksLencana(s) { return s.label || s.kategori; }

function buatIkon(s) {
  return L.divIcon({
    className: "marker-sekolah",
    html: "<span class='lencana' style='left:" + (s.geser || 0) + "px;" + gayaLencana(s.kategori) + "'>" +
      aman(teksLencana(s)) + "</span>",
    iconSize: [44, 37],
    iconAnchor: [22, 37]          // ujung bawah marker tepat di titik lokasi
  });
}

function popupSekolah(s) {
  return "<h3>" + aman(s.nama) + "</h3>" +
    "<p class='popup-kategori'>Kategori: " + KATEGORI[s.kategori].nama + "</p>" +
    (s.alamat ? "<p>" + aman(s.alamat) + "</p>" : "") +
    (s.deskripsi ? "<p>" + aman(s.deskripsi) + "</p>" : "") +
    (s.siswa ? "<p>Jumlah siswa: " + aman(s.siswa) + "</p>" : "") +
    "<p>Koordinat: " + s.posisi[0].toFixed(6) + ", " + s.posisi[1].toFixed(6) + "</p>";
}

function popupBentuk(jenis, b) {
  return "<h3>" + aman(b.nama) + "</h3>" +
    "<p class='popup-kategori'>" + (jenis === "garis" ? "Garis (Polyline)" : "Area (Polygon)") + "</p>" +
    (b.keterangan ? "<p>" + aman(b.keterangan) + "</p>" : "") +
    "<p>" + teksUkuran(jenis, b.titik) + ".</p>";
}

function sekolahTampil() {
  const kata = el("input-cari").value.trim().toLowerCase();
  return data.sekolah.filter(function (s) {
    return (kategoriAktif === "semua" || s.kategori === kategoriAktif) &&
      (s.nama + " " + s.alamat).toLowerCase().includes(kata);
  });
}

// Menggambar ulang semua objek sesuai isi data
function gambarUlang() {
  lapisanSekolah.clearLayers();
  lapisanGaris.clearLayers();
  lapisanArea.clearLayers();
  gambarDiPeta.clear();

  data.area.forEach(function (b) {
    const layer = L.polygon(b.titik, { color: b.warna, weight: 3, fillOpacity: 0.14, bubblingMouseEvents: false });
    pasangBentuk("area", b, layer, lapisanArea);
  });
  data.garis.forEach(function (b) {
    const layer = L.polyline(b.titik, { color: b.warna, weight: 5, opacity: 0.85, bubblingMouseEvents: false });
    pasangBentuk("garis", b, layer, lapisanGaris);
  });
  sekolahTampil().forEach(function (s) {
    const layer = L.marker(s.posisi, { icon: buatIkon(s), title: s.nama, riseOnHover: true });
    layer.on("click", function () {
      if (modeGambar) return tambahTitik(layer.getLatLng());
      pilih("sekolah", s);
      bukaPopup(s.posisi, popupSekolah(s), -28);
    });
    layer.on("dragend", function () {
      const p = layer.getLatLng();
      s.posisi = [Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6))];
      s.geser = 0;
      simpanData();
      pilih("sekolah", s);
    });
    layer.addTo(lapisanSekolah);
    gambarDiPeta.set(s, layer);
  });

  tandaiTerpilih();
  isiDaftar();
}

function pasangBentuk(jenis, b, layer, lapisan) {
  layer.on("click", function (e) {
    if (modeGambar) return tambahTitik(e.latlng);
    pilih(jenis, b);
    bukaPopup(e.latlng, popupBentuk(jenis, b), 0);
  });
  layer.addTo(lapisan);
  gambarDiPeta.set(b, layer);
}

// geserAtas dipakai supaya popup marker muncul di atas ikonnya
function bukaPopup(posisi, isi, geserAtas) {
  L.popup({
    maxWidth: 270, offset: [0, geserAtas],
    autoPanPaddingTopLeft: [10, 54], autoPanPaddingBottomRight: [58, 10]
  }).setLatLng(posisi).setContent(isi).openOn(map);
}


// ---------- 5. MEMILIH OBJEK DAN FORM EDIT ----------

const formSekolah = el("form-sekolah");
const formBentuk = el("form-bentuk");

Object.keys(KATEGORI).forEach(function (kode) {
  formSekolah.elements.kategori.add(new Option(KATEGORI[kode].nama, kode));
});

function pilih(jenis, objek) {
  terpilih = { jenis: jenis, objek: objek };
  formSekolah.hidden = jenis !== "sekolah";
  formBentuk.hidden = jenis === "sekolah";

  if (jenis === "sekolah") {
    const f = formSekolah.elements;
    f.nama.value = objek.nama;
    f.kategori.value = objek.kategori;
    f.alamat.value = objek.alamat;
    f.deskripsi.value = objek.deskripsi;
    f.lat.value = objek.posisi[0];
    f.lng.value = objek.posisi[1];
    f.siswa.value = objek.siswa;
    el("galat-sekolah").textContent = "";
  } else {
    const f = formBentuk.elements;
    el("judul-form-bentuk").textContent = jenis === "garis" ? "Edit garis" : "Edit area";
    f.nama.value = objek.nama;
    f.keterangan.value = objek.keterangan;
    f.warna.value = objek.warna;
    el("ukuran-bentuk").textContent = teksUkuran(jenis, objek.titik) + ".";
  }
  document.querySelector("#halaman-edit .panel").scrollTop = 0;
  tandaiTerpilih();
  isiDaftar();
}

function batalPilih() {
  terpilih = null;
  formSekolah.hidden = true;
  formBentuk.hidden = true;
  map.closePopup();
  tandaiTerpilih();
  isiDaftar();
}

// Beri bingkai kuning dan izinkan geser hanya untuk marker yang dipilih
function tandaiTerpilih() {
  data.sekolah.forEach(function (s) {
    const layer = gambarDiPeta.get(s);
    if (!layer || !layer.getElement()) return;
    const aktif = terpilih !== null && terpilih.objek === s;
    layer.getElement().classList.toggle("terpilih", aktif);
    if (aktif) layer.dragging.enable(); else layer.dragging.disable();
  });
}

formSekolah.addEventListener("submit", function (e) {
  e.preventDefault();
  const f = formSekolah.elements;
  const lat = Number(f.lat.value.replace(",", "."));
  const lng = Number(f.lng.value.replace(",", "."));
  // Number("") menghasilkan 0, jadi isian kosong sudah dicegah oleh "required"
  if (!(Math.abs(lat) <= 85) || !(Math.abs(lng) <= 180)) {
    el("galat-sekolah").textContent = "Koordinat belum benar. Contoh: -8.115612 dan 112.508518.";
    return;
  }
  const s = terpilih.objek;
  if (s.kategori !== f.kategori.value) delete s.label;     // label SMK/MTs tidak berlaku lagi
  if (s.posisi[0] !== lat || s.posisi[1] !== lng) s.geser = 0;
  s.nama = f.nama.value.trim();
  s.kategori = f.kategori.value;
  s.alamat = f.alamat.value.trim();
  s.deskripsi = f.deskripsi.value.trim();
  s.posisi = [lat, lng];
  s.siswa = f.siswa.value === "" ? "" : Number(f.siswa.value);
  selesaiEdit();
});

formBentuk.addEventListener("submit", function (e) {
  e.preventDefault();
  const f = formBentuk.elements;
  terpilih.objek.nama = f.nama.value.trim();
  terpilih.objek.keterangan = f.keterangan.value.trim();
  terpilih.objek.warna = f.warna.value;
  selesaiEdit();
});

function selesaiEdit() {
  simpanData();
  batalPilih();
  gambarUlang();
}

function hapusTerpilih() {
  if (!confirm("Hapus \"" + terpilih.objek.nama + "\" dari peta?")) return;
  const kumpulan = data[terpilih.jenis];
  kumpulan.splice(kumpulan.indexOf(terpilih.objek), 1);
  selesaiEdit();
}

[formSekolah, formBentuk].forEach(function (form) {
  form.querySelector(".tutup").addEventListener("click", batalPilih);
  form.querySelector(".hapus").addEventListener("click", hapusTerpilih);
});


// ---------- 6. MENAMBAH MARKER, GARIS, DAN AREA ----------

let modeGambar = null;            // null, "marker", "garis", atau "area"
let titikBaru = [];
const lapisanGambar = L.layerGroup().addTo(map);

function mulaiGambar(mode) {
  batalPilih();
  modeGambar = mode;
  titikBaru = [];
  perbaruiGambar();
}

function berhentiGambar() {
  modeGambar = null;
  titikBaru = [];
  perbaruiGambar();
}

function tambahTitik(latlng) {
  const posisi = [Number(latlng.lat.toFixed(6)), Number(latlng.lng.toFixed(6))];
  if (modeGambar === "marker") {
    const s = {
      nama: "Lokasi baru", kategori: kategoriAktif === "semua" ? "SD" : kategoriAktif,
      posisi: posisi, alamat: "", deskripsi: "", siswa: "", npsn: ""
    };
    data.sekolah.push(s);
    el("input-cari").value = "";
    berhentiGambar();
    simpanData();
    gambarUlang();
    pilih("sekolah", s);
    formSekolah.elements.nama.select();
    return;
  }
  titikBaru.push(posisi);
  perbaruiGambar();
}

// Garis minimal 2 titik, area minimal 3 titik
function selesaiGambar() {
  const jenis = modeGambar;
  const b = {
    nama: jenis === "garis" ? "Garis baru" : "Area baru", keterangan: "",
    warna: jenis === "garis" ? "#0b6fa4" : "#c2410c", titik: titikBaru
  };
  data[jenis].push(b);
  berhentiGambar();
  simpanData();
  gambarUlang();
  pilih(jenis, b);
  formBentuk.elements.nama.select();
}

// Menampilkan titik yang sedang digambar beserta petunjuknya
function perbaruiGambar() {
  lapisanGambar.clearLayers();
  if (modeGambar === "garis") L.polyline(titikBaru, { color: "#1c2733", weight: 4, interactive: false }).addTo(lapisanGambar);
  if (modeGambar === "area") L.polygon(titikBaru, { color: "#1c2733", weight: 3, interactive: false }).addTo(lapisanGambar);
  titikBaru.forEach(function (t) {
    L.marker(t, { interactive: false, icon: L.divIcon({ className: "titik-gambar", iconSize: [13, 13] }) }).addTo(lapisanGambar);
  });

  const minimal = modeGambar === "area" ? 3 : 2;
  el("petunjuk").hidden = modeGambar === null;
  el("gambar-selesai").hidden = modeGambar === "marker" || titikBaru.length < minimal;
  el("gambar-mundur").hidden = titikBaru.length === 0;
  el("teks-petunjuk").textContent = modeGambar === "marker"
    ? "Klik peta untuk menaruh marker."
    : "Klik peta untuk menambah titik (" + titikBaru.length + " titik, minimal " + minimal + ").";
  ["marker", "garis", "area"].forEach(function (m) {
    el("alat-" + m).setAttribute("aria-pressed", modeGambar === m);
  });
  el("map").classList.toggle("sedang-menggambar", modeGambar !== null);
}

["marker", "garis", "area"].forEach(function (mode) {
  el("alat-" + mode).addEventListener("click", function () {
    if (modeGambar === mode) berhentiGambar(); else mulaiGambar(mode);
  });
});
el("gambar-selesai").addEventListener("click", selesaiGambar);
el("gambar-batal").addEventListener("click", berhentiGambar);
el("gambar-mundur").addEventListener("click", function () { titikBaru.pop(); perbaruiGambar(); });
map.on("click", function (e) { if (modeGambar) tambahTitik(e.latlng); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modeGambar) berhentiGambar(); });


// ---------- 7. DAFTAR, PENCARIAN, FILTER, DAN WARNA ----------

function buatBaris(daftar, jenis, objek, contoh, judul, keterangan) {
  const li = document.createElement("li");
  const tombol = document.createElement("button");
  tombol.type = "button";
  tombol.innerHTML = contoh + "<span><strong>" + aman(judul) + "</strong><small>" + aman(keterangan) + "</small></span>";
  tombol.setAttribute("aria-current", terpilih !== null && terpilih.objek === objek);
  tombol.addEventListener("click", function () { pilihDariDaftar(jenis, objek); });
  li.appendChild(tombol);
  daftar.appendChild(li);
}

function isiDaftar() {
  const tampil = sekolahTampil();
  const daftar = el("daftar-sekolah");
  daftar.innerHTML = "";
  tampil.forEach(function (s) {
    buatBaris(daftar, "sekolah", s,
      "<span class='lencana' style='" + gayaLencana(s.kategori) + "'>" + aman(teksLencana(s)) + "</span>", s.nama, s.alamat);
  });
  if (tampil.length === 0) daftar.innerHTML = "<li class='kosong'>Tidak ada sekolah yang cocok.</li>";
  el("judul-daftar").textContent = "Sekolah (" + tampil.length + ")";

  const daftarBentuk = el("daftar-bentuk");
  daftarBentuk.innerHTML = "";
  data.garis.forEach(function (b) {
    buatBaris(daftarBentuk, "garis", b, "<span class='contoh garis' style='background:" + b.warna + "'></span>",
      b.nama, teksUkuran("garis", b.titik));
  });
  data.area.forEach(function (b) {
    buatBaris(daftarBentuk, "area", b,
      "<span class='contoh area' style='border-color:" + b.warna + ";background:" + b.warna + "24'></span>",
      b.nama, teksUkuran("area", b.titik));
  });
  if (data.garis.length + data.area.length === 0) {
    daftarBentuk.innerHTML = "<li class='kosong'>Belum ada. Klik Garis atau Area untuk menambah.</li>";
  }
}

function pilihDariDaftar(jenis, objek) {
  if (modeGambar) berhentiGambar();
  map.closePopup();
  pilih(jenis, objek);
  const layer = gambarDiPeta.get(objek);
  if (jenis === "sekolah") {
    map.once("moveend", function () { bukaPopup(objek.posisi, popupSekolah(objek), -28); });
    map.setView(objek.posisi, 16);
  } else {
    map.fitBounds(layer.getBounds(), { padding: [30, 30] });
  }
}

el("input-cari").addEventListener("input", gambarUlang);

[["semua", "Semua"]].concat(Object.keys(KATEGORI).map(function (k) { return [k, KATEGORI[k].nama]; }))
  .forEach(function (pilihan) {
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.textContent = pilihan[1];
    tombol.setAttribute("aria-pressed", pilihan[0] === kategoriAktif);
    tombol.addEventListener("click", function () {
      kategoriAktif = pilihan[0];
      el("filter").querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b === tombol); });
      gambarUlang();
    });
    el("filter").appendChild(tombol);
  });

// Pemilih warna untuk tiap kategori
function isiWarna() {
  el("warna-kategori").innerHTML = "";
  Object.keys(KATEGORI).forEach(function (kode) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "color";
    input.value = data.warna[kode];
    input.addEventListener("input", function () {
      data.warna[kode] = input.value;
      simpanData();
      gambarUlang();
    });
    label.append(input, KATEGORI[kode].nama);
    el("warna-kategori").appendChild(label);
  });
}

el("reset").addEventListener("click", function () {
  if (!confirm("Semua perubahanmu akan dihapus dan diganti data awal. Lanjutkan?")) return;
  try { localStorage.removeItem(KUNCI); } catch (e) { /* abaikan */ }
  data = muatData();
  batalPilih();
  mulaiAplikasi();
});


// ---------- 8. PINDAH HALAMAN ----------

function bukaHalaman(nama) {
  el("halaman-edit").hidden = nama !== "edit";
  el("halaman-layout").hidden = nama !== "layout";
  el("tab-edit").setAttribute("aria-pressed", nama === "edit");
  el("tab-layout").setAttribute("aria-pressed", nama === "layout");
  if (nama === "edit") map.invalidateSize();
  else { if (modeGambar) berhentiGambar(); siapkanLayout(); }   // siapkanLayout ada di layout.js
}
el("tab-edit").addEventListener("click", function () { bukaHalaman("edit"); });
el("tab-layout").addEventListener("click", function () { bukaHalaman("layout"); });

function mulaiAplikasi() {
  el("judul-aplikasi").textContent = data.judul;
  isiWarna();
  lihatSemua();
  gambarUlang();
}
mulaiAplikasi();
