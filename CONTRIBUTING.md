# Contributing

Thanks for your interest in improving Obsi.

## Setup

1. Install Node.js 24+.
2. Install the Rust toolchain.
3. Install Visual Studio Build Tools with the C++ desktop workload and Windows SDK.
4. Run `npm run prepare-dist`.
5. Build the desktop application from `src-tauri/` with `cargo build`.

## Development Guidelines

- Keep the app local-first.
- Prefer simple, maintainable code over unnecessary abstractions.
- Preserve the current product direction unless a redesign is intentional.
- Verify both the frontend flow and the Tauri build when changing core behavior.

## Pull Requests

- Keep changes scoped and clear.
- Describe user-facing impact.
- Update `README.md` if setup or features change.
- Update `CHANGELOG.md` for notable project changes.
