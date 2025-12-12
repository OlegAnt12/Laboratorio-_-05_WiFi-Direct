/**
 * Format Utilities
 * 
 * Funções para formatação de dados para exibição
 */

/**
 * Formata dBm em escala visual
 */
export function formatSignalStrength(rssi: number): string {
  if (rssi >= -50) return 'Excelente';
  if (rssi >= -60) return 'Muito Bom';
  if (rssi >= -70) return 'Bom';
  if (rssi >= -80) return 'Razoável';
  return 'Fraco';
}

/**
 * Formata endereço MAC
 */
export function formatMacAddress(mac: string, separator = ':'): string {
  const cleaned = mac.replace(/[:-]/g, '').toUpperCase();
  return cleaned.match(/.{1,2}/g)?.join(separator) || mac;
}

/**
 * Formata distância em metros
 */
export function formatDistance(distance: number): string {
  if (distance < 1) {
    return `${Math.round(distance * 100)}cm`;
  }
  return `${distance.toFixed(1)}m`;
}

/**
 * Formata tempo relativo
 */
export function formatTimeRelative(date: Date): string {
  const now = new Date();
  const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSeconds < 60) return 'Agora';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m atrás`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h atrás`;

  return date.toLocaleDateString('pt-BR');
}

/**
 * Formata timestamp ISO
 */
export function formatTimestamp(date: Date, includeTime = true): string {
  const dateStr = date.toLocaleDateString('pt-BR');
  if (!includeTime) return dateStr;

  const timeStr = date.toLocaleTimeString('pt-BR');
  return `${dateStr} ${timeStr}`;
}

/**
 * Formata número com separadores
 */
export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formata bytes em unidade legível
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.floor(Math.log(Math.abs(bytes)) / Math.log(1024));
  const value = bytes / Math.pow(1024, exponent);

  return `${value.toFixed(2)} ${units[exponent]}`;
}
