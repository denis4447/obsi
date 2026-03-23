# Release Checklist

## Before Release

- [ ] Run `npm run verify`
- [ ] Run `npm run prepare-dist`
- [ ] Run `cargo test` inside `src-tauri`
- [ ] Run `cargo build` inside `src-tauri`
- [ ] Launch `src-tauri/target/debug/obsi.exe`
- [ ] Verify vault open, note create, note edit, and note rename flows
- [ ] Update `CHANGELOG.md`
- [ ] Confirm `README.md` matches the current feature set

## GitHub Release

- [ ] Create a version tag
- [ ] Publish release notes
- [ ] Attach screenshots if available
- [ ] Upload packaged binaries once release bundling is added
