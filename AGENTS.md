# AGENTS.md

## Project

Django Oscar e-commerce backend + Next.js frontend (separate `frontend/` package).

- Backend: Python 3.14, managed with `uv`
- Frontend: Next.js 16, managed with `pnpm`
- Database: PostgreSQL 15, Redis 7

## Styling

Two separate styling systems:

- **Backend (Django Oscar templates):** Bootstrap SCSS via `static/src/bootstrap_theme.scss`. Loaded in `templates/base.html` through `django-compressor`. Run `collectstatic --noinput && compress --force` after changes.
- **Frontend (Next.js):** Tailwind CSS v4 + shadcn/ui components. Config in `frontend/components.json`, entry `frontend/src/app/globals.css`. Uses Radix UI primitives, lucide-react icons, `tailwind-merge`.

**Do not edit `static/src/input.css` or `static/src/output.css`** — these are orphaned and unused.

## Commands

```bash
# Dev server
uv run python manage.py runserver

# Tests (all)
uv run python manage.py test

# Tests (single module)
uv run python manage.py test shop.store.tests

# Seed test data (users, products, categories)
uv run python scripts/seed_checkout_data.py --users 3 --password 'Teste@123'

# Static files after SCSS changes (backend only)
uv run python manage.py collectstatic --noinput
uv run python manage.py compress --force

# Check template overrides
uv run python check_templates.py
```

## Architecture

- `core/settings/` — split into base.py, development.py, production.py, test.py
- `shop/` — Django apps: `store/`, `order/`, `tests/`
- `api/` — REST endpoints: `basket/`, `checkout/`, `products/`, `user/`
- `frontend/` — standalone Next.js app (pnpm, separate Dockerfile, Tailwind v4 + shadcn/ui)

Docker services: `db` (postgres), `redis`, `web`, `worker` (celery), `beat` (celery-beat), `frontend`

## Gotchas

- Template overrides must be in the correct Oscar namespace — use `check_templates.py` to verify
- Stale static cache: if styles look off, run `collectstatic --noinput` then `compress --force`
- Whoosh search index lock files can block startup after crash — delete from `whoosh_index/` when safe
- Python version mismatch: project requires 3.14+, Dockerfile uses 3.11 for build compatibility
- Frontend and backend have separate styling systems — don't mix them up
