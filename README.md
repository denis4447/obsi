# Obsi

Obsi is a local-first desktop knowledge workspace built with TypeScript, Rust, and Tauri. It is designed around fast markdown writing, wiki-style note linking, local vault ownership, and a polished interface with a stronger visual identity than a typical note app.

![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-Desktop%20Shell-24C8DB?style=for-the-badge&logo=tauri&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-Backend-000000?style=for-the-badge&logo=rust&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-E9B44C?style=for-the-badge)

## Overview

Obsi is a desktop note-taking application that combines a TypeScript frontend with a Rust/Tauri backend. The current version is intentionally local-first:

- notes stay on the device
- vaults are opened from the local filesystem
- there is no cloud sync dependency

The project was built to demonstrate product thinking across interface design, frontend implementation, and native desktop integration.

## Features

- Markdown note editing
- Live preview pane
- Wiki-style links with `[[Note Name]]`
- Search across titles, tags, and note content
- Graph-style relationship panel for links and backlinks
- Local vault picker via native desktop dialog
- Local-first persistence with browser fallback storage
- Tauri backend for reading and writing markdown files
- Keyboard shortcuts for creating and saving notes
- Responsive interface for desktop and smaller screens

## Screenshots

Add screenshots after publishing:

```text
/screenshots/obsi-home.png
/screenshots/obsi-editor.png
/screenshots/obsi-vault.png
```

## Portfolio Page

A bilingual portfolio / roadmap page is included in the repository:

- `portfolio.html`

It defaults to English and includes a Russian language switch.

The repository also includes a GitHub Pages workflow that can publish this page automatically.

## GitHub Pages Showcase

A dedicated single-file showcase page is included for GitHub Pages:

- `docs/index.html`

This page includes:

- a stronger product-focused overview
- embedded interface mockups
- architecture and engineering notes
- interactive repository structure exploration
- testing and production-readiness presentation
- roadmap and portfolio framing

## Tech Stack

### Frontend

- TypeScript
- Vanilla JavaScript runtime bundle
- HTML
- CSS

### Desktop

- Tauri 2
- Rust
- Native Windows build tools

## Project Structure

```text
obsi/
|- app/
|  `- main.js
|- scripts/
|  |- prepare-dist.mjs
|  `- smoke-test.mjs
|- src/
|  |- app.ts
|  |- main.ts
|  `- types.ts
|- src-tauri/
|  |- capabilities/
|  |- icons/
|  |- src/
|  |  `- main.rs
|  |- Cargo.toml
|  `- tauri.conf.json
|- dist/
|- index.html
|- styles.css
|- package.json
|- server.mjs
|- portfolio.html
|- LICENSE
`- README.md
```

## Getting Started

### Prerequisites

- Node.js 24+
- Rust toolchain
- Visual Studio Build Tools with the C++ desktop workload
- Windows SDK

### Frontend Smoke Check

```bash
npm run smoke
```

### Run JS Test Suite

```bash
npm run test
```

### Full Frontend Verification

```bash
npm run verify
```

### Prepare Frontend Assets

```bash
npm run prepare-dist
```

### Run The Local Static Server

```bash
npm run start
```

### Build The Desktop App

From `src-tauri/`:

```bash
cargo build
```

### Run Rust Tests

From `src-tauri/`:

```bash
cargo test
```

## CI / GitHub Setup

The repository is prepared for GitHub with:

- Windows CI workflow for frontend verification and desktop build
- GitHub Pages workflow for `docs/index.html`
- issue templates for bugs and feature requests
- pull request template
- release checklist

Relevant files:

- `.github/workflows/ci.yml`
- `.github/workflows/pages.yml`
- `.github/ISSUE_TEMPLATE/`
- `.github/PULL_REQUEST_TEMPLATE.md`
- `RELEASE_CHECKLIST.md`

The desktop binary will be generated at:

```text
src-tauri/target/debug/obsi.exe
```

## Design Direction

Obsi uses a more editorial and cinematic visual direction rather than a generic productivity dashboard. The UI is built around:

- layered glass-like panels
- warm and cool accent contrast
- dense but readable workspace composition
- a focused editor / preview split
- lightweight graph context for note relationships

## Roadmap

- Tabbed notes
- Command palette
- Richer markdown support
- Tag explorer and backlinks panel
- Plugin system
- Canvas / whiteboard mode
- Optional sync architecture

## Repository Files

- `LICENSE` contains the MIT license
- `CHANGELOG.md` tracks notable project changes
- `CONTRIBUTING.md` documents contribution conventions
- `.editorconfig` defines formatting defaults
- `.gitignore` excludes generated and local environment files
- `.gitattributes` normalizes line endings

## License

This project is licensed under the MIT License. See `LICENSE` for details.
