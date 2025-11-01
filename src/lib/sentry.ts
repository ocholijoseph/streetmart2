import * as Sentry from '@sentry/node';
import { RewriteFrames } from '@sentry/integrations';
import { config } from '../config/environment';
import logger from './logger';

// Initialize Sentry if DSN is configured
if (config.SENTRY_DSN) {
  Sentry.init({
    dsn: config.SENTRY_DSN,
    environment: config.NODE_ENV,
    integrations: [
      new RewriteFrames({
        root: global.__dirname,
      }),
    ],
    tracesSampleRate: config.NODE_ENV === 'production' ? 0.2 : 1.0,
    beforeSend(event) {
      // Don't send errors in development
      if (config.NODE_ENV === 'development') {
        return null;
      }
      return event;
    },
  });

  logger.info('Sentry initialized');
} else {
  logger.warn('Sentry DSN not configured, error tracking disabled');
}

// Express error handler middleware
export const sentryErrorHandler = (err: Error, req: any, res: any, next: any) => {
  Sentry.captureException(err);
  next(err);
};

// Export Sentry instance
export default Sentry;