/**
 * Test Setup
 * 
 * Configuração inicial para os testes
 */

// Mock de console para evitar output em testes
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
  log: jest.fn(),
};

// Mock de timers
jest.useFakeTimers();

// Setup de variáveis de ambiente
process.env.NODE_ENV = 'test';
