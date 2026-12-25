BloodConnect
============

Platform donor darah. Menghubungkan orang yang butuh darah
dengan calon pendonor di sekitarnya.

Proyek akhir Hacktiv8.


ISI
---

BloodConnect terdiri dari frontend Next.js dan dua service Go yang
berbagi satu database PostgreSQL:

    frontend         port 3000
                     Antarmuka web. Browser hanya berbicara dengan
                     frontend, yang meneruskan request ke kedua
                     service. Lihat frontend/README.md.

    user_service     port 1323
                     Registrasi, login (JWT), profil pendonor,
                     pencarian pendonor berdasarkan golongan darah
                     dan kota.

    donor_service    port 1324
                     Permintaan darah, pencocokan pendonor, undangan,
                     donasi, pencarian rumah sakit dan rute.

Donor service memanggil user service untuk mengambil data pendonor.


TEKNOLOGI
---------

    Go, Echo v5, PostgreSQL (GORM), JWT, GoCron, Swagger, Docker,
    Next.js, TypeScript, Tailwind CSS


ENDPOINT
--------

Semua endpoint berawalan /api/v1. Selain register dan login, kirim
header "Authorization: Bearer <token>".

user_service:

    POST   /users/register
    POST   /users/login
    GET    /users/donor-profile
    PUT    /users/donor-profile
    GET    /users/donor-profile/:id
    GET    /users/donor-profile/search

donor_service:

    POST   /blood-requests
    GET    /blood-requests
    GET    /blood-requests/:id
    PUT    /blood-requests/:id/cancel
    GET    /blood-requests/:id/matches
    POST   /blood-requests/:id/invite/:donorId
    GET    /donor-matches/
    PATCH  /donor-matches/:id/accept
    PATCH  /donor-matches/:id/decline
    GET    /donor-matches/:id/route
    POST   /donations
    GET    /donations
    PATCH  /donations/:id/complete
    GET    /hospitals

Kedua service juga punya GET /health (tanpa /api/v1, tanpa token).

Cara kerja singkat:

    1. Requester membuat permintaan darah. Pendonor yang cocok
       (golongan darah, kota, tersedia) dicari otomatis.
    2. Tiap satu jam, job terjadwal mencari pendonor baru untuk
       permintaan yang masih menunggu.
    3. Requester mengundang pendonor. Pendonor menerima atau menolak.
    4. Donasi dikonfirmasi selesai. Kalau kebutuhan terpenuhi,
       permintaan darah otomatis selesai.


KONFIGURASI
-----------

Tiap service membaca environment variable, lalu file secret.env di
foldernya untuk variabel yang belum diset. File ini tidak ikut ke
Git. Salin dari secret.env.example lalu isi.

    DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
                       koneksi PostgreSQL (kedua service)
    JWT_SECRET         harus sama di kedua service
    SERVICE_TOKEN      harus sama di kedua service
    USER_URL           alamat user service (donor service)
    USER_PORT          port user service (donor service)
    GEOAPIFY_API_KEY   API key Geoapify (donor service)
    CORS_ALLOWED_ORIGINS
                       origin frontend, pisahkan dengan koma
                       (kedua service)
    TRUSTED_PROXIES    alamat frontend, supaya batas login dihitung
                       per pengguna (user service)

Tabel memakai prefix schema "team_2.", jadi schema ini harus ada:

    CREATE SCHEMA IF NOT EXISTS team_2;


MENJALANKAN
-----------

Tanpa Docker (jalankan user_service dulu):

    cd user_service
    go run ./app/cmd

    cd donor_service
    go run ./app/cmd

    cd frontend
    cp .env.example .env.local
    npm ci
    npm run dev

Dengan Docker Compose (PostgreSQL, kedua service, dan frontend):

    cp docker/postgres.env.example      docker/postgres.env
    cp docker/user_service.env.example  user_service/secret.env
    cp docker/donor_service.env.example donor_service/secret.env
    (edit kedua secret.env, isi JWT_SECRET, SERVICE_TOKEN,
     GEOAPIFY_API_KEY. Kalau kredensial di docker/postgres.env
     diganti, samakan DB_* di kedua secret.env)
    docker compose up --build

Buka http://localhost:3000. Kalau user_service/secret.env sudah ada
sebelum frontend ditambahkan, isi TRUSTED_PROXIES=172.28.0.10 di sana.

Tes:

    cd user_service  && go test ./...
    cd donor_service && go test ./...
    cd frontend      && npm run lint && npm run typecheck && npm test


STRUKTUR
--------

    user_service/        service user
    donor_service/       service donor
    frontend/            antarmuka web Next.js
    docker/              contoh env dan SQL awal untuk Docker Compose
    docker-compose.yml


PEMBUAT
-------

    Rey                      https://github.com/1ndomaret
    Muhammad Imam Fadhilah   https://github.com/imam7710

Repo asal:
    https://github.com/1ndomaret/user_service
    https://github.com/1ndomaret/donor_service