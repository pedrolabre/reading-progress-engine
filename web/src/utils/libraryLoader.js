import { createLibrarySourceFromModuleMaps } from './libraryDiscovery.js';
import {
  LIBRARY_LOAD_STATUS,
  createLibraryDataSnapshot,
  createLibraryLoadingState,
  loadLibraryDataFromSource,
  normalizeLibraryData,
} from './libraryNormalization.js';

export {
  LIBRARY_LOAD_STATUS,
  createLibraryDataSnapshot,
  createLibraryLoadingState,
  normalizeLibraryData,
};

let cachedAutomaticSource = null;

function getAutomaticLibrarySource() {
  if (cachedAutomaticSource) {
    return cachedAutomaticSource;
  }

  const bookModules = import.meta.glob('../../../data/books/*.json', {
    eager: true,
    import: 'default',
  });

  const categoryModules = import.meta.glob('../../../data/categories/*.json', {
    eager: true,
    import: 'default',
  });

  const strikeModules = import.meta.glob('../../../data/strikes/**/*.json', {
    eager: true,
    import: 'default',
  });

  const libraryModules = import.meta.glob('../../../data/library.json', {
    eager: true,
    import: 'default',
  });

  const [libraryPath, libraryData] = Object.entries(libraryModules)[0] || [
    '../../../data/library.json',
    null,
  ];

  cachedAutomaticSource = createLibrarySourceFromModuleMaps({
    strategy: 'vite-import-meta-glob',
    books: bookModules,
    categories: categoryModules,
    strikes: strikeModules,
    library: libraryData
      ? {
          path: libraryPath,
          data: libraryData,
        }
      : null,
  });

  return cachedAutomaticSource;
}

export function loadLibraryData(source) {
  try {
    const resolvedSource = source === undefined ? getAutomaticLibrarySource() : source;
    return loadLibraryDataFromSource(resolvedSource);
  } catch (error) {
    return {
      status: LIBRARY_LOAD_STATUS.ERROR,
      data: null,
      error: {
        name: error?.name || 'Error',
        message: error?.message || 'Library data could not be loaded.',
        details: Array.isArray(error?.details) ? error.details : [],
      },
    };
  }
}
