# Panduan Role, Akun Demo & Hak Akses — Qalibra

Dokumen ini berisi daftar akun demo untuk seluruh **10 role** pada **Qalibra** (`http://localhost:5175/login`) beserta rincian fitur dan batasan hak akses (*separation of duties*) yang berlaku setelah login.

> **Info Login:** Seluruh akun demo menggunakan password **`12345678`** dan dapat login menggunakan **Nomor Identitas (NIM/NIDN)** maupun **Email**.

---

## 1. Tabel Akun Demo per Role

| No | Role | Nama Akun | Nomor Identitas | Email | Password | Unit Kerja | Scope Data |
|---:|---|---|---|---|---|---|---|
| 1 | **Super Admin** | Super Admin SI-IMUT | `000001` | `admin@unimerz.ac.id` | `12345678` | Universitas Megarezky | `ALL` (Sistem) |
| 2 | **Admin LPM** | Dr. Kepala LPM | `010001` | `lpm@unimerz.ac.id` | `12345678` | Lembaga Penjaminan Mutu (LPM) | `ALL` (Universitas) |
| 3 | **UPM Fakultas** | Ketua UPM FIKOM | `020001` | `upm.fikom@unimerz.ac.id` | `12345678` | Fakultas Ilmu Komputer | `FACULTY` (FIKOM & prodi di bawahnya) |
| 4 | **GKM Prodi** | Rahmat Dani S | `050297` | `gkm.ilkom@unimerz.ac.id` | `12345678` | Prodi S1 Ilmu Komputer | `UNIT` (Prodi sendiri) |
| 5 | **Kaprodi** | Dr. Kaprodi Ilmu Komputer | `050100` | `kaprodi.ilkom@unimerz.ac.id` | `12345678` | Prodi S1 Ilmu Komputer | `UNIT` (Prodi sendiri) |
| 6 | **Pimpinan / PIC** | Dekan Fakultas Ilmu Komputer | `030001` | `dekan.fikom@unimerz.ac.id` | `12345678` | Fakultas Ilmu Komputer | `PIC` (Tindak lanjut jabatan) |
| 7 | **Auditor Internal** | Alfyan Rahim, S.Kep.,Ns.,MSN | `070001` | `auditor1@unimerz.ac.id` | `12345678` | LPM | `ASSIGNED` (Siklus AMI ditugaskan) |
| 8 | **Auditor Internal 2** | Thaslifa, M.Kom | `070002` | `auditor2@unimerz.ac.id` | `12345678` | LPM | `ASSIGNED` (Siklus AMI ditugaskan) |
| 9 | **Observer AMI** | Andi Rosdiana | `080001` | `observer1@unimerz.ac.id` | `12345678` | LPM | `ASSIGNED` (Siklus AMI dipantau) |
| 10 | **Asesor Akreditasi** | Dr. Asesor LAM-INFOKOM | `090001` | `asesor1@unimerz.ac.id` | `12345678` | LPM | `ASSIGNED` (Audit akreditasi ditugaskan) |
| 11 | **Responden Survei** *(Mahasiswa)* | Budi Santoso (Mahasiswa) | `22055201001` | `mhs001@unimerz.ac.id` | `12345678` | Prodi S1 Ilmu Komputer | `UNIT` (Portal Survei) |

*(Tersedia juga akun responden tambahan: Mahasiswa `22055201002`, Tendik `060001`, Alumni `19055201015`, dan Stakeholder `MITRA-001` — semua password `12345678`.)*

---

## 2. Matriks Ringkas Hak Akses per Modul

