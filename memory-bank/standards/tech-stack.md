# Tech Stack

## Overview

WeighingMS is a full-stack web app: a React operator HMI plus in-repo Node.js/Express Dummy APIs that stand in for OrgaTEX, weighing scales, scanner, and printer. The stack is optimized for local lab demonstration (`npm run dev`) with clear adapter boundaries so Dummy APIs can be replaced later.

## Languages

TypeScript (strict) for both UI and Dummy API server.

Rationale: Shared language across the monorepo, type-safe contracts between UI and APIs, strong Vitest/Playwright tooling.

## Framework

**Frontend**
- React 18
- Vite
- Zustand for client state
- CSS Modules + CSS custom properties sourced from the mockup `--hmi*` tokens (`docs/customize-weighing-station.html`)

**Backend (same repo)**
- Node.js + Express Dummy APIs for:
  - OrgaTEX
  - Scale
  - Scanner
  - Printer
- Vite dev proxy: browser calls `/api` → Express
- `npm run dev` runs UI + Dummy APIs together via `concurrently`

**Integration style**
- Adapter interfaces for OrgaTEX, scale, scanner, and printer (Dummy implementations now; swappable later)
- Live scale weight via simple HTTP polling (not WebSockets for V1 lab)
- Scale thresholds and tolerances come from config or Dummy OrgaTEX data — never hard-coded in UI components

## Authentication

TBD for production identity providers. Lab/V1 may use a simple local operator session (badge/PIN style) consistent with the product brief; no external IdP required for Dummy APIs.

## Infrastructure & Deployment

Local development first: Vite + Express on the workstation. No cloud target locked for project-init. Containerization/CI left TBD until Operations.

## Package Manager

npm (scripts use `npm run dev`).

## Decision Relationships

- Vite proxy + Express Dummy APIs keep the UI on a single origin (`/api`) during development.
- Zustand pairs with polling-based scale updates without introducing a heavier data library.
- CSS Modules + `--hmi` tokens keep the HMI look aligned with the supplied mockup.
- Adapter interfaces isolate Dummy OrgaTEX/scale/scanner/printer so Construction can swap implementations without rewriting UI flows.
- Thresholds/tolerances in Dummy OrgaTEX or shared config prevent UI hard-coding and keep business rules testable on the API side.
