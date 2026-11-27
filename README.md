# Task API + React frontend

| Folder | What it is |
|---|---|
| `backend/` | NestJS 11 + Prisma (PostgreSQL) API with JWT auth, RabbitMQ and email notifications |
| `frontend/` | React 19 + Vite + Tailwind CSS v4 app: list view, Kanban board, task details, create/edit/delete |
| `docker-compose.yml` | Full stack for EC2 or local use: frontend (nginx), backend, Postgres, RabbitMQ, Mailpit |

```
Browser ──► frontend (nginx :80) ──/api/*──► backend (:4000) ──► Postgres
                 └─ serves the React app            └──► RabbitMQ ──► SMTP (Mailpit / SES)
```

The frontend calls the API at `/api`. nginx strips that prefix and proxies the request to the backend, so the browser sees one origin and CORS isn't needed. Only port 80 is published.

## Local development

```bash
# 1. Backend (see backend/README.md for its .env and services)
cd backend
npm install
docker compose up -d          # RabbitMQ + MailHog
npx prisma migrate deploy
npm run start:dev             # http://localhost:4000 (Swagger at /docs)

# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173, /api is proxied to :4000
```

If the backend runs somewhere other than `http://localhost:4000`, set `API_PROXY_TARGET`.

## Deploy to AWS EC2 with Docker Compose

1. **Launch an instance.** Amazon Linux 2023 or Ubuntu, x86 or Graviton, with at least 2 GB RAM (for example t3.small or t4g.small).
2. **Open the security group.** Allow inbound TCP 80 (and 443 if you add TLS). Allow 22 from your IP only.
3. **Install Docker and the Compose plugin.** On Amazon Linux 2023:
   ```bash
   sudo dnf install -y docker
   sudo systemctl enable --now docker
   sudo usermod -aG docker $USER && newgrp docker
   sudo mkdir -p /usr/local/lib/docker/cli-plugins
   sudo curl -SL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-$(uname -m)" \
     -o /usr/local/lib/docker/cli-plugins/docker-compose
   sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
   ```
4. **Copy the project to the instance**, for example with `git clone` or `scp -r`. Don't copy `node_modules`, `dist` or `backend/.env`.
5. **Configure.** Generate the JWT secret with `openssl rand -hex 32`.
   ```bash
   cp .env.example .env
   nano .env        # set POSTGRES_PASSWORD, RABBITMQ_PASSWORD, JWT_SECRET, MAIL_*
   ```
6. **Build and start:**
   ```bash
   docker compose up -d --build
   docker compose ps                  # wait until every service shows "healthy"
   curl http://localhost/api/health   # {"status":"ok"}
   ```
7. **Open the app** at `http://<ec2-public-ip>/`.

The backend runs `prisma migrate deploy` every time it starts, so the database schema is created on the first boot and kept current on later updates.

### Day-2 operations

| Task | Command |
|---|---|
| Logs | `docker compose logs -f backend` (or `frontend`, `postgres`, …) |
| Deploy an update | `git pull && docker compose up -d --build` |
| Stop | `docker compose down` (data is kept in the `pgdata` volume) |
| Back up the DB | `docker compose exec postgres pg_dump -U taskapi taskapi > backup.sql` |
| Email inbox (Mailpit) | `ssh -L 8025:localhost:8025 ec2-user@<ip>`, then open http://localhost:8025 |
| RabbitMQ UI | `ssh -L 15672:localhost:15672 ec2-user@<ip>`, then open http://localhost:15672 |

### Images

| Image | Base | Notes |
|---|---|---|
| `backend/Dockerfile` | `node:22-alpine`, multi-stage | Production deps only. Runs as the `node` user. `HEALTHCHECK` on `GET /health` |
| `frontend/Dockerfile` | `node:22-alpine` build, then `nginx:stable-alpine` | Static assets are cached for a year and `index.html` is never cached. `BACKEND_URL` env (default `http://backend:4000`) |

To build the images elsewhere (for example in CI) and push them to Amazon ECR:

```bash
docker build -t <acct>.dkr.ecr.<region>.amazonaws.com/taskapis-backend:1.0 ./backend
docker build -t <acct>.dkr.ecr.<region>.amazonaws.com/taskapis-frontend:1.0 ./frontend
```

Then replace each `build:` entry in `docker-compose.yml` with the matching `image:`.

### HTTPS (recommended next step)

Choose one:

- **Load balancer:** put an Application Load Balancer with an ACM certificate in front of the instance, and forward it to port 80.
- **Certificate on the instance:** add a Caddy or certbot container that terminates TLS on port 443 and proxies to `frontend:80`.

## Configuration reference

All variables are set in the root `.env`. See [.env.example](.env.example).

| Variable | Used by | Purpose |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | postgres, backend | Database credentials. The backend's `DATABASE_URL` is built from these |
| `RABBITMQ_USER` / `RABBITMQ_PASSWORD` | rabbitmq, backend | Broker credentials |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | backend | Token signing key and lifetime in seconds |
| `MAIL_HOST` / `MAIL_PORT` / `MAIL_USER` / `MAIL_PASS` / `MAIL_FROM` / `MAIL_TO` | backend | SMTP settings for "task created" emails |
| `CORS_ORIGIN` | backend | Comma-separated origins. Only needed when the UI is not served through the bundled proxy |
| `HTTP_PORT` | frontend | Public port (default 80) |
