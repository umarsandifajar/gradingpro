# GRADING PRO
> **Cinema 3D LUT Color Grading & Meitu Portrait Retouching Studio**  
> *Created with ❤️ by FajarUmarsandi*

![GRADING PRO](./assets/samples/silhouette.svg)

---

## ✨ Fitur Unggulan (Key Features)

1. **54 Preset Film 3D LUT (17³ Binaries)**
   - Terintegrasi dengan 9 sistem kamera legendaris:
     - 🌸 **Meitu Beauty**: *Cream Skin, Cool Porcelain, Ziran Natural, Pearl Violet, Peach Milk, Airy Fresh*
     - ⚡ **Retouch Flash**: *Moody Flash, Korean Porcelain, Emerald Mood, Cyber Mood*
     - 🟢 **Fujifilm Film Simulation**: *Classic Chrome, Provia, Velvia, Astia, Classic Neg, Pro Neg Hi, Eterna Cinema, Acros B&W*
     - 🟡 **Kodak Film Stock**: *Portra 400, Portra 160, Portra 800, Gold 200, Ektar 100, Kodachrome 64, Tri-X 400*
     - 🔴 **Leica Look**: *M11 Natural, Q3 High Contrast, Monochrom High Contrast, Street Color, Vintage Summilux*
     - 🔶 **Hasselblad Natural Color Solution (HNCS)**: *Medium Format Color, Studio Portrait, Warm Glow, Architectural*
     - ⚪ **Ricoh GR Positive Film**: *GR Positive Film, High Contrast B&W, Street Snap, Cross Process*
     - 📺 **Vintage & Nostalgia**: *CCD Y2K Digicam, VHS Camcorder, Cyberpunk Teal-Orange, Disposable Flash*
     - ⚫ **Ilford Black & White**: *HP5 Plus 400, Pan F 50, Delta 3200 Fine Grain*

2. **Meitu Beauty & Skin Retouching**
   - **Pori Halus (Bilateral Skin Smoothing)**: Menghaluskan tekstur kulit wajah dengan mempertahankan ketajaman mata dan rambut.
   - **Kilau Kaca (Skin Radiance / Glass Skin)**: Memberikan efek kilau dewy natural khas Meitu.
   - **Palet Warna Kulit (6 Tone Modes)**: *Asli*, *Porcelain Ivory*, *Cold Fair Alabaster*, *Peach Milk*, *Golden Sun-kissed*, *Rosy Youthful*.
   - **Pemutih Gigi (Teeth Whitening)** & **Kilau Mata (Eye Brightener)**.

3. **Background Bokeh Optik & Lensa Kamera**
   - AI Subject Segmentation otomatis untuk memisahkan subjek dan latar belakang.
   - 5 Karakter Lensa Kamera: *50mm f/1.2*, *85mm f/1.4*, *35mm f/1.4*, *Helios 58mm Swirly Bokeh*, *Anamorphic Oval*.
   - Kuas Masking manual (*Kuas Fokus Tajam* vs *Kuas Blur Bokeh*) dengan radius yang dapat disesuaikan.

4. **Reshape Wajah (Liquify Engine GPU-Accelerated)**
   - 5 Mode Kuas Interaktif: *Tirus/Dorong Rahang*, *Kecilkan Pipi*, *Besarkan Mata*, *Hapus Noda (Blemish Spot Healer)*, dan *Pulihkan (Reconstruct)*.
   - Sistem Undo / Redo multi-level.

5. **Bingkai Estetik & Cap Tanggal Vintage (Date Stamp)**
   - Pilihan Bingkai: *Polaroid Klasik*, *35mm Roll Film dengan perforasi sprocket & teks tepi*, *Darkroom Hitam*, *Minimal Putih*.
   - Cap Tanggal Analog Orange LED 7-segment (contoh: `'98 11 26`).
   - Catatan Polaroid dengan tipografi tulisan tangan.
   - Preservasi rasio aspek 100% tanpa distorsi peregangan foto.

6. **Responsif Smartphone & Desktop**
   - Dioptimalkan khusus untuk layar ponsel (Android & iOS) dan desktop.
   - Semua bar navigasi, filter, palet warna, dan pilihan lensa mendukung scroll horizontal (geser kiri-kanan) yang halus.

7. **100% Privasi & Client-Side (WebGL2 Native)**
   - Foto diproses langsung di peramban pengguna menggunakan GPU WebGL2 native tanpa mengunggah gambar ke server luar.

---

## 🚀 Cara Menjalankan Secara Lokal (Quick Start)

GradingPro dibangun murni menggunakan standard Web APIs modern (HTML5, CSS3, ES Modules, WebGL2) tanpa dependensi build tools yang rumit:

```bash
# Clone atau buka direktori proyek
cd gradingpro

# Jalankan server lokal (misalnya menggunakan Python)
python -m http.server 3000

# Buka di browser
# http://localhost:3000/
```

---

## 📁 Struktur Direktori

```
gradingpro/
├── index.html                 # Halaman utama aplikasi
├── README.md                  # Dokumentasi proyek
├── .gitignore                 # Konfigurasi ignore git
├── assets/
│   └── samples/
│       ├── silhouette.svg     # Foto model siluet vektor default
│       ├── portrait.jpg       # Foto model potret HD 1
│       └── portrait_editorial.jpg # Foto model potret HD 2
└── src/
    ├── data/
    │   ├── presets.js         # Metadata 54 preset kamera & kategori
    │   └── luts-bundle.js     # Bundel binary 3D LUT (17³) base64
    ├── engine/
    │   ├── lut-loader.js      # WebGL2 3D Texture uploader & CUBE parser
    │   ├── webgl-renderer.js  # Shader pipeline WebGL2 (LUT + Meitu + FX)
    │   ├── bokeh-engine.js    # Optical bokeh & AI segmentation
    │   ├── liquify-engine.js  # Mesh deformation & face reshape
    │   └── frame-engine.js    # 35mm film, Polaroid, & vintage date stamp
    └── ui/
        ├── app.js             # Controller interaksi utama
        └── styles.css         # Desain sistem & responsif mobile
```

---

## 📄 Lisensi
Hak Cipta © 2026 FajarUmarsandi. Dibuat untuk kreasi konten fotografi dan grading profesional.
