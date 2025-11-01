import { config } from './environment';

// Zone definitions
export interface Zone {
  id: string;
  name: string;
  description: string;
  estimatedDeliveryTime: number; // in minutes
  transportCharge?: number; // optional surcharge for specific zones
  operatingHours: {
    start: string; // HH:mm format
    end: string; // HH:mm format
  };
  boundaries: {
    coordinates: [number, number][]; // array of [longitude, latitude] pairs forming a polygon
  };
}

// Default operating hours (6:00 AM - 10:00 PM)
const defaultOperatingHours = {
  start: '06:00',
  end: '22:00',
};

// Load zone configuration from environment or use defaults
export const zones: Record<string, Zone> = {
  'zone-1': {
    id: 'zone-1',
    name: 'Central Area',
    description: 'Main estate central area',
    estimatedDeliveryTime: 15,
    operatingHours: defaultOperatingHours,
    boundaries: {
      coordinates: [
        // Example polygon - replace with actual coordinates
        [3.3792, 6.5244],
        [3.3812, 6.5244],
        [3.3812, 6.5224],
        [3.3792, 6.5224],
        [3.3792, 6.5244],
      ],
    },
  },
  'zone-2': {
    id: 'zone-2',
    name: 'North Extension',
    description: 'Northern estate area',
    estimatedDeliveryTime: 20,
    operatingHours: defaultOperatingHours,
    boundaries: {
      coordinates: [
        // Example polygon - replace with actual coordinates
        [3.3812, 6.5264],
        [3.3832, 6.5264],
        [3.3832, 6.5244],
        [3.3812, 6.5244],
        [3.3812, 6.5264],
      ],
    },
  },
  'zone-3': {
    id: 'zone-3',
    name: 'South Extension',
    description: 'Southern estate area',
    estimatedDeliveryTime: 25,
    operatingHours: defaultOperatingHours,
    boundaries: {
      coordinates: [
        // Example polygon - replace with actual coordinates
        [3.3812, 6.5224],
        [3.3832, 6.5224],
        [3.3832, 6.5204],
        [3.3812, 6.5204],
        [3.3812, 6.5224],
      ],
    },
  },
};

// Helper functions
export function isPointInZone(lat: number, lon: number, zone: Zone): boolean {
  // Ray casting algorithm for point in polygon
  let inside = false;
  const points = zone.boundaries.coordinates;
  
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i][0], yi = points[i][1];
    const xj = points[j][0], yj = points[j][1];
    
    const intersect = ((yi > lat) !== (yj > lat)) &&
        (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi);
        
    if (intersect) inside = !inside;
  }
  
  return inside;
}

export function getZoneForLocation(lat: number, lon: number): Zone | null {
  for (const zone of Object.values(zones)) {
    if (isPointInZone(lat, lon, zone)) {
      return zone;
    }
  }
  return null;
}

export function isWithinOperatingHours(zone: Zone, time: Date = new Date()): boolean {
  const [startHour, startMinute] = zone.operatingHours.start.split(':').map(Number);
  const [endHour, endMinute] = zone.operatingHours.end.split(':').map(Number);
  
  const hours = time.getHours();
  const minutes = time.getMinutes();
  
  const timeInMinutes = hours * 60 + minutes;
  const startInMinutes = startHour * 60 + startMinute;
  const endInMinutes = endHour * 60 + endMinute;
  
  return timeInMinutes >= startInMinutes && timeInMinutes <= endInMinutes;
}

export function calculateTransportCharge(zone: Zone, orderAmount: number): number {
  // Default transport charge policy:
  // Orders below ₦2,000 attract a ₦1,000 transport charge
  const baseCharge = orderAmount < 2000 ? 1000 : 0;
  
  // Add zone-specific surcharge if any
  const zoneSurcharge = zone.transportCharge || 0;
  
  return baseCharge + zoneSurcharge;
}

export function getEstimatedDeliveryTime(zone: Zone, orderTime: Date = new Date()): Date {
  // If order is placed outside operating hours, start counting from next operating window
  if (!isWithinOperatingHours(zone, orderTime)) {
    const nextDay = new Date(orderTime);
    nextDay.setDate(nextDay.getDate() + 1);
    const [startHour, startMinute] = zone.operatingHours.start.split(':').map(Number);
    nextDay.setHours(startHour, startMinute, 0, 0);
    orderTime = nextDay;
  }
  
  const estimatedTime = new Date(orderTime);
  estimatedTime.setMinutes(estimatedTime.getMinutes() + zone.estimatedDeliveryTime);
  
  return estimatedTime;
}

// Export all zones and helper functions
export default {
  zones,
  isPointInZone,
  getZoneForLocation,
  isWithinOperatingHours,
  calculateTransportCharge,
  getEstimatedDeliveryTime,
};