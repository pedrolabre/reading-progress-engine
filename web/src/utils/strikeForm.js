import { getBookFileInfo, getStrikeFileInfo } from './filePaths.js';
import {
  calculatePagesRead,
  createBookJson,
  createStrikeJson,
  toJsonString,
} from './jsonGenerator.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function createInitialStrikeFormValues() {
  return {
    book: '',
    date: getLocalDateInputValue(),
    startPage: '',
    endPage: '',
    pagesRead: '',
    chapter: '',
    duration: '',
    notes: '',
    mood: '',
    sequence: '1',
    reread: false,
  };
}

export function createStrikeFormOutput(values, options = {}) {
  const selectedBook = options?.selectedBook || null;
  const normalized = normalizeStrikeFormValues(values);
  const errors = validateStrikeForm(normalized, selectedBook);
  const fileInfo = createStrikeFileInfo(normalized);
  const isValid = Object.keys(errors).length === 0;
  const data = isValid ? createStrikeJson(toStrikeJsonInput(normalized)) : null;
  const nextFreeSequence = selectedBook
    ? getNextFreeStrikeSequence(selectedBook, normalized.date)
    : 1;
  const hasFileCollision = selectedBook
    ? hasStrikeFileCollision(selectedBook, fileInfo.path)
    : false;
  const updatedBook =
    isValid && selectedBook ? createUpdatedBookSuggestion(selectedBook, data) : null;

  return {
    data,
    errors,
    fileInfo,
    hasFileCollision,
    isValid,
    json: data ? toJsonString(data) : '',
    nextFreeSequence,
    normalized,
    pagesRead: normalized.pagesRead,
    updatedBook,
  };
}

export function getSuggestedStartPage(bookRecord) {
  if (!bookRecord || !bookRecord.data) {
    return null;
  }

  const declaredCurrentPage = Number.isInteger(bookRecord.data.currentPage)
    ? bookRecord.data.currentPage
    : 0;
  const strikes = Array.isArray(bookRecord.strikes) ? bookRecord.strikes : [];
  let maxStrikeEndPage = 0;

  for (const strike of strikes) {
    if (Number.isInteger(strike?.data?.endPage) && strike.data.endPage > maxStrikeEndPage) {
      maxStrikeEndPage = strike.data.endPage;
    }
  }

  return Math.max(declaredCurrentPage, maxStrikeEndPage);
}

export function getNextFreeStrikeSequence(bookRecord, date) {
  if (!bookRecord || !isValidDate(cleanText(date))) {
    return 1;
  }

  const targetDate = cleanText(date);
  const strikes = Array.isArray(bookRecord.strikes) ? bookRecord.strikes : [];
  const usedSequences = new Set();

  for (const strike of strikes) {
    const stem = strike?.fileStem || getFileStem(strike?.path);

    if (stem === targetDate) {
      usedSequences.add(1);
    } else if (stem.startsWith(`${targetDate}-`)) {
      const suffix = stem.slice(targetDate.length + 1);

      if (/^[1-9]\d*$/.test(suffix)) {
        usedSequences.add(Number(suffix));
      }
    }
  }

  let sequence = 1;

  while (usedSequences.has(sequence)) {
    sequence += 1;
  }

  return sequence;
}

export function hasStrikeFileCollision(bookRecord, targetPath) {
  if (!bookRecord || !targetPath) {
    return false;
  }

  const strikes = Array.isArray(bookRecord.strikes) ? bookRecord.strikes : [];
  return strikes.some((strike) => strike?.path === targetPath);
}

export function createUpdatedBookSuggestion(bookRecord, strikeData) {
  if (!bookRecord?.data || !strikeData) {
    return null;
  }

  const currentData = bookRecord.data;
  const declaredCurrentPage = Number.isInteger(currentData.currentPage)
    ? currentData.currentPage
    : 0;
  const totalPages = Number.isInteger(currentData.totalPages) ? currentData.totalPages : null;
  const nextCurrentPage = Math.max(declaredCurrentPage, strikeData.endPage);
  const reachedEnd = totalPages !== null && nextCurrentPage >= totalPages;

  let nextStatus = currentData.status;
  let nextStartDate = currentData.startDate;
  let nextEndDate = currentData.endDate;
  const changes = [];

  if (nextCurrentPage !== declaredCurrentPage) {
    changes.push(`currentPage: ${declaredCurrentPage} → ${nextCurrentPage}`);
  }

  if (reachedEnd) {
    if (currentData.status !== 'completed') {
      nextStatus = 'completed';
      changes.push(`status: "${currentData.status}" → "completed"`);
    }

    if (!currentData.endDate) {
      nextEndDate = strikeData.date;
      changes.push(`endDate: null → "${strikeData.date}"`);
    }
  } else if (currentData.status === 'to-read' && nextCurrentPage > 0) {
    nextStatus = 'reading';
    changes.push(`status: "to-read" → "reading"`);

    if (!currentData.startDate) {
      nextStartDate = strikeData.date;
      changes.push(`startDate: "${strikeData.date}"`);
    }
  }

  if (changes.length === 0) {
    return null;
  }

  const updatedInput = {
    ...currentData,
    currentPage: nextCurrentPage,
    status: nextStatus,
  };

  if (nextStartDate !== undefined) {
    updatedInput.startDate = nextStartDate;
  }

  if (nextEndDate !== undefined) {
    updatedInput.endDate = nextEndDate;
  }

  const data = createBookJson(updatedInput);
  const fileInfo = bookRecord.slug
    ? {
        slug: bookRecord.slug,
        fileName: `${bookRecord.slug}.json`,
        path: bookRecord.path || `data/books/${bookRecord.slug}.json`,
      }
    : getBookFileInfo(currentData.title);

  return {
    changes,
    data,
    fileInfo,
    json: toJsonString(data),
    reachedEnd,
  };
}

