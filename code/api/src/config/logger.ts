import pino from 'pino';
import { env, isProduction } from './env.js';
import { APP_NAME } from './constants.js';
import { REDACTION_PATHS } from '../common/logging/redaction.js';

const transport =
  env.LOG_PRETTY && !isProduction
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    : undefined;

export const baseLoggerOptions: pino.LoggerOptions = {
  level: env.LOG_LEVEL,
  base: {
    service: APP_NAME,
    environment: env.NODE_ENV,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: env.LOG_REDACT
    ? {
        paths: REDACTION_PATHS,
        censor: '[REDACTED]',
      }
    : undefined,
  transport,
};

export const logger = pino(baseLoggerOptions);

export function createModuleLogger(module: string): pino.Logger {
  return logger.child({ module });
}