| Modul / Aksi | Super Admin | Admin LPM | UPM | GKM | Kaprodi | Pimpinan / PIC | Auditor | Observer | Asesor | Responden |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Users, Role & Menu Sidebar** | **CRUD** | Lihat Users | - | - | - | - | - | - | - | - |
| **Siklus & Versi SPMI** | **CRUD** | **CRUD** | - | - | - | - | - | - | - | - |
| **Standar & Butir SPMI** | Lihat | **CRUD** | **CRUD** (Fak) | **CRUD** (Prodi) | Tambah/Lihat | - | Lihat | - | - | - |
| **Instrumen & Kriteria Akreditasi** | **CRUD** | **CRUD** | Lihat | Lihat | Lihat | - | - | - | Lihat | - |
| **Pusat Dokumen (PDF & Link)** | Lihat | **CRUD** | **CRUD** (Fak) | **CRUD** (Prodi) | **CRUD** (Prodi) | Upload Bukti | Lihat | Lihat | Lihat | - |
| **AMI — Evaluasi Diri (LED)** | Lihat | Lihat | Lihat | **Isi & Submit** | **Isi & Submit** | Lihat | Lihat | Lihat | - | - |
| **AMI — Penilaian & Temuan PLOR** | Lihat | Lihat | Lihat | Lihat | Lihat | Lihat | **Nilai Audit** | Lihat | - | - |
| **AMI — RTM / RTL & Hasil TL** | Lihat | Lihat | Lihat | **Isi & Submit** | **Isi & Submit** | **Isi & Submit** | Lihat | Lihat | - | - |
| **AMI — Verifikasi & Tutup TL** | Lihat | **Verifikasi** | Lihat | Lihat | Lihat | Lihat | **Verifikasi** | Lihat | - | - |
| **AMI — Catatan Observer** | Lihat | Lihat | Lihat | - | - | - | - | **Isi Catatan** | - | - |
| **AMI — Peningkatan Standar** | Lihat | Lihat | Lihat | **Isi Rencana** | **Isi Rencana** | **Isi Rencana** | Lihat | Lihat | - | - |
| **Audit Akreditasi (Skor 1–4)** | Lihat | Lihat | Lihat | Lihat | Lihat | - | - | - | **Beri Skor** | - |
| **Survei Kinerja — Isi Kuesioner** | ❌ | ❌ | **Bisa Isi** | **Bisa Isi** | **Bisa Isi** | **Bisa Isi** | ❌ | ❌ | ❌ | **Bisa Isi** |
| **Survei Kinerja — Rekap & Grafik** | Lihat | Lihat | Lihat | Lihat | Lihat | Lihat | Lihat | Lihat | Lihat | ❌ |
| **Profil Akun (`/profile`)** | **Edit** | **Edit** | **Edit** | **Edit** | **Edit** | **Edit** | **Edit** | **Edit** | **Edit** | **Edit** |

---

## 3. Detail Hal-Hal yang Bisa Dilakukan Setelah Login (per Role)

### 1. Super Admin (`000001`)
- **Dashboard (`System Console`):** Melihat status sistem & PostgreSQL, total pengguna/unit/menu, grafik distribusi pengguna per role, daftar pengguna terbaru, serta pintasan konfigurasi sistem.
- **Manajemen Akses:** Tambah/edit/hapus pengguna (`/users`), kelola role & deskripsi (`/users/roles`), dan atur struktur serta hak akses menu sidebar dinamis (`/sidebar-menus`).
- **Master Sistem:** Menambah siklus/versi SPMI (`/spmi/cycles`) dan kategori/kriteria akreditasi (`/accreditation/instruments`).
- **Pemantauan Read-Only:** Dapat memantau Standar SPMI, Pusat Dokumen, AMI, Audit Akreditasi, dan Rekap Survei secara **read-only** (tidak bisa men-submit LED/RTL, tidak bisa menilai audit/akreditasi, dan tidak bisa mengisi survei demi menjaga independensi data).

