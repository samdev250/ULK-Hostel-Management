const levels = Object.freeze({ error: 0, warn: 1, info: 2, debug: 3 });
const activeLevel = levels[process.env.LOG_LEVEL ?? 'info'] ?? levels.info;

function log(level, message, meta) {
  if (levels[level] > activeLevel) return;
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta } : {}),
  };
  const output = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info;
  output(JSON.stringify(entry));
}

export const logger = Object.freeze({
  error: (message, meta) => log('error', message, meta),
  warn: (message, meta) => log('warn', message, meta),
  info: (message, meta) => log('info', message, meta),
  debug: (message, meta) => log('debug', message, meta),
});
