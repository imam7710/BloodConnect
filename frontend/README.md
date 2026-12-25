# BloodConnect Frontend

Antarmuka web BloodConnect: Next.js (App Router), TypeScript strict, Tailwind CSS v4, TanStack Query, React Hook Form, dan Zod.

## Menjalankan

Kedua service Go harus sudah berjalan. Lihat `README.md` di root repo.

```bash
cp .env.example .env.local
npm ci
npm run dev
```

Buka http://localhost:3000.

| Variabel | Default | Isi |
| --- | --- | --- |
| `USER_SERVICE_URL` | `http://localhost:1323` | Alamat `user_service`, dipanggil dari server Next.js |
| `DONOR_SERVICE_URL` | `http://localhost:1324` | Alamat `donor_service`, dipanggil dari server Next.js |
| `MAP_TILE_URL` | OpenStreetMap | Pola URL tile peta |
| `MAP_TILE_ATTRIBUTION` | OpenStreetMap | Teks sumber peta (HTML), wajib sesuai penyedia tile |

Rute di `/matches` dan daftar rumah sakit di `/hospitals` membutuhkan `GEOAPIFY_API_KEY` di `donor_service/secret.env`.

Server tile OpenStreetMap tidak menjamin ketersediaan. Untuk production dengan banyak pengguna, pakai penyedia tile lain.

## Pemeriksaan

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run build` mengunduh font dari Google Fonts, jadi butuh koneksi internet.

## BFF

Browser tidak pernah memanggil service Go secara langsung.

- `/api/auth/login`, `/api/auth/register`, dan `/api/auth/logout` mengatur cookie `bc_session`. Cookie berisi JWT, bersifat `HttpOnly` dan `SameSite=Lax`, serta `Secure` saat memakai HTTPS.
- `/api/proxy/*` meneruskan request ke service yang sesuai dengan JWT dari cookie. Hanya endpoint di `src/lib/server/allowed-routes.ts` yang bisa dipanggil.
- Request yang mengubah data ditolak jika berasal dari situs lain.
- Error selalu berbentuk `{ "error": { "code", "message", "details" } }`, termasuk saat service tidak bisa dihubungi (502) atau terlalu lama merespons (504).

### Batas percobaan login

`user_service` membatasi percobaan login per alamat IP. Frontend meneruskan IP pengguna lewat `X-Forwarded-For`, dan `user_service` hanya mempercayainya jika alamat frontend ada di `TRUSTED_PROXIES`.

Di production, pasang reverse proxy di depan frontend yang menimpa `X-Forwarded-For` dari pengguna. Tanpa itu, pengguna bisa mengisi header tersebut sendiri dan melewati batas percobaan.
