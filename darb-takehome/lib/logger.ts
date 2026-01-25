export const log = {
    info: (message: string, meta?: Record<string, unknown>): void => {
      // eslint-disable-next-line no-console
      console.log(`[INFO] ${message}`, meta || '');
    },
    error: (message: string, meta?: Record<string, unknown>): void => {
      // eslint-disable-next-line no-console
      console.error(`[ERROR] ${message}`, meta || '');
    },
    warn: (message: string, meta?: Record<string, unknown>): void => {
      // eslint-disable-next-line no-console
      console.warn(`[WARN] ${message}`, meta || '');
    },
  };