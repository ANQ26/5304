import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp: ts, stack, service }) => {
  const serviceTag = service ? `[${service}]` : '';
  if (stack) {
    return `${ts} ${level} ${serviceTag} ${message}\n${stack}`;
  }
  return `${ts} ${level} ${serviceTag} ${message}`;
});

export function createLogger(service: string): winston.Logger {
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  const transports: winston.transport[] = [
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        errors({ stack: true }),
        logFormat
      ),
      level: isDevelopment ? 'debug' : 'info'
    })
  ];

  if (!isDevelopment) {
    transports.push(
      new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        format: combine(
          timestamp(),
          errors({ stack: true }),
          winston.format.json()
        )
      }),
      new winston.transports.File({
        filename: 'logs/combined.log',
        format: combine(
          timestamp(),
          errors({ stack: true }),
          winston.format.json()
        )
      })
    );
  }

  return winston.createLogger({
    defaultMeta: { service },
    transports,
    exitOnError: false
  });
}
