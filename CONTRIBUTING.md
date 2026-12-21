# Contributing Guide

Thank you for your interest in contributing to this project! 🎉
We welcome contributions from everyone—whether you're fixing bugs, improving documentation, or adding new features.

---

## 📌 Getting Started

### 1. Fork the Repository

* Click the **Fork** button at the top right of this repository.
* This creates a copy of the project under your GitHub account.

### 2. Clone Your Fork

```bash
git clone https://github.com/BeyteFlow/errlens
cd errlens
```

### 3. Set Up the Project

**Prerequisites:** Node.js **v22.18.0 or higher** is required (see `engines` in `package.json`). No Docker, database, or `.env` file is needed.

```bash
# Install dependencies from the lockfile
npm ci

# Verify the CLI works locally
node bin/index.ts --version

# Type-check and run the test suite
npm run typecheck
npm test
```

> **Note:** There is no dev server to start — ErrLens is a CLI tool. Node 22.18+ runs the TypeScript source directly; `npm run build` compiles the package to `dist/`.

---

## 🌱 Creating a Branch

Always create a new branch before making changes:

```bash
git checkout -b feature/your-feature-name
```

Branch naming conventions:

* `feature/...` for new features
* `fix/...` for bug fixes
* `docs/...` for documentation updates

---

## ✏️ Making Changes

* Keep your changes small and focused.
* Write clear and meaningful [Conventional Commit](https://www.conventionalcommits.org/) messages so automated releases can calculate the correct version bump.

Examples:

```bash
git commit -m "fix: handle null error messages"
git commit -m "feat: add support for another runtime error"
```

Use `fix:` for backward-compatible bug fixes (patch), `feat:` for backward-compatible features (minor), and include `BREAKING CHANGE:` in the commit body for incompatible changes (major).

---

## 🎯 Coding Standards

Please follow these general guidelines:

* Write clean and readable code
* Use meaningful variable and function names
* Follow consistent formatting
* Add comments where necessary
* Keep functions small and modular

### Best Practices

* Avoid code duplication
* Write reusable components/functions
* Handle errors gracefully
* Ensure your code does not break existing functionality

---

## ✅ Testing

Before submitting your changes:

* Run existing tests (if available)
* Add new tests for new features (if applicable)
* Make sure everything works as expected

---

## 📤 Submitting a Pull Request

### 1. Push Your Changes

```bash
git push origin feature/your-feature-name
```

### 2. Open a Pull Request

* Go to your fork on GitHub
* Click **Compare & Pull Request**
* Provide a clear description of your changes

### 3. Pull Request Guidelines

* Describe what you changed and why
* Reference related issues (if any)
* Keep PRs focused and concise

---

## 🚀 Releases

Releases are managed automatically with Release Please. Conventional commits merged to `main` produce a release pull request with the SemVer version bump and generated `CHANGELOG.md`. After a maintainer merges that release PR, the workflow first runs typecheck, tests, build, and the npm audit on `main`; Release Please then creates the GitHub release, and the workflow checks out and repeats those checks against the exact release tag before publishing to npm. A failed tag check can leave a GitHub release without an npm package; fix the source and make a new release rather than moving or editing the tag. Do not edit package versions or push release tags manually.

If npm publication fails after tag checks pass, rerun the `Release` workflow with **Actions → Run workflow**, providing the existing release tag (for example `v1.2.0`). The workflow verifies the tag, repeats all checks, and skips publication if that version is already on npm. If the retry is older than the highest published version, it uses a `maint-<major>.<minor>` dist-tag so `latest` is not moved backward.

---

## 🐛 Reporting Issues

When creating an issue, please include:

* A clear and descriptive title
* Steps to reproduce the issue
* Expected vs actual behavior
* Screenshots (if applicable)

---

## 🔄 Contribution Workflow

1. Fork the repository
2. Clone your fork
3. Create a new branch
4. Make your changes
5. Commit and push
6. Submit a Pull Request
7. Address review feedback (if any)

---

## 📜 Project-Specific Rules

* Do not commit sensitive information (API keys, passwords, etc.)
* Keep dependencies minimal and necessary
* Update documentation when needed
* Follow existing project structure and patterns

---

## 🙌 Thank You!

Your contributions help improve this project for everyone.
We appreciate your time and effort! 🚀
