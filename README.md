# ParleFrench

**AI French speaking, vocabulary & exam coach for TEF Canada, TCF Canada, and DELF.**

- **Website:** [https://parlefrench.amansinghal.life](https://parlefrench.amansinghal.life)
- **Web App:** [https://parlefrench.amansinghal.life/app/](https://parlefrench.amansinghal.life/app/)
- **Releases & Downloads:** [GitHub Releases](https://github.com/TROCK3338/parlefrench/releases)

---

## Architecture

This monorepo powers the ParleFrench Desktop app, Mobile apps (iOS & Android), Web SPA, and Marketing Website:

| Path | Description |
| --- | --- |
| `parle/` | Core ParleFrench application built with React, TypeScript, Vite, Electron (macOS / Windows / Linux), and Capacitor (iOS / Android). |
| `parle/electron/` | Electron main process, preload bridge, and GitHub Releases auto-updater (`updater.ts`). |
| `parle/build/` | Application icons (`icon.svg`, `icon.png`, `icon.icns`) used by `electron-builder`. |
| `parle/electron-builder.yml` | Packaging & GitHub release publishing configuration (`life.amansinghal.parlefrench`). |
| `website/` | Landing & download website for `parlefrench.amansinghal.life`. |
| `amplify.yml` | AWS Amplify build pipeline (builds `website/` and embeds the `parle/` web app at `/app/`). |
| `AMPLIFY_DEPLOY.md` | Step-by-step AWS Amplify deployment & custom domain guide for `parlefrench.amansinghal.life`. |
| `.github/workflows/release.yml` | Multi-platform CI workflow that builds and publishes installers to GitHub Releases on `v*` tags. |

---

## Local Development

### Desktop App (Electron)
```bash
cd parle
npm install
npm run dev
```

### Web App (Browser SPA)
```bash
cd parle
npm run dev:web
```

### Mobile Apps (Capacitor iOS / Android)
```bash
cd parle
npm run mobile:ios      # builds web bundle, syncs Capacitor, opens Xcode
npm run mobile:android  # builds web bundle, syncs Capacitor, opens Android Studio
```

### Marketing Website
```bash
cd website
npm install
npm run dev
```

---

## Building & Publishing Releases

### Local macOS Installer (`.dmg`, `.zip`, `latest-mac.yml`)
```bash
cd parle
npm run dist:mac
```
Artifacts are written to `parle/dist/`.

### Automated Multi-Platform Releases (macOS, Windows, Linux)
Push a semver tag matching `v*` (e.g., `v1.0.1`) to trigger `.github/workflows/release.yml`:
```bash
git tag v1.0.1
git push origin v1.0.1
```
GitHub Actions builds installers for macOS (`dmg` + `zip`), Windows (`nsis`), and Linux (`AppImage`) along with `latest*.yml` update manifests and publishes them to [GitHub Releases](https://github.com/TROCK3338/parlefrench/releases).

---

## In-App Auto-Updates

The desktop app uses `electron-updater` configured against `TROCK3338/parlefrench` GitHub Releases:

- macOS builds include both `.dmg` (for manual installation) and `.zip` + `latest-mac.yml` (required by `electron-updater`).
- Users can check for updates from **Settings → Updates** or via the in-app update banner.
- For unsigned macOS builds, the updater gracefully links directly to the GitHub Release download page if signature verification prevents automatic in-place replacement.

---

## AWS Amplify Deployment

`amplify.yml` builds the landing page in `website/` and bundles the ParleFrench web app (`parle/dist-web`) under `/app/`, serving both from `https://parlefrench.amansinghal.life`.

See [AMPLIFY_DEPLOY.md](./AMPLIFY_DEPLOY.md) for full Amplify setup and DNS instructions.
