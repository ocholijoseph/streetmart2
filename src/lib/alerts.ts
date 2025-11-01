import promClient from 'prom-client';
import logger from './logger';
import Sentry from './sentry';

// Define alert thresholds
const thresholds = {
  requestDurationSeconds: 5,
  errorRate: 0.05, // 5%
  paymentFailureRate: 0.01, // 1%
  deliveryDelayRate: 0.05, // 5%
  healthCheckFailures: 3,
};

// Alert status tracking
const alertStatus = new Map<string, boolean>();
const healthCheckFailures = new Map<string, number>();

// Alert metrics
const alertsTriggered = new promClient.Counter({
  name: 'alerts_triggered_total',
  help: 'Total number of alerts triggered',
  labelNames: ['type', 'severity'],
});

const alertsActive = new promClient.Gauge({
  name: 'alerts_active',
  help: 'Currently active alerts',
  labelNames: ['type'],
});

// Alert types and their check functions
const alertChecks = {
  requestDuration: (metrics: any) => {
    const p95 = metrics.httpRequestDuration.get('p95');
    if (p95 > thresholds.requestDurationSeconds) {
      return {
        severity: 'warning',
        message: `High request duration detected (p95: ${p95}s)`,
      };
    }
    return null;
  },

  errorRate: (metrics: any) => {
    const errors = metrics.httpRequestErrors.rate(5 * 60); // 5 min rate
    if (errors > thresholds.errorRate) {
      return {
        severity: 'error',
        message: `High error rate detected (${(errors * 100).toFixed(2)}%)`,
      };
    }
    return null;
  },

  paymentFailures: (metrics: any) => {
    const rate = metrics.paymentFailures.rate(15 * 60); // 15 min rate
    if (rate > thresholds.paymentFailureRate) {
      return {
        severity: 'error',
        message: `High payment failure rate (${(rate * 100).toFixed(2)}%)`,
      };
    }
    return null;
  },

  deliveryDelays: (metrics: any) => {
    const rate = metrics.deliveryDelays.rate(30 * 60); // 30 min rate
    if (rate > thresholds.deliveryDelayRate) {
      return {
        severity: 'warning',
        message: `High delivery delay rate (${(rate * 100).toFixed(2)}%)`,
      };
    }
    return null;
  },
};

// Check component health and track failures
export const checkComponentHealth = (component: string, isHealthy: boolean) => {
  let failures = healthCheckFailures.get(component) || 0;
  
  if (!isHealthy) {
    failures++;
    if (failures >= thresholds.healthCheckFailures) {
      triggerAlert('health', 'error', `${component} health check failed ${failures} times`);
    }
  } else {
    failures = 0;
  }
  
  healthCheckFailures.set(component, failures);
};

// Alert trigger function
export const triggerAlert = (type: string, severity: string, message: string) => {
  const alertKey = `${type}-${severity}`;
  
  // Don't re-trigger if alert is already active
  if (alertStatus.get(alertKey)) {
    return;
  }

  // Log alert
  logger.error(`Alert triggered: ${message}`, { type, severity });

  // Track in Prometheus
  alertsTriggered.inc({ type, severity });
  alertsActive.inc({ type });

  // Track in Sentry for error-level alerts
  if (severity === 'error') {
    Sentry.captureMessage(message, {
      level: 'error',
      tags: { alertType: type },
    });
  }

  // Mark alert as active
  alertStatus.set(alertKey, true);
};

// Alert resolution function
export const resolveAlert = (type: string, severity: string) => {
  const alertKey = `${type}-${severity}`;
  
  // Only resolve if alert was active
  if (!alertStatus.get(alertKey)) {
    return;
  }

  logger.info(`Alert resolved: ${type}`, { severity });
  alertsActive.dec({ type });
  alertStatus.set(alertKey, false);
};

// Periodic alert check function
export const checkAlerts = async (metrics: any) => {
  for (const [type, check] of Object.entries(alertChecks)) {
    try {
      const alert = check(metrics);
      if (alert) {
        triggerAlert(type, alert.severity, alert.message);
      } else {
        resolveAlert(type, 'warning');
        resolveAlert(type, 'error');
      }
    } catch (error) {
      logger.error(`Error checking alerts for ${type}`, { error });
    }
  }
};

// Start periodic alert checking (every minute)
setInterval(() => checkAlerts(promClient.register), 60000);

// Export for testing
export { thresholds, alertStatus, healthCheckFailures };