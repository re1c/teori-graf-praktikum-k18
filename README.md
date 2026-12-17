# Praktikum Teori Graf (EF234304) — Kelompok 18

Aplikasi web interaktif untuk Tugas Praktikum 1 dan Praktikum 2 mata kuliah Teori Graf (EF234304), Departemen Teknik Informatika, Institut Teknologi Sepuluh Nopember (ITS).

- **Nama**: Naswan Nashir Ramadhan
- **NRP**: 5025231246
- **Kelompok**: 18

## Cara Menjalankan

Pastikan Node.js (v20+) dan npm sudah terpasang, kemudian jalankan perintah berikut di dalam folder `teori-graf-praktikum/`:

```bash
npm install
npm run dev
```

Perintah pengujian dan build produksi:

```bash
npm test
npm run build
```

## Ringkasan Teori dan Algoritma

### Praktikum 1 — Largest Monotonically Increasing Subsequence (LMIS)

Diberikan deret bilangan $A = (a_0, a_1, \dots, a_{n-1})$, tujuan LMIS adalah menemukan subsekuens terpanjang yang mempertahankan urutan indeks asli serta memenuhi relasi monoton naik ketat ($a_{i_k} < a_{i_{k+1}}$) atau tak-turun ($a_{i_k} \le a_{i_{k+1}}$).

Dua pendekatan diimplementasikan secara terpisah pada `src/core/lmis/`:

1. **Explicit Tree (`treeBuilder.ts`)**: Membangun pohon berakar sesuai Slide 3 TG 02 dengan root kosong pada kedalaman 0, seluruh elemen deret sebagai anak root, dan anak dari simpul indeks $i$ berupa seluruh indeks $j > i$ yang memenuhi relasi monoton. Memenuhi invariant pohon $e = v - 1$ serta dilengkapi batas pengaman `maxNodes = 2000`. Untuk preset Slide 3 (`4, 1, 13, 7, 0, 2, 8, 11, 3`), pohon memiliki 49 simpul, 48 sisi, tinggi 4, dan tepat 4 lintasan optimal (`[4, 7, 8, 11]`, `[1, 7, 8, 11]`, `[1, 2, 8, 11]`, `[0, 2, 8, 11]`).
2. **Dynamic Programming $O(N^2)$ (`dpSolver.ts`)**: Menghitung `dp[i]` sebagai panjang subsekuens optimal dari indeks $i$, membangun DAG transisi optimal, menghitung total solusi secara eksak, dan merekonstruksi hingga 200 solusi optimal untuk tampilan.

### Praktikum 2 — The Knight's Tour

Masalah Knight's Tour mencari lintasan Hamiltonian (**Open Tour**) atau siklus Hamiltonian (**Closed Tour**) pada graf langkah kuda di papan berukuran $m \times n$ ($5 \le m, n \le 12$, default $8 \times 8$).

1. **Validasi Kelayakan Matematis (`validator.ts`)**:
   - **Closed Tour (Teorema Schwenk, 1991)**: Dengan $m \le n$, siklus Hamiltonian tidak ada jika dan hanya jika ($m$ dan $n$ keduanya ganjil), atau $m \in \{1, 2, 4\}$, atau ($m = 3$ dan $n \in \{4, 6, 8\}$).
   - **Open Tour (Paritas Bipartit)**: Pada papan berjumlah petak ganjil, petak awal wajib berada pada warna mayoritas $(r + c) \bmod 2 = 0$.
   - **Verifikasi (`verifyTour`)**: Memastikan panjang tepat $m \cdot n$, seluruh petak unik dalam batas papan, setiap langkah memenuhi $|\Delta r \cdot \Delta c| = 2$, dan untuk Closed Tour langkah akhir kembali ke petak awal juga memenuhi $|\Delta r \cdot \Delta c| = 2$.
2. **Solver (`solver.ts`)**: Menggunakan **Warnsdorff's Rule** (memprioritaskan petak tujuan dengan onward degree minimum), tie-breaking deterministik berdasarkan jarak kuadrat terjauh dari pusat papan (dengan fallback aturan Pohl orde-2), dead-end pruning, penjagaan tetangga petak awal untuk Closed Tour, serta bounded backtracking. Teruji 64/64 valid untuk Open Tour dan 64/64 valid untuk Closed Tour pada papan $8 \times 8$.

## Struktur Direktori

```text
teori-graf-praktikum/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── core/
    │   ├── lmis/
    │   │   ├── types.ts
    │   │   ├── parser.ts
    │   │   ├── treeBuilder.ts
    │   │   ├── dpSolver.ts
    │   │   ├── validator.ts
    │   │   └── index.ts
    │   └── knights-tour/
    │       ├── types.ts
    │       ├── notation.ts
    │       ├── validator.ts
    │       ├── solver.ts
    │       └── index.ts
    ├── components/
    │   ├── Header.tsx
    │   ├── lmis/
    │   │   ├── LmisModule.tsx
    │   │   └── LmisTreeSvg.tsx
    │   └── knights-tour/
    │       ├── KnightsTourModule.tsx
    │       └── ChessboardSvg.tsx
    ├── utils/
    │   └── exportUtils.ts
    └── tests/
        ├── lmis.test.ts
        └── knightsTour.test.ts
```
