# Task Manager

A full-stack task management application with JWT-authenticated REST API, built with **Django REST Framework** and a lightweight **vanilla JS** frontend, containerized with **Docker** and deployed via a **self-hosted CI/CD pipeline** (GitHub Actions).

![Python](https://img.shields.io/badge/Python-3.12-blue)
![Django](https://img.shields.io/badge/Django-6.0-092E20?logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/DRF-3.17-red)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-reverse--proxy-009639?logo=nginx&logoColor=white)

## Live Demo

The application is deployed on a VPS and reachable at:

**https://task-manager.cytr.us/**

Test account:

| Username | Password      |
|----------|---------------|
| `tester` | `Tester1234!` |

Or fetch a JWT pair directly from the API:

```bash
curl -s -X POST -H "Content-Type: application/json" \
  -d '{"username":"tester","password":"Tester1234!"}' \
  https://task-manager.cytr.us/api/token/
```

## Overview

Task Manager lets an authenticated user create, list, update and delete their own tasks. Each user only ever sees and manages their own data — authorization is enforced both by scoping querysets to `request.user` and by an object-level permission check (`IsOwner`).

## Features

- **JWT authentication** (access + refresh tokens) via `djangorestframework-simplejwt`
- **Per-user task isolation** — ownership enforced at the queryset and object-permission level
- **CRUD REST API** for tasks (create, list, update, mark done, delete)
- **Static frontend** (HTML/CSS/JS) served by Nginx, calling the API directly
- **Nginx reverse proxy** routing `/api/`, `/admin/` and static assets to the Django backend
- **Dockerized** — `docker compose up` brings up the full stack (backend + Nginx) in one command
- **Automated deployment** — pushes to `main` are picked up by a self-hosted GitHub Actions runner, which pulls the latest code, rebuilds containers, runs migrations and collects static files
- **Deployed version check endpoint** (`GET /api/info/`) to verify which build is live after a deploy

## Tech Stack

| Layer          | Technology                                  |
|----------------|----------------------------------------------|
| Backend        | Django 6, Django REST Framework, SimpleJWT   |
| Frontend       | HTML5, CSS3, vanilla JavaScript              |
| Web server     | Gunicorn (WSGI) + Nginx (reverse proxy)      |
| Database       | SQLite (default, swappable via Django ORM)   |
| Infrastructure | Docker, Docker Compose                       |
| CI/CD          | GitHub Actions (self-hosted runner)          |
| Hosting        | Mikrus VPS                                   |

## Architecture

```
Browser
   │
   ▼
 Nginx (port 80/20108)
   ├── /            → static frontend (frontend/)
   ├── /api/*       → proxy → Django (Gunicorn, :8000)
   ├── /admin/*     → proxy → Django (Gunicorn, :8000)
   └── /static/*    → Django static files (collected volume)
```

## API Endpoints

| Method | Endpoint             | Auth required | Description                     |
|--------|-----------------------|:--------------:|----------------------------------|
| POST   | `/api/token/`          | No             | Obtain JWT access & refresh token |
| POST   | `/api/token/refresh/`  | No             | Refresh an access token          |
| GET    | `/api/info/`           | No             | App version & author info        |
| GET    | `/api/tasks/`          | Yes            | List the authenticated user's tasks |
| POST   | `/api/tasks/`          | Yes            | Create a new task                |
| GET    | `/api/tasks/{id}/`     | Yes            | Retrieve a single task           |
| PATCH  | `/api/tasks/{id}/`     | Yes            | Update a task (e.g. mark as done) |
| DELETE | `/api/tasks/{id}/`     | Yes            | Delete a task                    |

Authenticated requests must include `Authorization: Bearer <ACCESS_TOKEN>`.

## Getting Started

### Option A — Docker (recommended)

```bash
git clone https://github.com/Pawel-Truszkowski/task-api-manager.git
cd task-manager
cp .env.example .env   # fill in SECRET_KEY, DEBUG, ALLOWED_HOSTS
docker compose up --build
```

The app will be available at `http://localhost/` (or the port configured in `docker-compose.yml`).

### Option B — Manual (backend only)

```bash
python -m venv venv && source venv/bin/activate
pip install -r backend/requirements.txt
cd backend
python manage.py migrate
python manage.py createsuperuser   # optional
python manage.py runserver
```

> Migration files are committed to the repo, so `migrate` alone is enough for a fresh setup. If you change `api/models.py`, generate a new migration first: `python manage.py makemigrations api`.

The frontend (`frontend/index.html`) can be opened directly in a browser, or served statically:

```bash
cd frontend
python -m http.server
```

## Environment Variables

| Variable        | Description                                  | Example                          |
|------------------|-----------------------------------------------|-----------------------------------|
| `SECRET_KEY`     | Django cryptographic signing key              | generate with `python -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DEBUG`          | Enable/disable debug mode                     | `False`                          |
| `ALLOWED_HOSTS`  | Comma-separated list of allowed hostnames     | `localhost,127.0.0.1`            |

## CI/CD

Every push to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs on a self-hosted GitHub Actions runner installed on the production VPS:

1. Checks out the latest code
2. Pulls the latest changes on the server
3. Rebuilds and restarts the Docker containers
4. Runs database migrations
5. Collects static files

After a deploy, `GET /api/info/` can be used to confirm the live version matches [`VERSION`](VERSION).

## Project Structure

```
task-manager/
├── backend/          # Django project (config) + api app
│   ├── api/          # models, views, serializers, permissions
│   └── config/        # settings, urls, wsgi/asgi
├── frontend/          # static HTML/CSS/JS client
├── nginx/             # reverse proxy configuration
├── docker-compose.yml
└── .github/workflows/ # CI/CD pipeline
```

## Author

**Paweł Truszkowski**
