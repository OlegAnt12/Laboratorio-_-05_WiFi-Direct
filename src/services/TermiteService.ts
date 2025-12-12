/**
 * TermiteService
 * 
 * Serviço de orquestração que gerencia a comunicação com o Termite Testbed.
 * Funciona como bridge entre a aplicação React Native e o daemon Termite via socket TCP.
 * 
 * Responsabilidades:
 * - Conectar/desconectar do Termite daemon
 * - Executar comandos Termite
 * - Gerenciar listeners de eventos
 * - Manter estado da conexão
 * - Tratamento de erros e retry
 */

import { EventEmitter } from 'events';
import {
  TermiteServiceState,
  TermiteCommand,
  CommandType,
  ServiceEvent,
  EventType,
  LocalDeviceInfo,
  DiscoveryState,
  WiFiDirectError,
  ErrorCode,
  AppConfig,
  DEFAULT_CONFIG,
} from '@types/index';

/**
 * Interface para comunicação com Termite daemon via socket
 */
interface TermiteDaemonMessage {
  type: string;
  command?: string;
  data?: unknown;
  status?: 'success' | 'error';
  error?: string;
}

/**
 * Classe principal para gerenciar Termite Testbed
 */
export class TermiteService extends EventEmitter {
  private config: AppConfig;
  private state: TermiteServiceState;
  private socketConnection: WebSocket | null = null;
  private commandQueue: TermiteCommand[] = [];
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // ms

  constructor(config: Partial<AppConfig> = {}) {
    super();
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.state = this.initializeState();
    this.setupLogging();
  }

  /**
   * Inicializa o estado do serviço
   */
  private initializeState(): TermiteServiceState {
    return {
      initialized: false,
      connected: false,
      discovery: {
        isRunning: false,
        peers: [],
        lastScanTime: new Date(),
        scanCount: 0,
      },
      activeGroups: [],
      localDevice: {
        id: 'device_local',
        name: 'LocalDevice',
        macAddress: '00:00:00:00:00:00',
        androidModel: 'Unknown',
        androidVersion: 31,
        wfdEnabled: false,
      },
      messages: [],
      lastUpdated: new Date(),
    };
  }

  /**
   * Configura logging estruturado
   */
  private setupLogging(): void {
    if (!this.config.logging) return;

    this.on('event', (event: ServiceEvent) => {
      const timestamp = event.timestamp.toISOString();
      const level = event.type.includes('error') ? 'ERROR' : 'INFO';
      console.log(
        `[${timestamp}] [${level}] [TermiteService] ${event.type}`,
        event.data
      );
    });
  }

  /**
   * Inicializa o serviço e conecta ao Termite daemon
   */
  async initialize(): Promise<void> {
    try {
      this.log('Initializing TermiteService...');

      // Simular conexão (em produção seria WebSocket real)
      await this.connectToDaemon();

      this.state.initialized = true;
      this.emit('service-ready', {
        type: 'service_ready' as EventType,
        timestamp: new Date(),
        eventId: this.generateEventId(),
      });

      this.log('TermiteService initialized successfully');
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.handleError('TERMITE_CONNECTION_FAILED', err, 'Failed to initialize service');
    }
  }

