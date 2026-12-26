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

`backend/.env` (not committed to Git — create it on each machine):
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/exam_proctoring
```

```
cd backend
npm install
npm run dev
```
Open http://localhost:5000/api/health — `"database": "connected"` means it worked.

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
volume. Demo data will be loaded by a seed script in a later backend phase.
