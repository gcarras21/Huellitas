import type React from 'react';

export const DEFAULT_DOG_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#fff5f0"/>
      <circle cx="200" cy="125" r="46" fill="#ffd8c7"/>
      <text x="200" y="140" font-size="44" text-anchor="middle" font-family="sans-serif">🐾</text>
      <text x="200" y="205" font-size="16" font-weight="600" fill="#9c6644" text-anchor="middle" font-family="sans-serif">Huellitas AI</text>
    </svg>`
  );

export function handleDogImageError(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = '1';
  img.src = DEFAULT_DOG_IMAGE;
}

export function formatDogAge(months?: number | null): string {
  if (months === null || months === undefined || Number.isNaN(months) || months < 0) {
    return 'Edad por confirmar';
  }
  const m = Math.round(months);
  if (m === 0) return 'Recién nacido';
  if (m < 12) return `${m} ${m === 1 ? 'mes' : 'meses'}`;
  const years = Math.floor(m / 12);
  const rem = m % 12;
  if (rem === 0) return `${years} ${years === 1 ? 'año' : 'años'}`;
  return `${years} ${years === 1 ? 'año' : 'años'} ${rem} m`;
}

export function formatDateES(
  dateInput?: string | Date | null,
  options?: { short?: boolean; includeYear?: boolean }
): string {
  if (!dateInput) return 'Sin fecha';
  let date: Date;
  if (dateInput instanceof Date) {
    date = dateInput;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [y, m, d] = dateInput.trim().split('-').map(Number);
    date = new Date(y, m - 1, d);
  } else {
    date = new Date(dateInput);
  }
  if (Number.isNaN(date.getTime())) return String(dateInput);

  if (options?.short) {
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      ...(options.includeYear ? { year: 'numeric' } : {}),
    });
  }

  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isPastDate(dateInput?: string | null): boolean {
  if (!dateInput) return false;
  let date: Date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [y, m, d] = dateInput.trim().split('-').map(Number);
    date = new Date(y, m - 1, d, 23, 59, 59);
  } else {
    date = new Date(dateInput);
  }
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() < Date.now();
}

export const REQUEST_STATUS_META: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  pending: { label: 'Recibida', bg: '#fff5f0', color: '#ff7f50' },
  reviewing: { label: 'En Revisión', bg: '#ebf8ff', color: '#3182ce' },
  interview: { label: 'Entrevista', bg: '#faf5ff', color: '#805ad5' },
  approved: { label: 'Aprobada', bg: '#f0f9eb', color: '#38a169' },
  rejected: { label: 'Rechazada', bg: '#ffeaea', color: '#e53e3e' },
};

export function getRequestStatusMeta(status?: string | null) {
  const key = (status || 'pending').toLowerCase();
  return (
    REQUEST_STATUS_META[key] || {
      label: status || 'Pendiente',
      bg: '#edf2f7',
      color: '#4a5568',
    }
  );
}

export function translateRequestStatus(status?: string | null): string {
  return getRequestStatusMeta(status).label;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return '¡Buenos días!';
  if (hour < 19) return '¡Buenas tardes!';
  return '¡Buenas noches!';
}

export function sanitizeAndFormatChatText(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  return escaped
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>');
}