### 2. Admin LPM (`010001`)
- **Dashboard (`Command Center LPM`):** Melihat kesiapan mutu universitas, grafik perbandingan progres LED lintas prodi vs sebaran temuan AMI, panel *Perlu Perhatian Segera*, **Matriks Kepatuhan & Akreditasi seluruh Prodi**, beban PIC RTL, dan rekap partisipasi survei 5 kelompok.
- **Master SPMI & Akreditasi:** Mengelola **Siklus & Versi SPMI** (`/spmi/cycles`), **Standar & Butir SPMI** lintas unit (`/spmi/standards`), serta **Instrumen & Kriteria Akreditasi** (`/accreditation/instruments`).
- **Pusat Dokumen:** Mengunggah & mengelola Buku SPMI, Dokumen Induk, dan Dokumen Akreditasi tingkat universitas/unit (`/documents`).
- **AMI & Verifikasi:** Memantau seluruh jadwal AMI lintas prodi dan melakukan **Verifikasi & Penutupan RTL/TL** jika diperlukan (`/ami`).
- **Survei & Pengguna:** Melihat rekapitulasi & grafik survei seluruh unit (`/surveys`) serta daftar pengguna (`/users`).

### 3. UPM Fakultas (`020001`)
- **Dashboard (`Koordinasi Mutu Fakultas`):** Memantau progres LED, temuan AMI, penutupan RTL, dan skor akreditasi khusus prodi-prodi di bawah fakultasnya (*FIKOM*).
- **Standar & Dokumen Fakultas:** Mengelola Standar SPMI (`/spmi/standards`) dan mengunggah Buku SPMI/Dokumen Induk/Dokumen Akreditasi untuk unit fakultas & prodi binaannya (`/documents`).
- **Monitoring AMI & Akreditasi:** Meninjau isi LED, temuan audit, RTL, dan hasil skor akreditasi prodi di bawah fakultasnya (read-only).
- **Survei Kinerja:** Melihat rekap survei dan dapat ikut mengisi survei aktif sebagai sivitas akademika.

### 4. GKM Prodi (`050297`)
- **Dashboard (`Ruang Kerja GKM`):** Melihat progres LED prodi sendiri (*Prodi S1 Ilmu Komputer*), 3 kartu checklist PPEPP (*Evaluasi Diri, Temuan & RTL, Pusat Dokumen*), tugas prioritas, dan jadwal audit prodi.
- **Standar SPMI Prodi:** Mengelola standar & menambah butir indikator multi-tahun milik prodinya (otomatis tersaring ke prodinya tanpa harus memilih dari 43 unit).
- **Pusat Dokumen & Akreditasi TS:** Mengunggah dokumen **PDF lokal (maks. 5 MB)** atau link Google Drive, serta melengkapi **13 Kriteria Akreditasi** lewat *Unggah Manual* atau *Tarik Referensi* dari Buku SPMI/Dokumen Induk.
- **AMI End-to-End (Auditee):**
  - Mengisi narasi realisasi, persentase capaian, melampirkan bukti PDF/Tarik Dok., dan **langsung Submit Final LED** per butir atau **Submit Semua LED** sekaligus.
  - Menyusun **Rencana Tindak Lanjut (RTL)**, memilih PIC, melaporkan **Hasil Pelaksanaan (TL)** + bukti dokumen, dan menyusun **Rencana Peningkatan** untuk indikator berstatus *Sesuai (S)*.
- **Survei Kinerja:** Melihat rekap survei dan dapat ikut mengisi survei aktif.

### 5. Kaprodi (`050100`)
- **Dashboard (`Dashboard Kaprodi`):** Melihat kartu **Kesiapan & Simulasi Skor Akreditasi Prodi**, kesehatan mutu AMI (`S / OB / Minor / Mayor`), skor kepuasan layanan (IKM), tugas prioritas, dan jadwal audit prodi.
- **AMI & Dokumen Prodi:** Meninjau, mengedit, atau langsung melakukan **Submit Final LED**, **RTL/Hasil TL**, dan **Rencana Peningkatan** prodi (`/ami`), serta mengelola dokumen prodi (`/documents`) dan menambah standar/butir prodi (`/spmi/standards`).
- **Audit Akreditasi & Survei:** Melihat hasil skor penilaian asesor akreditasi (read-only), melihat rekap survei prodi, dan dapat mengisi survei aktif.

