// Formats rupee amounts with Indian digit grouping. Use 2 decimals for CPC and P&L values.
export function inr(n: number, digits = 0): string {
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// Tailwind classes for widths in 5% steps. Literal strings so the JIT compiler keeps them.
const WIDTH_CLASSES = [
  'w-[0%]', 'w-[5%]', 'w-[10%]', 'w-[15%]', 'w-[20%]', 'w-[25%]', 'w-[30%]', 'w-[35%]', 'w-[40%]', 'w-[45%]',
  'w-[50%]', 'w-[55%]', 'w-[60%]', 'w-[65%]', 'w-[70%]', 'w-[75%]', 'w-[80%]', 'w-[85%]', 'w-[90%]', 'w-[95%]', 'w-[100%]',
];

// Returns a Tailwind width class for a 0–100 percentage, rounded to the nearest 5%.
export function widthClass(pct: number): string {
  const clamped = Math.max(0, Math.min(100, pct));
  return WIDTH_CLASSES[Math.round(clamped / 5)];
}