export function getLocalDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function normalizeStrikeFormValues(values) {
  const startPage = parseInteger(values.startPage);
  const endPage = parseInteger(values.endPage);
  const pagesRead = calculatePagesRead(startPage, endPage);

  return {
    book: cleanText(values.book),
    date: cleanText(values.date),
    startPage,
    endPage,
    pagesRead,
    chapter: cleanText(values.chapter),
    duration: parseInteger(values.duration),
    notes: cleanText(values.notes),
    mood: cleanText(values.mood),
    sequence: parseSequence(values.sequence),
    reread: Boolean(values.reread),
    rawText: {
      chapter: String(values.chapter ?? ''),
      notes: String(values.notes ?? ''),
      mood: String(values.mood ?? ''),
    },
  };
}

function validateStrikeForm(values, selectedBook = null) {
  const errors = {};
  const maxPages = Number.isInteger(selectedBook?.data?.totalPages)
    ? selectedBook.data.totalPages
    : null;

  if (!values.book) {
    errors.book = 'Informe o slug do livro.';
  } else if (!SLUG_PATTERN.test(values.book)) {
    errors.book = 'Use slug em kebab-case, sem espaços ou acentos.';
  }

  if (!values.date) {
    errors.date = 'Informe a data do strike.';
  } else if (!isValidDate(values.date)) {
    errors.date = 'Use uma data real no formato YYYY-MM-DD.';
  }

  if (values.startPage === undefined) {
    errors.startPage = 'Informe a página inicial.';
  } else if (!Number.isInteger(values.startPage)) {
    errors.startPage = 'Use um número inteiro.';
  } else if (values.startPage < 0) {
    errors.startPage = 'A página inicial não pode ser negativa.';
  }

  if (values.endPage === undefined) {
    errors.endPage = 'Informe a página final.';
  } else if (!Number.isInteger(values.endPage)) {
    errors.endPage = 'Use um número inteiro.';
  } else if (values.endPage < 1) {
    errors.endPage = 'Use pelo menos 1 como página final.';
  } else if (maxPages !== null && values.endPage > maxPages) {
    errors.endPage = `A página final não pode ultrapassar o total do livro (${maxPages}).`;
  }

  if (
    Number.isInteger(values.startPage) &&
    Number.isInteger(values.endPage) &&
    values.endPage <= values.startPage
  ) {
    errors.endPage = 'A página final precisa ser maior que a inicial.';
    errors.pagesRead = 'pagesRead precisa ser pelo menos 1.';
  } else if (!Number.isInteger(values.pagesRead)) {
    errors.pagesRead = 'pagesRead será calculado após páginas válidas.';
  } else if (values.pagesRead < 1) {
    errors.pagesRead = 'pagesRead precisa ser pelo menos 1.';
  }

  if (values.duration !== undefined) {
    if (!Number.isInteger(values.duration)) {
      errors.duration = 'Use duração em minutos inteiros.';
    } else if (values.duration < 1) {
      errors.duration = 'Use pelo menos 1 minuto.';
    }
  }

  validateOptionalText(errors, 'chapter', values.rawText.chapter, 'Capítulo');
  validateOptionalText(errors, 'notes', values.rawText.notes, 'Notas');
  validateOptionalText(errors, 'mood', values.rawText.mood, 'Mood');

  if (values.sequence !== undefined) {
    if (!Number.isInteger(values.sequence)) {
      errors.sequence = 'Use uma sequência inteira.';
    } else if (values.sequence < 1) {
      errors.sequence = 'Use 1 ou maior.';
    }
  }

  return errors;
}

function validateOptionalText(errors, field, rawValue, label) {
  if (rawValue && rawValue.trim() === '') {
    errors[field] = `${label} precisa ter texto ou ficar vazio.`;
  }
}

function createStrikeFileInfo(values) {
  const validBook = SLUG_PATTERN.test(values.book);
  const validDate = isValidDate(values.date);
  const validSequence = Number.isInteger(values.sequence) && values.sequence >= 1;

  if (validBook && validDate && validSequence) {
    return getStrikeFileInfo(values.book, values.date, values.sequence);
  }

  const bookSegment = validBook ? values.book : '{book-slug}';
  const dateSegment = validDate ? values.date : '{date}';
  const sequenceSuffix = validSequence && values.sequence > 1 ? `-${values.sequence}` : '';
  const fileName = `${dateSegment}${sequenceSuffix}.json`;

  return {
    slug: validBook ? values.book : '',
    fileName,
    path: `data/strikes/${bookSegment}/${fileName}`,
  };
}

function toStrikeJsonInput(values) {
  return {
    book: values.book,
    date: values.date,
    startPage: values.startPage,
    endPage: values.endPage,
    chapter: values.chapter || undefined,
    duration: values.duration,
    notes: values.notes || undefined,
    mood: values.mood || undefined,
    reread: values.reread ? true : undefined,
  };
}

function getFileStem(filePath) {
  if (typeof filePath !== 'string' || !filePath) {
    return '';
  }

  const fileName = filePath.split('/').pop() || '';
  return fileName.replace(/\.json$/, '');
}

function parseInteger(value) {
  const text = cleanText(value);

  if (!text) {
    return undefined;
  }

  if (!/^-?\d+$/.test(text)) {
    return Number.NaN;
  }

  return Number(text);
}

function parseSequence(value) {
  const text = cleanText(value);

  if (!text) {
    return 1;
  }

  return parseInteger(text);
}

function cleanText(value) {
  return String(value ?? '').trim();
}

function isValidDate(value) {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}
