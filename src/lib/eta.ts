import { Address } from '../models/address';
import { getZoneForLocation } from '../config/zones';
import logger from '../lib/logger';

const DELIVERY_TIME_BY_DISTANCE = {
  NEAR: 15, // 15 minutes
  MEDIUM: 25, // 25 minutes
  FAR: 35, // 35 minutes
};

export async function calculateETA(
  address: Address,
  zone_id: string
): Promise<Date> {
  try {
    // Get zone details
    const zone = getZoneForLocation(address.latitude!, address.longitude!);
    if (!zone || zone.id !== zone_id) {
      throw new Error('Invalid zone for address');
    }

    // Calculate distance category
    const distanceCategory = getDistanceCategory(zone.distanceFromHub);

    // Calculate base delivery time
    const deliveryMinutes = DELIVERY_TIME_BY_DISTANCE[distanceCategory];

    // Add buffer for peak hours (5pm - 8pm)
    const now = new Date();
    const hour = now.getHours();
    const isPeakHour = hour >= 17 && hour < 20;
    const peakHourBuffer = isPeakHour ? 15 : 0;

    // Calculate ETA
    const etaMinutes = deliveryMinutes + peakHourBuffer;
    const eta = new Date(now.getTime() + etaMinutes * 60000);

    logger.info('Calculated delivery ETA', {
      zone_id,
      distanceCategory,
      deliveryMinutes,
      peakHourBuffer,
      eta,
    });

    return eta;
  } catch (error) {
    logger.error('Error calculating ETA', { error, zone_id });
    throw error;
  }
}

function getDistanceCategory(distanceKm: number): 'NEAR' | 'MEDIUM' | 'FAR' {
  if (distanceKm <= 2) return 'NEAR';
  if (distanceKm <= 5) return 'MEDIUM';
  return 'FAR';
}