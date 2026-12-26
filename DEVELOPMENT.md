# Development setup

How to run the project on either development machine. The database runs in
Docker (see `docker-compose.yml`); the backend and frontend run with Node.js.

| | Windows 11 PC | MacBook Pro 2016 (Intel, macOS Monterey) |
|---|---|---|
| Docker engine | Docker Desktop | **Colima** (Docker Desktop no longer supports macOS 12) |
| Commands | `docker compose …` | the same `docker compose …` |

---

## 1. Start the database

### Windows
1. Open **Docker Desktop** and wait until it says *Engine running*.
2. In the project folder:
   ```
   docker compose up -d
   ```

### MacBook (Intel) — Colima instead of Docker Desktop
Colima is a free, lightweight Docker engine that works on older Intel Macs.

One-time install (needs [Homebrew](https://brew.sh)):
```
brew install colima docker docker-compose
mkdir -p ~/.docker/cli-plugins
ln -sfn "$(brew --prefix)/opt/docker-compose/bin/docker-compose" ~/.docker/cli-plugins/docker-compose
```
> On macOS Monterey Homebrew may build some packages from source, so the first
> install can take a while. That is normal.

Every time you work on the project:
```
colima start --cpu 2 --memory 4
docker compose up -d
```
When you finish for the day: `colima stop` (frees memory; your data is kept).

**If MongoDB keeps restarting** (`docker compose logs mongo` shows "Illegal
instruction"), the virtual machine is not passing the CPU's AVX feature through.
Restart Colima with `colima stop && colima start --cpu 2 --memory 4 --vm-type qemu`,
or as a last resort change the image in `docker-compose.yml` to `mongo:4.4`.

### Check it works (both machines)
```
docker compose ps
```
`exam-proctor-mongo` should show `healthy`.

---

## 2. Backend

`backend/.env` (not committed to Git — create it on each machine by copying
`backend/.env.example` and putting in a long random `JWT_SECRET`):
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/exam_proctoring
JWT_SECRET=<long random string, see .env.example>
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
```

```
cd backend
npm install
npm run seed      # first time only: demo accounts, exams and results
npm run dev
```
Open http://localhost:5000/api/health — `"database": "connected"` means it worked.

Useful backend commands:

| Command | What it does |
|---|---|
| `npm run dev` | Start the API (restarts when you save a file) |
| `npm run seed` | Add demo data that is missing (safe to repeat) |
| `npm run seed -- --reset` | Delete all exams, attempts and events, then reload fresh demo data (accounts are kept) |
| `npm test` | Run the automated API tests (uses a separate test database) |
| `npm run typecheck` | Check the TypeScript code for errors |

Demo accounts (password `Password123` for all): `student@demo.edu`,
`bilal@demo.edu`, `fatima@demo.edu` (students); `examiner@demo.edu`,
`hina@demo.edu` (examiners).

## 3. Frontend
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

---

## Switching between Windows and the MacBook
`node_modules` contains files built for one operating system. After copying the
project to the other machine, delete `node_modules` in `frontend/` and `backend/`
and run `npm install` again. (Using Git to move the code avoids this, because
`node_modules` is not committed.)

Database data is **not** shared between the machines — each has its own Docker
volume. Run `npm run seed` in `backend/` on each machine to load the demo data.
