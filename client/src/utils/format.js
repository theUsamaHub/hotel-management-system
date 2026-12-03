const symbols = { PKR: 'Rs', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' };

export function formatMoney(amountMinor, currency = 'USD') {
  if (amountMinor == null || Number.isNaN(Number(amountMinor))) return '—';
  const major = Number(amountMinor) / 100;
  const sym = symbols[currency] ?? `${currency} `;
  try {
    return `${sym}${major.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  } catch {
    return `${sym}${major.toFixed(2)}`;
  }
}

export function formatPrice(amount, currency = 'USD') {
  if (amount == null || Number.isNaN(Number(amount))) return '—';
  const sym = symbols[currency] ?? `${currency} `;
  return `${sym}${Number(amount).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export function formatDate(value) {
  if (!value) return '—';
  try {
    const d = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return String(value);
  }
}

export function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
