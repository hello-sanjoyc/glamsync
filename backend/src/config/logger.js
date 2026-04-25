import winston from 'winston';
import 'winston-daily-rotate-file';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './env.js'; // optional if you already have env.js

// -----------------------------------------------------------------------------
// Helper: Extract caller filename and line number
// -----------------------------------------------------------------------------
const getCallerInfo = () => {
    const stack = new Error().stack?.split('\n');
    if (stack && stack.length > 3) {
        const callerLine = stack[3].trim();
        const match = callerLine.match(/\((.*):(\d+):(\d+)\)/);
        if (match) {
            const [, file, line] = match;
            return `${path.basename(file)}:${line}`;
        }
    }
    return 'unknown:0';
};

// -----------------------------------------------------------------------------
// Formats
// -----------------------------------------------------------------------------
const logFormatPretty = winston.format.printf(({ level, message, timestamp, stack }) => {
    const caller = getCallerInfo();
    return `${timestamp} [${level.toUpperCase()}] (${caller}) → ${stack || message}`;
});

const logFormatJson = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.json()
);

// -----------------------------------------------------------------------------
// Daily rotating file transport (always JSON structured for production use)
// -----------------------------------------------------------------------------
const fileTransport = new winston.transports.DailyRotateFile({
    dirname: 'logs',
    filename: '%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxFiles: '14d',
    level: 'info',
    format: logFormatJson,
});

// -----------------------------------------------------------------------------
// Conditional Console Transport (Pretty in dev, muted or JSON in prod)
// -----------------------------------------------------------------------------
const isDev = (env.ENVIRONMENT || process.env.NODE_ENV) === 'development';

const consoleTransport = new winston.transports.Console({
    level: isDev ? 'debug' : 'info',
    format: isDev
        ? winston.format.combine(
              winston.format.colorize(),
              winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
              logFormatPretty
          )
        : logFormatJson,
});

// -----------------------------------------------------------------------------
// Create Winston Logger
// -----------------------------------------------------------------------------
export const logger = winston.createLogger({
    level: isDev ? 'debug' : 'info',
    transports: isDev ? [consoleTransport, fileTransport] : [fileTransport],
    exceptionHandlers: [
        new winston.transports.File({ filename: 'logs/exceptions.log' }),
    ],
    rejectionHandlers: [
        new winston.transports.File({ filename: 'logs/rejections.log' }),
    ],
    exitOnError: false,
});

// -----------------------------------------------------------------------------
// Add Caller Info Automatically to all Levels
// -----------------------------------------------------------------------------
['info', 'warn', 'error', 'debug'].forEach((level) => {
    const original = logger[level].bind(logger);
    logger[level] = (...args) => {
        const caller = getCallerInfo();
        const msg = args.join(' ');
        original(`[${caller}] ${msg}`);
    };
});

// -----------------------------------------------------------------------------
// Optional: Export for external usage
// -----------------------------------------------------------------------------
export default logger;
