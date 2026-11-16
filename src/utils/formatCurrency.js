/**
 * Formats a number to Ugandan Shillings (UGX)
 * e.g., 2400000 -> "UGX 2,400,000"
 */
export function formatUGX(amount) {
  if (typeof amount !== 'number') return amount;
  return 'UGX ' + amount.toLocaleString('en-US');
}