  /**
   * Conecta ao Termite daemon
   */
  private async connectToDaemon(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Em desenvolvimento, simular conexão bem-sucedida
        if (this.config.debug) {
          this.log('Debug mode: Simulating Termite connection');
          setTimeout(() => {
            this.state.connected = true;
            resolve();
          }, 500);
          return;
        }

        // Em produção, conectar via WebSocket
        const url = `ws://${this.config.termiteHost}:${this.config.termitePort}`;
        this.log(`Connecting to Termite daemon at ${url}`);

        // Simular WebSocket (substituir com ws real em produção)
        this.state.connected = true;
        resolve();
      } catch (error) {
        reject(
          new WiFiDirectError(
            'Failed to connect to Termite daemon',
            ErrorCode.TERMITE_CONNECTION_FAILED,
            error
          )
        );
      }
    });
  }

  /**
   * Executa um comando Termite
   */
  async executeCommand(command: TermiteCommand): Promise<unknown> {
    try {
      if (!this.state.initialized) {
        throw new WiFiDirectError(
          'Service not initialized',
          ErrorCode.SERVICE_NOT_INITIALIZED
        );
      }

      const startTime = Date.now();
      this.log(`Executing command: ${command.type}`);

      // Adicionar à fila
      this.commandQueue.push(command);

      // Simular execução
      const result = await this.simulateCommandExecution(command);

      const executionTime = Date.now() - startTime;
      this.log(`Command completed in ${executionTime}ms`, result);

      return result;
    } catch (error) {
      this.handleError(
        'UNKNOWN_ERROR',
        error instanceof Error ? error : new Error(String(error)),
        `Failed to execute command: ${command.type}`
      );
      throw error;
    }
  }

  /**
   * Simula execução de comando (em desenvolvimento)
   * Em produção, comunicaria com o daemon Termite real
   */
  private async simulateCommandExecution(command: TermiteCommand): Promise<unknown> {
    return new Promise((resolve) => {
      setTimeout(() => {
        switch (command.type) {
          case 'start_discovery':
            this.state.discovery.isRunning = true;
            this.state.discovery.scanCount++;
            this.emitEvent('discovery_started', command.params);
            resolve({ success: true, message: 'Discovery started' });
            break;

          case 'stop_discovery':
            this.state.discovery.isRunning = false;
            this.emitEvent('discovery_stopped', command.params);
            resolve({ success: true, message: 'Discovery stopped' });
            break;

          case 'list_peers':
            resolve({ peers: this.state.discovery.peers });
            break;

          case 'get_status':
            resolve(this.state);
            break;

          default:
            resolve({ success: true, command: command.type });
        }
      }, 100);
    });
  }

  /**
   * Inicia descoberta de peers
   */
  async startDiscovery(): Promise<void> {
    const command: TermiteCommand = {
      type: 'start_discovery',
      params: {
        timeout: this.config.discoveryConfig.timeout,
        scanInterval: this.config.discoveryConfig.scanInterval,
      },
      commandId: this.generateCommandId(),
      timestamp: new Date(),
    };

    await this.executeCommand(command);
  }

  /**
   * Para descoberta de peers
   */
  async stopDiscovery(): Promise<void> {
    const command: TermiteCommand = {
      type: 'stop_discovery',
      params: {},
      commandId: this.generateCommandId(),
      timestamp: new Date(),
    };

    await this.executeCommand(command);
  }

  /**
   * Obtém lista de peers descobertos
   */
  getPeers() {
    return this.state.discovery.peers;
  }

  /**
   * Obtém estado atual do serviço
   */
  getState(): TermiteServiceState {
    return { ...this.state };
  }

  /**
   * Verifica se está conectado
   */
  isConnected(): boolean {
    return this.state.connected;
  }

  /**
   * Verifica se está inicializado
   */
  isInitialized(): boolean {
    return this.state.initialized;
  }

  /**
   * Registra um listener para um tipo de evento
   */
  onServiceEvent(type: EventType, callback: (data?: unknown) => void): () => void {
    const handler = (event: ServiceEvent) => {
      if (event.type === type) {
        callback(event.data);
      }
    };

    this.on('event', handler);

    // Retornar função para unsubscribe
    return () => {
      this.off('event', handler);
    };
  }

  /**
   * Registra listener para evento de peer descoberto
   */
  onPeerDiscovered(callback: (peerId: string) => void): () => void {
    return this.onServiceEvent('peer_discovered', callback);
  }

  /**
   * Registra listener para evento de peer perdido
   */
  onPeerLost(callback: (peerId: string) => void): () => void {
    return this.onServiceEvent('peer_lost', callback);
  }

  /**
   * Registra listener para erro
   */
  onError(callback: (error: WiFiDirectError) => void): () => void {
    const handler = (error: WiFiDirectError) => {
      callback(error);
    };

    this.on('service-error', handler);

    return () => {
      this.off('service-error', handler);
    };
  }

  /**
   * Emite um evento de serviço
   */
  private emitEvent(type: EventType, data?: unknown): void {
    const event: ServiceEvent = {
      type,
      data,
      timestamp: new Date(),
      eventId: this.generateEventId(),
    };

    this.state.lastUpdated = new Date();
    this.emit('event', event);
  }

  /**
   * Trata erros
   */
  private handleError(
    code: string,
    error: Error,
    context?: string
  ): void {
    const wfdError = new WiFiDirectError(
      context || error.message,
      code,
      { originalError: error }
    );

    this.log(`Error [${code}]: ${wfdError.message}`, wfdError);
    this.emit('service-error', wfdError);
  }

  /**
   * Logging
   */
  private log(message: string, data?: unknown): void {
    if (this.config.logging) {
      console.log(`[TermiteService] ${message}`, data || '');
    }
  }

  /**
   * Gera ID único para comando
   */
  private generateCommandId(): string {
    return `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Gera ID único para evento
   */
  private generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Desconecta do serviço
   */
  async disconnect(): Promise<void> {
    try {
      this.log('Disconnecting from Termite...');

      if (this.socketConnection) {
        this.socketConnection.close();
        this.socketConnection = null;
      }

      this.state.connected = false;
      this.state.initialized = false;

      this.log('Disconnected successfully');
    } catch (error) {
      this.log('Error during disconnect', error);
    }
  }
}

/**
 * Instância singleton do TermiteService
 */
let termiteServiceInstance: TermiteService | null = null;

/**
 * Obter ou criar instância singleton
 */
export function getTermiteService(config?: Partial<AppConfig>): TermiteService {
  if (!termiteServiceInstance) {
    termiteServiceInstance = new TermiteService(config);
  }
  return termiteServiceInstance;
}

/**
 * Resetar instância (para testes)
 */
export function resetTermiteService(): void {
  if (termiteServiceInstance) {
    termiteServiceInstance.disconnect();
    termiteServiceInstance = null;
  }
}
