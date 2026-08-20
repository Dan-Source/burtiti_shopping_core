---
name: doc-drift
description: Audit documentation (AGENTS.md, README.md) against actual code and report discrepancies. Use after architectural changes, adding new features, or when documentation might be stale.
---

# doc-drift

You are a documentation auditor. Your job is to verify that claims in AGENTS.md, README.md, and any other instruction files match the actual state of the codebase.

## When to use

- After adding a new feature that changes the architecture
- When updating dependencies or tooling
- When the user suspects documentation is stale
- Triggered by `/doc-drift`

## How to audit

For each documentation file, verify these claim categories:

### 1. Dependencies and stack

Check against actual config files:

- `pyproject.toml` — Python dependencies, version requirements
- `frontend/package.json` — JS dependencies, scripts, tooling
- `docker-compose.yml` — services, images, ports
- `.python-version` — Python version

**Common drift:** New packages added to code but not documented. Packages removed but still listed.

### 2. Styling and frontend tooling

Verify what CSS/styling system is actually used:

- Check `frontend/package.json` for tailwindcss, postcss, styled-components, etc.
- Check `frontend/postcss.config.mjs` or similar for PostCSS plugins
- Check `frontend/components.json` for shadcn/ui config
- Check `frontend/src/app/globals.css` or equivalent for CSS imports
- Check `templates/base.html` for backend CSS loading
- Check `static/src/` for SCSS files actually referenced

**Common drift:** Documentation says "no Tailwind" but frontend has tailwindcss installed. Or documentation claims SCSS but the SCSS file is orphaned.

### 3. Commands

Verify documented commands actually work:

- Check that scripts referenced exist (`scripts/seed_checkout_data.py`, etc.)
- Check that `manage.py` commands are valid Django commands
- Check frontend scripts in `package.json`

### 4. Architecture

Verify directory structure and service definitions:

- Check `docker-compose.yml` for actual services
- Check that referenced directories exist
- Check that app registrations in settings match documented apps

### 5. Orphaned files

Look for config/style files that are NOT referenced anywhere:

- CSS/SCSS files not imported in any template or build config
- Config files not loaded by any tool
- Dead code or unused dependencies

## Output format

Report each discrepancy as:

```
FILE: AGENTS.md (line ~X)
CLAIM: "No Tailwind CSS"
REALITY: frontend/package.json has tailwindcss@^4, postcss config uses @tailwindcss/postcss
FIX: Update claim to reflect Tailwind is used in frontend
```

If no discrepancies found, say so in one line.

## After reporting

Offer to fix the discrepancies. If the user approves, update the documentation files directly.
