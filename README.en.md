<div align="right">
  <a href="./README.md">🇧🇷 Português</a> &nbsp;•&nbsp; 🇺🇸 <b>English</b>
</div>

<div align="center">

![Reading Progress Engine Banner](./assets/banner-animated-en.svg)

</div>

<div align="center">

![Typing SVG](https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&duration=3000&pause=1000&color=4B9ED9&center=true&vCenter=true&width=750&lines=Your+reading+history+belongs+to+you;Stored+completely+as+structured+data;No+databases%2C+no+accounts%2C+no+mandatory+APIs;Only+structured+data%2C+versioned+by+Git)

</div>

<div align="center">

[![JSON](https://img.shields.io/badge/JSON-Data-4B9ED9?style=for-the-badge&logo=json&logoColor=white)](#-how-does-it-work)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#-how-does-it-work)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](#-how-does-it-work)
[![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub%20Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white)](#-static-deploy)

</div>

---

**Reading Progress Engine** is not a reading app. It's not a social network. It's not a gamifier.
It is a **structured data system** to transform your reading habit into a searchable, versionable, and personal history — stored entirely as JSON files in a GitHub repository that **you** control.
No database. No accounts. No mandatory APIs. Just structured data, versioned by Git.

<div align="center">

<table>
  <tr>
    <td align="center" valign="middle" width="80">
      <img src="./assets/logo.svg" alt="Reading Progress Engine Icon" width="60" height="60">
    </td>
    <td>
      <strong>Reading Progress Engine</strong><br/>
      <small>Reading tracking system based on JSON files under your total control.</small><br/>
      <a href="https://pedrolabre.github.io/reading-progress-engine" target="_blank">
        <img src="https://img.shields.io/badge/Access%20Deploy-4B9ED9?style=for-the-badge&logo=github&logoColor=white" alt="Access Deploy" height="20">
      </a>
    </td>
  </tr>
</table>

</div>

---

## 📌 Table of Contents

1. [🎯 Why does it exist?](#-why-does-it-exist)
2. [⚙️ How does it work?](#-how-does-it-work)
3. [▶️ How to run](#-how-to-run)
4. [📁 Project Structure](#-project-structure)
5. [🚀 Static Deploy](#-static-deploy)
6. [🧠 Design Decisions](#-design-decisions)
7. [✅ Status](#-status)

---

## 🎯 Why does it exist?

This project was born out of a personal need: **the concern for recording**.

It's not "I want to read more". It's not "I want to track streaks". It is: *"I want a reliable and organized way to document my reading evolution over time."*

The idea started with a simple scenario:

> *I have a 700-page book. I've read 200. The chapter starts on page 203. I want to record my progress — not just how many pages I read, but my evolution through the book, chapter by chapter, session by session.*

From this, a broader vision emerged:

- **What the web app already answers today:** explore your catalog by category, genre, status (*reading*, *paused*, *completed*, etc.), author (including multi-author books and case/accent normalization), **publication year**, **reading year**, and tags; sort in Portuguese locale order; inspect each book's session timeline with divergence alerts when sessions go past `currentPage`; and generate commit-ready JSON files (including an automatic updated Book JSON suggestion when logging a session).
- **What the data model already supports via `jq` and is planned for `/stats`:** detailed period aggregations such as *"how many pages I read in March"*, *"most read authors"* rankings, and *"completed series"* summaries (see query recipes in `docs/SPEC.md`).
- And all this **without a database** — just by reading Git-versioned JSON files.

That is what the Reading Progress Engine is.

---

## ⚙️ How does it work?

### 🧱 Data layer

Reading data is organized as JSON files within the repository:

| Concept | Description |
|---|---|
| **Book** | Primary data in `data/books/`: book metadata and the declared reading snapshot, including `currentPage`, `status`, `startDate`, and `endDate` |
| **Strike** | Primary data in `data/strikes/{book-slug}/`: a documented reading session, with date, page range, `pagesRead`, chapter, and notes |
| **Category** | Primary data in `data/categories/`: reusable classification to organize books without duplicating metrics |
| **Library** | Derived index in `data/library.json`: aggregated view of books, categories, and strikes, regenerable by script and not edited manually |

`data/books/`, `data/categories/`, and `data/strikes/` are the primary sources. `data/library.json` exists to make the library easier to load, support validation, and expose aggregated metrics, but it can be deleted and recreated from the primary data.

`currentPage` is the current position declared in the Book file. It may be ahead of the sessions already documented as strikes: a book can be at `currentPage: 209` and still have zero strikes, for example. `totalPagesRead`, both in the top-level Library index and in each aggregated book, only sums pages documented in Strike files.

<details>
<summary><strong>Minimal example (required fields)</strong></summary>

```json
{
  "title": "Dune",
  "author": "Frank Herbert",
  "totalPages": 412,
  "currentPage": 0,
  "status": "to-read",
  "category": "science-fiction"
}
```

</details>

<details>
<summary><strong>Full example (all fields)</strong></summary>

```json
{
  "title": "The Way of Kings",
  "author": "Brandon Sanderson",
  "totalPages": 1007,
  "currentPage": 203,
  "status": "reading",
  "category": "fantasy",
  "genres": ["epic-fantasy", "fiction"],
  "language": "en",
  "startDate": "2026-02-10",
  "endDate": null,
  "isbn": "978-0-7653-2635-5",
  "publisher": "Tor Books",
  "year": 2010,
  "notes": "Comecei nas férias. Capítulo 1 começa na página 1, Parte 2 na página 203.",
  "tags": ["favorites", "series-cosmere"],
  "coverUrl": null
}
```

</details>

<details>
<summary><strong>Minimal Strike example (required fields)</strong></summary>

```json
{
  "book": "dune",
  "date": "2026-03-16",
  "startPage": 100,
  "endPage": 120,
  "pagesRead": 20
}
```

</details>

<details>
<summary><strong>Full Strike example (all fields)</strong></summary>

```json
{
  "book": "the-way-of-kings",
  "date": "2026-03-15",
  "startPage": 203,
  "endPage": 245,
  "pagesRead": 42,
  "chapter": "Chapter 12 - Unity",
  "duration": 65,
  "notes": "Capítulo intenso. A visão do Dalinar foi inesperada."
}
```

</details>

### 💻 Web application

The application serves two purposes:

1. **Data generation** — Forms that produce valid JSON files, with the correct name, path, and structure. When logging a strike for an existing book, the form pre-fills `startPage`, validates `endPage <= totalPages`, suggests the next free same-day sequence, and generates an **updated Book JSON** ready to copy or download.
2. **Data visualization** — The app reads all JSON files from the repository and builds an interactive visual library. Locale-aware sorting, combined filters (including publication year and reading year), and book-vs-session coherence alerts are computed at runtime and synced with the URL through query params.

### ✍️ The commit is manual

This is intentional. The web application **does not** push to GitHub. It generates files. You make the commit. This keeps the flow simple, transparent, and under your control.

---

## ▶️ How to run

**Requirement:** Node.js `>= 20.19.0`.

```bash
# 1. Install dependencies and start the web app locally
cd web
npm ci
npm run dev
```

```bash
# 2. Validate schemas, cross-file rules, and library index freshness (repo root)
node scripts/validate.js --check-library

# 3. Regenerate the deterministic data/library.json index
node scripts/generate-library.js

# 4. Run the 20-test regression suite (zero extra dependencies)
node --test tests/regressao.test.mjs
```

```bash
# 5. Run ESLint and build the production bundle
cd web
npm run lint
npm run build
```

---

## 📁 Project Structure

```text
reading-progress-engine/
|-- .github/
|   |-- dependabot.yml
|   `-- workflows/
|       |-- deploy-pages.yml
|       `-- validate.yml
|-- README.md
|-- data/
|   |-- books/
|   |-- categories/
|   |-- strikes/
|   `-- library.json
|-- examples/
|-- schemas/
|-- scripts/
|-- tests/
|   `-- regressao.test.mjs
`-- web/
    |-- eslint.config.js
    |-- index.html
    |-- package.json
    |-- package-lock.json
    |-- public/
    |   `-- favicon.svg
    |-- vite.config.js
    `-- src/
        |-- App.jsx
        |-- components/
        |   |-- BookCard.jsx
        |   |-- BookDetail.jsx
        |   |-- BookTimeline.jsx
        |   |-- CopyButton.jsx
        |   |-- DownloadButton.jsx
        |   |-- FileInfo.jsx
        |   |-- JsonPreview.jsx
        |   |-- LibraryFilterControls.jsx
        |   |-- LibraryGrid.jsx
        |   |-- LibrarySortControls.jsx
        |   `-- ReferenceModeControl.jsx
        |-- pages/
        |   |-- BookDetailPage.jsx
        |   |-- BookFormPage.jsx
        |   |-- CategoryFormPage.jsx
        |   `-- StrikeFormPage.jsx
        |-- styles/
        `-- utils/
            |-- bookDetail.js
            |-- bookForm.js
            |-- categoryForm.js
            |-- clipboard.js
            |-- compareText.js
            |-- download.js
            |-- filePaths.js
            |-- jsonGenerator.js
            |-- libraryDiscovery.js
            |-- libraryFilters.js
            |-- libraryLoader.js
            |-- libraryMetrics.js
            |-- libraryNormalization.js
            |-- librarySorting.js
            |-- libraryUrlState.js
            |-- slugify.js
            `-- strikeForm.js
```

> The structure grows along with the code. Everything that is added appears here.

---

## 🚀 Static Deploy

The MVP is published as a static SPA on GitHub Pages via GitHub Actions.

- `.github/workflows/validate.yml` validates data and index freshness (`--check-library`), audits production dependencies, runs `npm run lint`, executes all 20 regression tests, and builds `web/` on `push` to `main`, `pull_request`, and `workflow_call`.
- `.github/workflows/deploy-pages.yml` reuses `validate.yml` before building and deploying to GitHub Pages on `push` to `main` or manual dispatch.
- The build automatically generates `web/dist/404.html` as an SPA fallback so direct links and reloads on routes like `/book/<slug>` and `/new/strike` work on static hosting.
- The Pages build uses the base path `/reading-progress-engine/`, compatible with project GitHub Pages.
- The published artifact is only `web/dist`.

For the deploy to run on GitHub, configure Pages to use **GitHub Actions** as the publishing source in the repository settings.

---

## 🧠 Design Decisions

Every technical choice in this project is guided by the problem, not by trends:

| Decision | Justification |
|---|---|
| **JSON instead of database** | Files are human-readable, versionable, portable, and require no infrastructure |
| **Schema-first development** | The data format is defined before any interface — avoids rework |
| **Manual commits** | Keeps the user in total control; no magic, no surprises |
| **React + Vite** | Componentization, reactive state, routing. The build generates static files that run anywhere |
| **No mandatory external API** | Core functionality works offline, forever |
| **Sorting/filters in the app** | Data files remain clean and reusable by any tool |

---

## ✅ Status

MVP ready for static deploy: data, generators, library, detail, automatic JSON discovery, validation CI, and GitHub Pages workflow are configured without a backend, database, login, or mandatory external API.

---

<div align="center">
Developed by <b>Pedro Labre</b>
</div>
