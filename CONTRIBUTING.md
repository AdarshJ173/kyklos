# Contributing to kyklos

First off, thank you for taking the time to contribute! 🎉

This document outlines the guidelines and best practices for contributing to the **kyklos** browser project. Following these instructions helps us review, merge, and ship your changes quickly and safely.

---

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md). Please report any unacceptable behavior to `adarshj173@gmail.com`.

---

## How Can I Contribute?

### 1. Reporting Bugs 🐛
- Search the issue tracker to see if the bug has already been reported.
- If not, open a new issue. Include:
  - A clear and descriptive title.
  - Step-by-step instructions to reproduce the behavior.
  - Your operating system version and Node/NPM version.
  - Relevant logs from `npm run dev` or screenshots.

### 2. Proposing Features 💡
- Open a new issue requesting a feature.
- Explain the **why** behind the feature and how it benefits the Kyklos user experience (e.g. enhancements to gestural controls, radial menu, semantic indexing).
- Describe how it should work or look.

### 3. Submitting Pull Requests 🚀
- **Fork** the repository and create your branch from `main`.
- Use descriptive branch names:
  - `feature/your-feature-name`
  - `bugfix/issue-description`
  - `chore/updating-dependencies`
- Make sure your code passes linting, formatting, and type-checks:
  ```bash
  npm run lint
  npm run format
  npm run typecheck
  ```
- Run a production build to ensure the packaging engine runs smoothly:
  ```bash
  npm run build
  ```
- Write clear, concise commit messages following standard conventions (e.g., `feat: ...`, `fix: ...`, `chore: ...`).

---

## Local Development Setup

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **NPM** (v9 or higher)
- **Python 3** (required for SQLite native build dependencies)
- **C++ Compiler Tools** (e.g. Visual Studio Build Tools on Windows, Xcode on macOS, build-essential on Linux)

### Setup Steps
1. Clone your fork of the repository:
   ```bash
   git clone https://github.com/AdarshJ173/kyklos.git
   cd kyklos
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite dev server and launch the Electron application:
   ```bash
   npm run dev
   ```

---

## Code Style & Architecture Guidelines

- **TypeScript**: Always write strongly typed code. Avoid using `any` unless absolutely necessary (e.g. dynamic runtime window extensions).
- **React Components**: Use functional components with hooks. Prefer pure, standard CSS variables over utility frameworks.
- **Glassmorphic Theme**: Maintain consistency with the glassmorphic design system (`styles/glass.css` and `styles/globals.css`).
- **IPC Safety**: When declaring IPC channels, always use the enum-mapped structure in `src/shared/ipc-contract.ts` and declare your APIs inside `src/preload/index.ts`. Never expose raw `ipcRenderer` or Node modules directly to the renderer context.
- **SQLite Database**: Schema updates must go through migration steps in `src/main/services/db.ts` to prevent data loss on existing local user databases.
