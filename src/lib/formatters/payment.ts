export function formatPaymentInstructions(payment: any): string {
  return `💳 Payment Instructions

Amount: ₦${(payment.amount_cents / 100).toFixed(2)}
Reference: ${payment.reference_code}

Please make a bank transfer to:
Bank: First Bank
Account Name: StreetMart Retail Ltd
Account Number: 1234567890

IMPORTANT: Use the reference code ${payment.reference_code} as your payment description.

Your order will be processed as soon as we confirm your payment.

Need help? Reply with "help payment" for assistance.`;
}