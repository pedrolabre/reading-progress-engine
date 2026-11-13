<div align="right">
  🇧🇷 <b>Português</b> &nbsp;•&nbsp; <a href="./README.en.md">🇺🇸 English</a>
</div>

<div align="center">

![Reading Progress Engine Banner](./assets/banner-animated.svg)

</div>

<div align="center">

![Typing SVG](https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&duration=3000&pause=1000&color=4B9ED9&center=true&vCenter=true&width=750&lines=O+seu+hist%C3%B3rico+de+leitura+pertence+a+voc%C3%AA;Armazenado+completamente+como+dados+estruturados;Sem+banco+de+dados%2C+sem+contas%2C+sem+APIs+obrigat%C3%B3rias;Apenas+dados+estruturados%2C+versionados+pelo+Git)

</div>

<div align="center">

[![JSON](https://img.shields.io/badge/JSON-Data-4B9ED9?style=for-the-badge&logo=json&logoColor=white)](#-como-funciona)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#-como-funciona)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](#-como-funciona)
[![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub%20Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white)](#-deploy-estático)

</div>

---

**Reading Progress Engine** não é um app de leitura. Não é uma rede social. Não é um gamificador.
É um **sistema de dados estruturados** para transformar o hábito de leitura em um histórico pesquisável, versionável e pessoal — armazenado inteiramente como arquivos JSON em um repositório GitHub que **você** controla.
Sem banco de dados. Sem contas. Sem APIs obrigatórias. Apenas dados estruturados, versionados pelo Git.

<div align="center">

<table>
  <tr>
    <td align="center" valign="middle" width="80">
      <img src="./assets/logo.svg" alt="Reading Progress Engine Icon" width="60" height="60">
    </td>
    <td>
      <strong>Reading Progress Engine</strong><br/>
      <small>Sistema de registro de leitura baseado em arquivos JSON sob seu controle total.</small><br/>
      <a href="https://pedrolabre.github.io/reading-progress-engine" target="_blank">
        <img src="https://img.shields.io/badge/Acessar%20Deploy-4B9ED9?style=for-the-badge&logo=github&logoColor=white" alt="Acessar Deploy" height="20">
      </a>
    </td>
  </tr>
</table>

</div>

---

## 📌 Índice Geral

1. [🎯 Por que existe?](#-por-que-existe)
2. [⚙️ Como funciona?](#-como-funciona)
3. [▶️ Como rodar](#-como-rodar)
4. [📁 Estrutura do Projeto](#-estrutura-do-projeto)
5. [🚀 Deploy estático](#-deploy-estático)
6. [🧠 Decisões de design](#-decisões-de-design)
7. [✅ Status](#-status)

---

## 🎯 Por que existe?

Esse projeto nasceu de uma necessidade pessoal: **a preocupação em registrar**.

Não é "eu quero ler mais". Não é "eu quero acompanhar streaks". É: *"eu quero uma forma confiável e organizada de documentar minha evolução de leitura ao longo do tempo."*

A ideia começou com um cenário simples:

> *Eu tenho um livro de 700 páginas. Já li 200. O capítulo começa na página 203. Quero registrar meu progresso — não só quantas páginas li, mas a minha evolução pelo livro, capítulo por capítulo, sessão por sessão.*

A partir disso, uma visão mais ampla surgiu:

- **O que o site já responde hoje:** explorar o acervo por categoria, gênero, status (*em leitura*, *pausado*, *concluído*, etc.), autor (incluindo livros com múltiplos autores e normalização de caixa/acentos), **ano de publicação**, **ano de leitura** e tags; ordenar em português; ver a linha do tempo de sessões de cada livro com detecção de divergência entre sessões e `currentPage`; e gerar JSONs prontos para commit (incluindo sugestão automática do JSON atualizado do livro ao registrar uma sessão).
- **O que o modelo de dados já suporta via `jq` e entra na etapa futura `/stats`:** agregações temporais detalhadas como *"quantas páginas li em março"*, rankings de *"autores mais lidos"* e painéis consolidados de *"séries concluídas"* (veja as receitas de consulta em `docs/SPEC.md`).
- E tudo isso **sem banco de dados** — apenas lendo arquivos JSON versionados no Git.

É isso que o Reading Progress Engine é.

---

## ⚙️ Como funciona?

### 🧱 Camada de dados

Os dados de leitura são organizados como arquivos JSON dentro do repositório:

| Conceito | Descrição |
|---|---|
| **Book** | Dados primários em `data/books/`: metadados do livro e snapshot declarado da leitura, incluindo `currentPage`, `status`, `startDate` e `endDate` |
| **Strike** | Dados primários em `data/strikes/{book-slug}/`: uma sessão documentada de leitura, com data, intervalo de páginas, `pagesRead`, capítulo e notas |
| **Category** | Dados primários em `data/categories/`: classificação reutilizável para organizar livros sem duplicar métricas |
| **Library** | Índice derivado em `data/library.json`: visão agregada dos livros, categorias e strikes, regenerável por script e não editada manualmente |

`data/books/`, `data/categories/` e `data/strikes/` são as fontes primárias. `data/library.json` existe para acelerar a leitura da biblioteca, apoiar validações e expor métricas agregadas, mas pode ser apagado e recriado a partir dos dados primários.

`currentPage` é a posição atual declarada no arquivo de Book. Ela pode estar à frente das sessões já documentadas em strikes: um livro pode estar em `currentPage: 209` e ainda ter zero strikes, por exemplo. Já `totalPagesRead`, tanto no índice geral quanto em cada livro agregado da Library, soma apenas páginas documentadas em arquivos de Strike.

<details>
<summary><strong>Exemplo mínimo (campos obrigatórios)</strong></summary>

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
<summary><strong>Exemplo completo (todos os campos)</strong></summary>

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
<summary><strong>Exemplo mínimo de Strike (campos obrigatórios)</strong></summary>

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
<summary><strong>Exemplo completo de Strike (todos os campos)</strong></summary>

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

### 💻 Aplicação web

A aplicação tem dois propósitos:

1. **Geração de dados** — Formulários que produzem arquivos JSON válidos, com o nome correto, caminho e estrutura. Ao registrar um strike para um livro existente, o formulário pré-preenche a página inicial, valida o limite de `totalPages`, sugere a próxima sequência livre na data e exibe também o **JSON atualizado do livro** pronto para copiar ou baixar.
2. **Visualização de dados** — O app lê todos os arquivos JSON do repositório e constrói uma biblioteca visual interativa. Ordenação em `pt-BR`, filtros combinados (incluindo ano de publicação e ano de leitura) e alertas de coerência entre livro e sessões são calculados em tempo de execução e sincronizados com a URL por query params.

### ✍️ O commit é manual

Isso é intencional. A aplicação web **não** faz push no GitHub. Ela gera arquivos. Você faz o commit. Isso mantém o fluxo simples, transparente e sob seu controle.

---

## ▶️ Como rodar

**Pré-requisito:** Node.js `>= 20.19.0`.

```bash
# 1. Instalar dependências e abrir a aplicação web localmente
cd web
npm ci
npm run dev
```

```bash
# 2. Validar schemas, regras entre arquivos e índice (na raiz do repositório)
node scripts/validate.js --check-library

# 3. Regenerar o índice determinístico data/library.json
node scripts/generate-library.js

# 4. Rodar a bateria de 20 testes de regressão (sem dependências extras)
node --test tests/regressao.test.mjs
```

```bash
# 5. Rodar lint e build de produção da aplicação web
cd web
npm run lint
npm run build
```

---

## 📁 Estrutura do Projeto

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

> A estrutura vai crescendo junto com o código. Tudo que for adicionado aparece aqui.

---

## 🚀 Deploy estático

O MVP é publicado como SPA estática no GitHub Pages por GitHub Actions.

- `.github/workflows/validate.yml` valida dados e índice (`--check-library`), audita dependências de produção, executa `npm run lint`, roda os 20 testes de regressão e faz o build em `push` na `main`, `pull_request` e `workflow_call`.
- `.github/workflows/deploy-pages.yml` reutiliza `validate.yml` antes de compilar e publicar no GitHub Pages em `push` na `main` ou acionamento manual.
- O build gera automaticamente `web/dist/404.html` como fallback da SPA para suportar links diretos e recarregamento em rotas como `/book/<slug>` e `/new/strike`.
- O build de Pages usa o base path `/reading-progress-engine/`, compatível com GitHub Pages de projeto.
- O artifact publicado é somente `web/dist`.

Para o deploy rodar no GitHub, configure Pages para usar **GitHub Actions** como fonte de publicação nas configurações do repositório.

---

## 🧠 Decisões de design

Cada escolha técnica nesse projeto é guiada pelo problema, não por tendências:

| Decisão | Justificativa |
|---|---|
| **JSON ao invés de banco de dados** | Arquivos são legíveis por humanos, versionáveis, portáveis e não precisam de infraestrutura |
| **Desenvolvimento schema-first** | O formato dos dados é definido antes de qualquer interface — evita retrabalho |
| **Commits manuais** | Mantém o usuário no controle total; sem mágica, sem surpresas |
| **React + Vite** | Componentização, estado reativo, rotas. O build gera arquivos estáticos que rodam em qualquer lugar |
| **Nenhuma API externa obrigatória** | A funcionalidade principal funciona offline, pra sempre |
| **Ordenação/filtros no app** | Os arquivos de dados ficam limpos e reutilizáveis por qualquer ferramenta |

---

## ✅ Status

MVP pronto para deploy estático: dados, geradores, biblioteca, detalhe,
descoberta automática de JSONs, CI de validação e workflow de GitHub Pages
estão configurados sem backend, banco de dados, login ou API externa obrigatória.

---

<div align="center">
Desenvolvido por <b>Pedro Labre</b>
</div>
