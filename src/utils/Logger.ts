/**
 * Logging Utility
 * 
 * Sistema estruturado de logging com níveis e timestamps
 */

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  module: string;
  message: string;
  data?: unknown;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000;
  private enableConsole = true;

  constructor(enableConsole = true) {
    this.enableConsole = enableConsole;
  }

  private createEntry(
    level: LogLevel,
    module: string,
    message: string,
    data?: unknown
  ): LogEntry {
    return {
      timestamp: new Date(),
      level,
      module,
      message,
      data,
    };
  }

  private logEntry(entry: LogEntry): void {
    // Armazenar em memória
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Log no console se habilitado
    if (this.enableConsole) {
      const timestamp = entry.timestamp.toISOString();
      const prefix = `[${timestamp}] [${entry.level}] [${entry.module}]`;

      switch (entry.level) {
        case LogLevel.DEBUG:
          console.log(prefix, entry.message, entry.data || '');
          break;
        case LogLevel.INFO:
          console.log(prefix, entry.message, entry.data || '');
          break;
        case LogLevel.WARN:
          console.warn(prefix, entry.message, entry.data || '');
          break;
        case LogLevel.ERROR:
          console.error(prefix, entry.message, entry.data || '');
          break;
      }
    }
  }

  debug(module: string, message: string, data?: unknown): void {
    this.logEntry(this.createEntry(LogLevel.DEBUG, module, message, data));
  }

  info(module: string, message: string, data?: unknown): void {
    this.logEntry(this.createEntry(LogLevel.INFO, module, message, data));
  }

  warn(module: string, message: string, data?: unknown): void {
    this.logEntry(this.createEntry(LogLevel.WARN, module, message, data));
  }

  error(module: string, message: string, data?: unknown): void {
    this.logEntry(this.createEntry(LogLevel.ERROR, module, message, data));
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  getLogsByModule(module: string): LogEntry[] {
    return this.logs.filter((log) => log.module === module);
  }

  getLogsByLevel(level: LogLevel): LogEntry[] {
    return this.logs.filter((log) => log.level === level);
  }

  clear(): void {
    this.logs = [];
  }
}

// Instância global
export const logger = new Logger(true);
