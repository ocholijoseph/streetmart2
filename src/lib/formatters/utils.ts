// Format price with comma separators for thousands
export function formatPrice(price: number): string {
  return price.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Format date to local Nigerian time
export function formatDateTime(date: Date): string {
  return date.toLocaleString('en-NG', {
    timeZone: 'Africa/Lagos',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// Format time duration in minutes to human-readable format
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} minutes`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) {
    return `${hours} hour${hours > 1 ? 's' : ''}`;
  }
  return `${hours} hour${hours > 1 ? 's' : ''} ${remainingMinutes} minutes`;
}

// Format list for WhatsApp message
export function formatList(items: string[]): string {
  return items.map((item, index) => `${index + 1}. ${item}`).join('\n');
}

// Format money amount in Naira
export function formatMoney(amount: number): string {
  return `₦${formatPrice(amount)}`;
}

// Format percentage
export function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

// Format phone number
export function formatPhoneNumber(phone: string): string {
  // Assume Nigerian numbers
  if (phone.startsWith('+234')) {
    return phone;
  }
  if (phone.startsWith('0')) {
    return `+234${phone.slice(1)}`;
  }
  return `+234${phone}`;
}

// Format address components
export function formatAddress(components: {
  street_address: string;
  building?: string;
  apartment?: string;
  landmark?: string;
}): string {
  const parts = [components.street_address];
  if (components.building) parts.push(`Building: ${components.building}`);
  if (components.apartment) parts.push(`Apartment: ${components.apartment}`);
  if (components.landmark) parts.push(`Landmark: ${components.landmark}`);
  return parts.join('\n');
}