### 6. Pimpinan / PIC (`030001` — Dekan / WR / Rektor / Kepala Biro / UPT)
- **Dashboard (`Panel Pimpinan / PIC`):** Melihat total temuan terbuka dan rincian status penyelesaian RTL berdasarkan jabatan PIC (*Perlu Aksi, Menunggu Verifikasi, Tutup*).
- **Pelaksanaan RTL & Peningkatan:** Mengisi/memperbarui **RTL, Hasil Pelaksanaan TL + lampiran bukti**, serta **Rencana Peningkatan** pada temuan yang ditugaskan (`/ami`).
- **Dokumen & Survei:** Dapat mengunggah dokumen bukti, melihat rekap survei, dan ikut mengisi survei aktif.

### 7. Auditor Internal (`070001` & `070002`)
- **Dashboard (`Workbench Auditor Internal`):** Melihat jumlah **Bukti TL Menunggu Verifikasi**, rekap temuan pada siklus yang ditugaskan, dan daftar penugasan audit aktif.
- **Penilaian Audit AMI (`/ami`):**
  - Membaca Evaluasi Diri (LED) dan mengunduh/membuka bukti dokumen auditee (read-only).
  - Mengisi **Daftar Tilik, Observasi, Status Temuan (`Sesuai / Observasi / KTs Minor / KTs Mayor`), Deskripsi Temuan (PLOR), Akar Masalah, Rekomendasi / Peluang Peningkatan**.
  - Melakukan **Verifikasi Hasil TL** (*Verifikasi & Tutup Temuan* atau *Minta Revisi* beserta catatan auditor).
- **Referensi Read-Only:** Melihat Standar SPMI, Pusat Dokumen, dan Rekap Survei secara read-only.

### 8. Observer AMI (`080001`)
- **Dashboard (`Panel Observer AMI`):** Melihat jumlah siklus AMI yang dipantau beserta jadwal pelaksanaannya.
- **Observasi Pelaksanaan Audit (`/ami`):** Melihat seluruh progres LED, penilaian auditor, dan RTL pada siklus yang ditugaskan (read-only), serta menginput **Catatan Observer Pelaksanaan Audit** (kepatuhan kode etik & kelancaran proses audit).
- **Referensi Read-Only:** Melihat Pusat Dokumen dan Rekap Survei secara read-only.

### 9. Asesor Akreditasi (`090001`)
- **Dashboard (`Workbench Asesor Akreditasi`):** Melihat daftar prodi yang ditugaskan untuk simulasi audit akreditasi beserta jadwalnya.
- **Penilaian Skor Akreditasi (`/accreditation/audits`):** Satu-satunya role yang berhak memberikan **Skor Poin 1–4** pada setiap butir kriteria dengan perhitungan **Skor Terbobot** otomatis.
- **Referensi Read-Only:** Memeriksa rubrik Instrumen Akreditasi (`/accreditation/instruments`), kelengkapan berkas TS di Pusat Dokumen (`/documents`), dan Rekap Survei (`/surveys`).

### 10. Responden Survei (`22055201001` — Mahasiswa / Dosen / Tendik / Alumni / Stakeholder)
- **Dashboard (`Portal Responden Survei`):** Tampilan bersih tanpa istilah admin/AMI — langsung menampilkan kartu survei kinerja yang sedang aktif.
- **Isi Survei (`/surveys/$periodId/fill`):** Memilih kelompok responden, menjawab seluruh pertanyaan skala A–E, dan mengirim jawaban (dibatasi **1 kali pengisian per periode survei per akun NIM/NIDN**).
- **Profil Akun (`/profile`):** Memperbarui informasi kontak dan kata sandi akun sendiri.
