import React, { useMemo, useState } from 'react';

import CopyButton from '../components/CopyButton.jsx';
import DownloadButton from '../components/DownloadButton.jsx';
import FileInfo from '../components/FileInfo.jsx';
import JsonPreview from '../components/JsonPreview.jsx';
import ReferenceModeControl from '../components/ReferenceModeControl.jsx';
import { LIBRARY_LOAD_STATUS, loadLibraryData } from '../utils/libraryLoader.js';
import {
  createInitialStrikeFormValues,
  createStrikeFormOutput,
  getNextFreeStrikeSequence,
  getSuggestedStartPage,
} from '../utils/strikeForm.js';

const REFERENCE_MODES = {
  EXISTING: 'existing',
  MANUAL: 'manual',
};

function StrikeFormPage() {
  const libraryState = useMemo(() => loadLibraryData(), []);
  const bookOptions = useMemo(() => createBookOptions(libraryState), [libraryState]);
  const booksBySlug = useMemo(() => createBooksBySlug(libraryState), [libraryState]);
  const [values, setValues] = useState(() => createInitialStrikeFormValues());
  const [bookMode, setBookMode] = useState(() =>
    bookOptions.length > 0 ? REFERENCE_MODES.EXISTING : REFERENCE_MODES.MANUAL
  );
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const selectedBook = booksBySlug.get(values.book.trim()) || null;
  const output = useMemo(
    () => createStrikeFormOutput(values, { selectedBook }),
    [values, selectedBook]
  );
  const errorEntries = Object.entries(output.errors);
  const activeBookMode = bookOptions.length > 0 ? bookMode : REFERENCE_MODES.MANUAL;
  const selectedBookValue = bookOptions.some((option) => option.slug === values.book)
    ? values.book
    : '';

  function updateField(field, value) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleBookSelect(nextSlug) {
    const bookRecord = booksBySlug.get(nextSlug.trim()) || null;

    setValues((current) => {
      if (!bookRecord) {
        return {
          ...current,
          book: nextSlug,
        };
      }

      const suggestedStartPage = getSuggestedStartPage(bookRecord);
      const nextSequence = getNextFreeStrikeSequence(bookRecord, current.date);

      return {
        ...current,
        book: nextSlug,
        startPage: suggestedStartPage !== null ? String(suggestedStartPage) : current.startPage,
        sequence: String(nextSequence),
      };
    });
  }

  function handleDateChange(nextDate) {
    setValues((current) => {
      const bookRecord = booksBySlug.get(current.book.trim()) || null;

      if (!bookRecord) {
        return {
          ...current,
          date: nextDate,
        };
      }

      const nextSequence = getNextFreeStrikeSequence(bookRecord, nextDate);

      return {
        ...current,
        date: nextDate,
        sequence: String(nextSequence),
      };
    });
  }

  function touchField(field) {
    setTouched((current) => ({
      ...current,
      [field]: true,
    }));
  }

  function getVisibleError(field) {
    if (field === 'pagesRead') {
      return touched.startPage || touched.endPage || submitted ? output.errors[field] : '';
    }

    return touched[field] || submitted ? output.errors[field] : '';
  }

  function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
  }

  function handleReset() {
    setValues(createInitialStrikeFormValues());
    setBookMode(bookOptions.length > 0 ? REFERENCE_MODES.EXISTING : REFERENCE_MODES.MANUAL);
    setTouched({});
    setSubmitted(false);
  }

  function updateBookMode(mode) {
    setBookMode(mode);
    setValues((current) => ({
      ...current,
      book:
        mode === REFERENCE_MODES.EXISTING &&
        !bookOptions.some((option) => option.slug === current.book)
          ? ''
          : current.book,
    }));
    touchField('book');
  }

  function applySuggestedSequence() {
    updateField('sequence', String(output.nextFreeSequence));
    touchField('sequence');
  }

  return (
    <section className="page-layout" aria-labelledby="strike-form-page-title">
      <title>Novo strike · Reading Progress Engine</title>
      <div className="page-header">
        <div className="page-copy">
          <p className="eyebrow">Strike</p>
          <h1 id="strike-form-page-title">Novo strike</h1>
          <p className="page-description">
            Gere uma sessão de leitura com páginas calculadas. Você ainda salva o
            JSON no caminho indicado e faz o commit manualmente.
          </p>
        </div>
      </div>

      <section className="strike-form-layout" aria-label="Formulário de strike">
        <form
          className="panel strike-form-panel"
          noValidate
          aria-labelledby="strike-form-title"
          onSubmit={handleSubmit}
        >
          <div className="form-section-heading">
            <p className="panel-label">Formulário</p>
            <h2 id="strike-form-title">Sessão de leitura</h2>
          </div>

          <div className="slug-preview" aria-live="polite">
            <span>Destino</span>
            <code className="path-chip">{output.fileInfo.path}</code>
          </div>

          {selectedBook ? (
            <div className="book-context-banner" role="status">
              <strong>{selectedBook.data.title}</strong>
              <span>
                Página declarada: {selectedBook.data.currentPage} de {selectedBook.data.totalPages}
                {getSuggestedStartPage(selectedBook) > selectedBook.data.currentPage
                  ? ` · Última sessão até a página ${getSuggestedStartPage(selectedBook)}`
                  : ''}
              </span>
            </div>
          ) : null}

          {output.hasFileCollision ? (
            <div className="suggestion-box" role="alert">
              <strong>Colisão de caminho detectada</strong>
              <p>
                Já existe uma sessão registrada em <code>{output.fileInfo.path}</code>. Use a
                próxima sequência livre ({output.nextFreeSequence}) para evitar sobrescrever o
                arquivo existente.
              </p>
              <button
                className="button-link"
                onClick={applySuggestedSequence}
                type="button"
              >
                Usar sequência {output.nextFreeSequence}
              </button>
            </div>
          ) : null}

          <div className="form-grid">
            <Field
              id="book"
              label="Livro"
              error={getVisibleError('book')}
              hint={
                activeBookMode === REFERENCE_MODES.EXISTING
                  ? 'Ao selecionar, preenche página inicial e próxima sequência livre'
                  : 'Slug do livro, ex: dune'
              }
              required
            >
              {activeBookMode === REFERENCE_MODES.EXISTING ? (
                <select
                  onBlur={() => touchField('book')}
                  onChange={(event) => handleBookSelect(event.target.value)}
                  value={selectedBookValue}
                >
                  <option value="">Selecione um livro</option>
                  {bookOptions.map((option) => (
                    <option key={option.slug} value={option.slug}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  autoComplete="off"
                  onBlur={() => touchField('book')}
                  onChange={(event) => handleBookSelect(event.target.value)}
                  placeholder="dune"
                  type="text"
                  value={values.book}
                />
              )}
            </Field>

            <ReferenceModeControl
              availableCount={bookOptions.length}
              emptyMessage="Nenhum livro carregado de data/books/."
              existingLabel="Selecionar existente"
              id="book-reference-mode"
              loadError={getLibraryLoadError(libraryState)}
              manualLabel="Informar slug manualmente"
              mode={activeBookMode}
              onChange={updateBookMode}
            />

            <Field
              id="date"
              label="Data"
              error={getVisibleError('date')}
              required
            >
              <input
                onBlur={() => touchField('date')}
                onChange={(event) => handleDateChange(event.target.value)}
                type="date"
                value={values.date}
              />
            </Field>

            <Field
              id="startPage"
              label="Página inicial"
              error={getVisibleError('startPage')}
              hint={
                selectedBook
                  ? `Sugestão atual: página ${getSuggestedStartPage(selectedBook)}`
                  : undefined
              }
              required
            >
              <input
                inputMode="numeric"
                min="0"
                max={selectedBook?.data?.totalPages}
                onBlur={() => touchField('startPage')}
                onChange={(event) => updateField('startPage', event.target.value)}
                placeholder="100"
                type="number"
                value={values.startPage}
              />
            </Field>

            <Field
              id="endPage"
              label="Página final"
              error={getVisibleError('endPage')}
              hint={
                selectedBook?.data?.totalPages
                  ? `Máximo: ${selectedBook.data.totalPages} páginas`
                  : undefined
              }
              required
            >
              <input
                inputMode="numeric"
                min="1"
                max={selectedBook?.data?.totalPages}
                onBlur={() => touchField('endPage')}
                onChange={(event) => updateField('endPage', event.target.value)}
                placeholder="120"
                type="number"
                value={values.endPage}
              />
            </Field>

            <Field
              id="pagesRead"
              label="Páginas lidas"
              error={getVisibleError('pagesRead')}
              hint="Calculado por endPage - startPage"
              required
            >
              <input
                inputMode="numeric"
                readOnly
                tabIndex="0"
                type="number"
                value={output.pagesRead ?? ''}
              />
            </Field>

            <Field
              id="duration"
              label="Duração"
              error={getVisibleError('duration')}
              hint="Minutos"
            >
              <input
                inputMode="numeric"
                min="1"
                onBlur={() => touchField('duration')}
                onChange={(event) => updateField('duration', event.target.value)}
                placeholder="45"
                type="number"
                value={values.duration}
              />
            </Field>

            <Field id="chapter" label="Capítulo" error={getVisibleError('chapter')}>
              <input
                autoComplete="off"
                onBlur={() => touchField('chapter')}
                onChange={(event) => updateField('chapter', event.target.value)}
                placeholder="Chapter 12 - Unity"
                type="text"
                value={values.chapter}
              />
            </Field>

            <Field id="mood" label="Mood" error={getVisibleError('mood')}>
              <input
                autoComplete="off"
                onBlur={() => touchField('mood')}
                onChange={(event) => updateField('mood', event.target.value)}
                placeholder="focused"
                type="text"
                value={values.mood}
              />
            </Field>

            <Field
              id="sequence"
              label="Sequência"
              error={getVisibleError('sequence')}
              hint={
                selectedBook && output.nextFreeSequence > 1
                  ? `Próxima sequência livre na data: ${output.nextFreeSequence}`
                  : 'Só altera o nome do arquivo'
              }
            >
              <input
                inputMode="numeric"
                min="1"
                onBlur={() => touchField('sequence')}
                onChange={(event) => updateField('sequence', event.target.value)}
                placeholder="1"
                type="number"
                value={values.sequence}
              />
            </Field>

            <div className="form-field form-field-wide form-field-checkbox">
              <label htmlFor="reread">
                <input
                  checked={values.reread}
                  id="reread"
                  onChange={(event) => updateField('reread', event.target.checked)}
                  type="checkbox"
                />
                <span>Sessão de releitura (permite sobrepor páginas já lidas)</span>
              </label>
            </div>

            <Field id="notes" label="Notas" error={getVisibleError('notes')} wide>
              <textarea
                onBlur={() => touchField('notes')}
                onChange={(event) => updateField('notes', event.target.value)}
                placeholder="Observações livres sobre a sessão."
                rows="5"
                value={values.notes}
              />
            </Field>
          </div>

          <div className="form-actions">
            <button className="button-link button-link-primary" type="submit">
              Validar JSON
            </button>
            <button className="button-link" onClick={handleReset} type="button">
              Limpar
            </button>
          </div>
        </form>

        <section
          className="panel panel-compact generation-preview strike-preview-panel"
          aria-labelledby="strike-output-title"
        >
          <h2 className="panel-label" id="strike-output-title">
            Saída
          </h2>
          <dl className="file-summary">
            <div>
              <dt>Modelo</dt>
              <dd>{'{date}.json ou {date}-{sequence}.json'}</dd>
            </div>
            <div>
              <dt>Destino</dt>
              <dd>
                <code className="path-chip">data/strikes/{'{book-slug}'}/{'{date}'}.json</code>
              </dd>
            </div>
          </dl>

          <FileInfo {...output.fileInfo} />

          {output.isValid ? (
            <>
              <div className="file-actions" aria-label={`Ações para ${output.fileInfo.fileName}`}>
                <CopyButton text={output.json} />
                <DownloadButton content={output.json} fileName={output.fileInfo.fileName} />
              </div>
              <JsonPreview json={output.json} title="Strike JSON" />

              {output.updatedBook ? (
                <section
                  className="updated-book-suggestion"
                  aria-labelledby="updated-book-output-title"
                >
                  <h3 className="panel-label" id="updated-book-output-title">
                    JSON atualizado do livro
                  </h3>
                  <p className="updated-book-note">
                    {output.updatedBook.reachedEnd
                      ? 'Esta sessão alcança a última página do livro. Atualize o arquivo do livro com o JSON sugerido abaixo:'
                      : 'Atualize o arquivo do livro para manter currentPage sincronizado com esta sessão:'}
                  </p>
                  <ul className="updated-book-changes">
                    {output.updatedBook.changes.map((change) => (
                      <li key={change}>
                        <code>{change}</code>
                      </li>
                    ))}
                  </ul>
                  <FileInfo {...output.updatedBook.fileInfo} />
                  <div
                    className="file-actions"
                    aria-label={`Ações para ${output.updatedBook.fileInfo.fileName}`}
                  >
                    <CopyButton
                      label="Copiar Book JSON"
                      text={output.updatedBook.json}
                    />
                    <DownloadButton
                      content={output.updatedBook.json}
                      fileName={output.updatedBook.fileInfo.fileName}
                      label="Baixar Book JSON"
                    />
                  </div>
                  <JsonPreview json={output.updatedBook.json} title="Book JSON atualizado" />
                </section>
              ) : null}
            </>
          ) : (
            <div className="form-summary" role={submitted ? 'alert' : 'status'}>
              <strong>JSON ainda inválido</strong>
              <p>Corrija os campos listados para liberar cópia, download e preview.</p>
              <ul>
                {errorEntries.map(([field, message]) => (
                  <li key={field}>{message}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </section>
    </section>
  );
}

function createBookOptions(libraryState) {
  if (libraryState.status !== LIBRARY_LOAD_STATUS.SUCCESS) {
    return [];
  }

  return libraryState.data.books.map((book) => {
    const title = book.data.title || book.slug;

    return {
      label: `${title} (${book.slug})`,
      slug: book.slug,
    };
  });
}

function createBooksBySlug(libraryState) {
  if (libraryState.status !== LIBRARY_LOAD_STATUS.SUCCESS) {
    return new Map();
  }

  return libraryState.data.booksBySlug || new Map();
}

function getLibraryLoadError(libraryState) {
  if (libraryState.status !== LIBRARY_LOAD_STATUS.ERROR) {
    return '';
  }

  return libraryState.error.message;
}

function Field({ children, error, hint, id, label, required = false, wide = false }) {
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  const control = React.cloneElement(children, {
    'aria-describedby': describedBy,
    'aria-invalid': error ? 'true' : undefined,
    id,
  });

  return (
    <div className={wide ? 'form-field form-field-wide' : 'form-field'}>
      <label htmlFor={id}>
        {label}
        {required ? (
          <>
            <span aria-hidden="true">*</span>
            <span className="visually-hidden">obrigatório</span>
          </>
        ) : null}
      </label>
      {control}
      {hint ? (
        <span className="field-hint" id={hintId}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="field-error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

export default StrikeFormPage;
