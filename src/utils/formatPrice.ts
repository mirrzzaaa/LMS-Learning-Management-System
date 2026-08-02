/**
 * Formats a price number to Indonesian Rupiah format
 * @param price - The price in numeric format
 * @returns Formatted price string in Rupiah format (e.g., "Rp 1.500.000")
 */
export function formatRupiah(price: number): string {
  if (price === 0) return 'Free';
  
  // Convert to string and add thousand separators
  const formatted = Math.round(price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp ${formatted}`;
}
