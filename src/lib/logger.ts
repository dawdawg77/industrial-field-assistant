/**
 * Minimal leveled logger. Wraps console today; the scope-based factory
 * shape means swapping in a remote log sink later (e.g. Sentry) only
 * touches this file, not every call site.
 */
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const MIN_LEVEL: LogLevel = __DEV__ ? 'debug' : 'info';

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[MIN_LEVEL];
}

function format(scope: string, level: LogLevel, message: string): string {
  return `[${new Date().toISOString()}] [${level.toUpperCase()}] [${scope}] ${message}`;
}

export interface Logger {
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}

export function createLogger(scope: string): Logger {
  return {
    debug(message, ...args) {
      if (shouldLog('debug')) console.debug(format(scope, 'debug', message), ...args);
    },
    info(message, ...args) {
      if (shouldLog('info')) console.info(format(scope, 'info', message), ...args);
    },
    warn(message, ...args) {
      if (shouldLog('warn')) console.warn(format(scope, 'warn', message), ...args);
    },
    error(message, ...args) {
      if (shouldLog('error')) console.error(format(scope, 'error', message), ...args);
    },
  };
}
