export function formatInr(value: number, maximumFractionDigits = 0): string {
  const isWhole = Math.abs(value - Math.round(value)) < 0.005;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: isWhole ? 0 : Math.min(2, maximumFractionDigits),
    maximumFractionDigits: isWhole ? 0 : maximumFractionDigits,
  }).format(value);
}

export function formatCompactInr(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 100000) {
    const lakhs = value / 100000;
    return `₹${lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2)}L`;
  }
  if (abs >= 1000) {
    const k = value / 1000;
    return `₹${k >= 10 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `₹${Math.round(value)}`;
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
