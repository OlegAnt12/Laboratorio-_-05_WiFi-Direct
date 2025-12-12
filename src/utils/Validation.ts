/**
 * Validation Utilities
 * 
 * Funções para validação de dados
 */

/**
 * Valida endereço MAC
 */
export function validateMacAddress(mac: string): boolean {
  const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
  return macRegex.test(mac);
}

/**
 * Valida RSSI (dBm)
 */
export function validateRssi(rssi: number): boolean {
  // RSSI típico varia de -100 a 0 dBm
  return rssi >= -100 && rssi <= 0;
}

/**
 * Valida nome de dispositivo
 */
export function validateDeviceName(name: string): boolean {
  return name.length > 0 && name.length <= 255;
}

/**
 * Valida ID de comando
 */
export function validateCommandId(id: string): boolean {
  return id.length > 0 && id.length <= 64;
}

/**
 * Valida tipo de erro
 */
export function validateErrorCode(code: string): boolean {
  const validCodes = [
    'DISCOVERY_TIMEOUT',
    'CONNECTION_FAILED',
    'SERVICE_NOT_INITIALIZED',
    'INVALID_PEER',
    'GROUP_CREATION_FAILED',
    'MESSAGE_SEND_FAILED',
    'SOCKET_ERROR',
    'TERMITE_CONNECTION_FAILED',
    'COMMAND_EXECUTION_FAILED',
    'TIMEOUT',
    'UNKNOWN_ERROR',
  ];
  return validCodes.includes(code);
}
