# PlacementPilot — Local Judge0 CE Infrastructure (Phase L1)

> **Status:** Halted at pre-launch verification (Steps 2–4). **Do not consider Docker Desktop + WSL2 safe or supported for official Judge0 CE `v1.13.1` in production.** Official Judge0 containers were intentionally **not** started because this Windows 11 host runs Docker Desktop on **WSL2 `CgroupVersion=2`** (`6.6.87.2-microsoft-standard-WSL2`), which cannot provide `cgroup v1` isolation required by Judge0 `v1.13.1` (`isolate`), and running a `privileged: true` worker inside the shared WSL2 VM creates host-adjacent security and `8 GB` RAM contention risks.

---

## 1. Inspected Host & Project Baseline

### Existing PlacementPilot Coding Contract (Unmodified)
- **Languages exposed in [src/services/codingService.js](file:///d:/placementpilot/src/services/codingService.js#L11-L32):**
  - `python` (Python)
  - `javascript` (JavaScript)
  - `cpp` (C++)
  - `java` (Java)
- **Current execution contract:** `requestCodeExecution()` in [codingService.js](file:///d:/placementpilot/src/services/codingService.js#L952-L958) intentionally throws `501 EXECUTION_PROVIDER_NOT_CONFIGURED`; drafts persist unverified state in `public.practice_attempts` (`status = 'attempted'`, `score = null`).
- **Existing database tables:** `public.questions` and `public.practice_attempts` ([20261216130000_core_backend_schema.sql](file:///d:/placementpilot/supabase/migrations/20261216130000_core_backend_schema.sql#L112-L160)), plus `public.dsa_problem_progress` ([20261224210000_dsa_100_problems_collection.sql](file:///d:/placementpilot/supabase/migrations/20261224210000_dsa_100_problems_collection.sql#L55-L69)) for the external 100 DSA tracker. Hidden test cases do not exist on the frontend and remain server-side.
- **Existing Edge Functions:** `analyze-job-application` only (no coding execution Edge Function exists yet).

### Host Hardware, WSL2 & Docker State Observed
- **CPU Architecture:** `AMD64` (`x86_64`)
- **Physical RAM:** `7.35 GB` total (`0.65 GB` free at inspection time); no `%USERPROFILE%\.wslconfig` present, giving WSL2 a `3.499 GiB` VM memory ceiling.
- **Drives:**
  - `C:` `14.65 GB` free (`128.5 GB` used)
  - `D:` `146.24 GB` free (`19.78 GB` used) — Docker Desktop virtual disks already reside on `D:` (`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` = `15.26 GB`, `ext4.vhdx` = `0.09 GB`)
  - `E:` `159.44 GB` free (`6.58 GB` used)
- **WSL2 & Docker Engine:**
  - `docker-desktop` WSL2 running (`VERSION 2`), kernel `6.6.87.2-microsoft-standard-WSL2`
  - Docker Compose `v5.5.0`, `CgroupDriver=cgroupfs`, **`CgroupVersion=2`**
  - `/sys/fs/cgroup` mounts unified **cgroup v2 only** (`cgroup.controllers`, `memory.stat`, `cpu.stat`, etc.) with no `/sys/fs/cgroup/memory` cgroup v1 hierarchy.
- **Existing Running Containers (`14` total, `~1.88 GiB / 3.499 GiB` inside WSL2):**
  - `12` local Supabase containers (`supabase_*_placementpilot`, `~1.85 GiB` combined; `supabase_vector_placementpilot` crash-looping, `studio`/`pg_meta` unhealthy)
  - `2` unrelated containers (`smart-inventory-postgres`, `smart-inventory-redis`, `~33.6 MiB`)

---

## 2. Target Architecture (Blocked Pending Cgroup v1 Host/VM)

```text
React / Vite Frontend (D:\placementpilot, JS only, no secrets)
   |  HTTPS + Supabase User JWT
   v
Supabase Edge Function Gateway (Phase L2, service_role for hidden test cases)
   |  HTTPS + X-Auth-Token (Phase L2)
   v
Cloudflare Tunnel (Phase L2 - loopback origin ONLY, no public port 2358)
   |  http://127.0.0.1:2358
   v
Dedicated Linux Host / Local Hyper-V or VirtualBox Ubuntu 22.04 VM (cgroup v1)
   +-----------------------------------------------------------------------+
   | Judge0 CE v1.13.1 Stack (Docker Compose)                              |
   |                                                                       |
   |  judge0-server (127.0.0.1:2358 -> :2358)                              |
   |     ├──> judge0-workers (privileged: true, isolate, ENABLE_NETWORK=false)
   |     ├──> judge0-db (postgres:16.2, internal bridge network only)      |
   |     └──> judge0-redis (redis:7.2.4 --requirepass, internal only)      |
   +-----------------------------------------------------------------------+
```

---

## 3. Local Service Addresses (Intended Design — Not Currently Running)

| Service | Intended Bind / Access | Exposure |
| :--- | :--- | :--- |
| Judge0 Server API | `http://127.0.0.1:2358` | Loopback only (`127.0.0.1:2358:2358`); reachable externally only via Cloudflare Tunnel -> Edge Function in Phase L2 |
| Judge0 PostgreSQL | Internal Docker network (`db:5432`) | **Never published** to host or internet |
| Judge0 Redis | Internal Docker network (`redis:6379`) | **Never published** to host or internet |

---

## 4. Supported Language IDs (Judge0 CE v1.13.1 Baseline)

PlacementPilot restricts initial coding execution to the four languages configured in [codingService.js](file:///d:/placementpilot/src/services/codingService.js#L11-L32). Before integrating Phase L2, confirm exact runtime versions against a running instance with `GET http://127.0.0.1:2358/languages`:

| PlacementPilot ID | Language | Judge0 CE `v1.13.1` ID | Notes |
| :--- | :--- | :--- | :--- |
| `cpp` | C++ (GCC 9.2.0) | `54` | Compiled language; limit compile memory/time |
| `java` | Java (OpenJDK 13.0.1) | `62` | Highest RAM spike (`javac` + JVM); requires tight worker concurrency on 8 GB hosts |
| `javascript` | JavaScript (Node.js 12.14.0) | `63` | Single-threaded execution |
| `python` | Python (3.8.1) | `71` | Interpreted execution |

---

## 5. Security Configuration & `privileged: true` Assessment

### Critical Security Implications of `privileged: true` on Judge0 Workers
Official Judge0 CE `v1.13.1` requires `privileged: true` on both `server` and `workers` so `isolate` can mount `/sys/fs/cgroup` hierarchies and create Linux namespaces/chroots per submission.
- **Shared-Kernel / Host Risk on WSL2:** All Docker Desktop containers share the single `docker-desktop` Linux kernel (`6.6.87.2-microsoft-standard-WSL2`). A container breakout from a `privileged: true` worker compromises every other container running inside Docker Desktop (e.g., `supabase_db_placementpilot`, `smart-inventory-postgres`) and any mounted Windows drives inside WSL2.
- **Sandbox Isolation Failure under Cgroup v2:** Because Docker Desktop WSL2 enforces unified `CgroupVersion=2` without legacy `/sys/fs/cgroup/memory` controllers, official `judge0/judge0:1.13.1` cannot enforce cgroup v1 sandbox isolation cleanly. **Therefore, this WSL2 environment is NOT production-safe for executing arbitrary internet-submitted code.**

### Required Hardening Controls (When Run in an Isolated Cgroup v1 Linux VM)
Do not store passwords or tokens in Git or documentation. Configure untracked `.env` / `judge0.conf` (`chmod 600`) with high-entropy secrets:
- **Network binding:** `127.0.0.1:2358:2358` only (`judge0-db` and `judge0-redis` receive zero `ports:` mappings).
- **API & internal auth:** `AUTHN_HEADER=X-Auth-Token`, strong random `AUTHN_TOKEN`, `POSTGRES_PASSWORD`, and `REDIS_PASSWORD` (Redis started with `--requirepass "$REDIS_PASSWORD"`).
- **Disable student program networking:**
  - `ENABLE_NETWORK=false`
  - `ALLOW_ENABLE_NETWORK=false`
- **Hard execution & queue ceilings:**
  - `CPU_TIME_LIMIT=2`, `MAX_CPU_TIME_LIMIT=5`
  - `WALL_TIME_LIMIT=5`, `MAX_WALL_TIME_LIMIT=10`
  - `MEMORY_LIMIT=256000` (256 MB), `MAX_MEMORY_LIMIT=512000`
  - `STACK_LIMIT=65536`
  - `MAX_PROCESSES_AND_OR_THREADS=60`, `ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=true`
  - `MAX_FILE_SIZE=1024` (1 MB stdout/stderr cap), `MAX_QUEUE_SIZE=25`
  - `ENABLE_WAIT_RESULT=false` (enforce async token polling from the Edge Function gateway)
- **Data boundaries:** Hidden test cases and grading stay exclusively in Supabase PostgreSQL + Edge Functions (`service_role` never enters the browser).

---

## 6. Startup & Shutdown Commands (Reference Only — Blocked on WSL2 Cgroup v2)

> **Prerequisite:** Run inside a dedicated Ubuntu 22.04 Linux VM (e.g., Hyper-V or VirtualBox) booted with GRUB parameter `systemd.unified_cgroup_hierarchy=0`, NOT directly inside Docker Desktop WSL2.

```powershell
# Stop non-essential containers first on 8 GB hosts before running Judge0 alongside other workloads:
docker stop smart-inventory-postgres smart-inventory-redis
# Optional if testing against Supabase Cloud rather than local Supabase:
npx supabase stop
```

```bash
# Inside the cgroup-v1 Linux VM / Judge0 compose directory (with untracked judge0.conf present):
# 1. Verify cgroup v1 before starting:
mount | grep "type cgroup "

# 2. Start database and Redis first, wait for readiness, then start server and workers:
docker compose up -d db redis
sleep 10
docker compose up -d server workers

# 3. Inspect logs & verify health locally:
docker compose ps
curl -s http://127.0.0.1:2358/system_info
curl -s http://127.0.0.1:2358/languages

# 4. Graceful shutdown (preserves named volume unless -v is passed):
docker compose down
```

---

## 7. Troubleshooting

| Symptom / Condition | Root Cause | Resolution |
| :--- | :--- | :--- |
| `Failed to create control group /sys/fs/cgroup/memory/box-...: No such file or directory` / Status `13` (`Internal Error`) | Host kernel uses unified `cgroup v2` (default on Windows 11 Docker Desktop + WSL2). `.wslconfig` cannot force GRUB `cgroup v1`. | Provision a local Hyper-V / VirtualBox Ubuntu 22.04 VM with `GRUB_CMDLINE_LINUX="systemd.unified_cgroup_hierarchy=0"`, or evaluate an audited cgroup-v2 `isolate` build **only** if explicitly approved. |
| Out-of-Memory (`OOMKilled`) or heavy host paging (`7.35 GB` RAM host) | Default WSL2 cap is `3.499 GiB`; local Supabase (`~1.85 GiB` across 12 containers) + Judge0 leaves insufficient headroom for `javac`/`g++` spikes. | Stop `smart-inventory-*` and local Supabase containers when running Judge0; connect Supabase Cloud Edge Functions to Judge0 via Cloudflare Tunnel in Phase L2. |
| `C:` drive exhaustion warnings (`14.65 GB` free on `C:`) | Pulling/uncompressing multi-GB images if Docker data lives on `C:`. | Confirmed `docker_data.vhdx` is already located on `D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` (`146.24 GB` free on `D:`). Keep `judge0.conf` / compose files on `D:`. |

---

## 8. Current Limitations

1. **Official Judge0 CE `v1.13.1` blocked on Docker Desktop WSL2 (`CgroupVersion=2`):** Containers were not launched, and **none** of the Phase L1 live execution tests (health check, C++/Java/Python/JS runs, compile/runtime error checks, timeouts, memory limits, or network-egress denial) were executed.
2. **Untrusted Multi-Tenant Code Risk:** Even if patched to run under cgroup v2 inside WSL2, hosting a `privileged: true` executor on a personal Windows 11 workstation alongside local project databases and host mounts creates an unacceptable blast radius for public internet submissions. Dedicated VM/host isolation is mandatory before exposing execution via Cloudflare Tunnel.
3. **8 GB Physical RAM Ceiling:** Running local Supabase (`~1.85 GiB`) and Judge0 simultaneously on a `7.35 GB` machine (`3.499 GiB` WSL2 cap, `0.65 GB` free host RAM) risks instability during concurrent Java/C++ compilations.
