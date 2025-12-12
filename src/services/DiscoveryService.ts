/**
 * DiscoveryService
 * 
 * Gerencia a descoberta de peers WiFi Direct usando o TermiteService.
 * Mantém o estado de peers descobertos e gerencia o ciclo de vida da descoberta.
 * 
 * Responsabilidades:
 * - Iniciar/parar descoberta de peers
 * - Manter lista de peers descobertos
 * - Filtrar peers por critérios
 * - Emitir eventos de descoberta
 * - Estimar distância baseada em RSSI
 */

import { EventEmitter } from 'events';
import {
  Peer,
  PeerStatus,
  DiscoveryConfig,
  DiscoveryState,
  WiFiDirectError,
  ErrorCode,
  DEFAULT_CONFIG,
} from '@types';
import { TermiteService } from './TermiteService';

/**
 * Classe para gerenciar descoberta de peers
 */
export class DiscoveryService extends EventEmitter {
  private termiteService: TermiteService;
  private state: DiscoveryState;
  private config: DiscoveryConfig;
  private discoveryTimer: NodeJS.Timer | null = null;
  private peerTimeoutTimer: NodeJS.Timer | null = null;
  private unsubscribeHandlers: Array<() => void> = [];

  constructor(
    termiteService: TermiteService,
    config: Partial<DiscoveryConfig> = {}
  ) {
    super();
    this.termiteService = termiteService;
    this.config = { ...DEFAULT_CONFIG.discoveryConfig, ...config };
    this.state = this.initializeState();
  }

  /**
   * Inicializa o estado de descoberta
   */
  private initializeState(): DiscoveryState {
    return {
      isRunning: false,
      peers: [],
      lastScanTime: new Date(),
      scanCount: 0,
    };
  }

  /**
   * Inicia descoberta de peers
   */
  async startDiscovery(): Promise<void> {
    try {
      if (this.state.isRunning) {
        console.warn('[DiscoveryService] Discovery is already running');
        return;
      }

      if (!this.termiteService.isInitialized()) {
        throw new WiFiDirectError(
          'TermiteService not initialized',
          ErrorCode.SERVICE_NOT_INITIALIZED
        );
      }

      console.log('[DiscoveryService] Starting discovery...');

      // Executar primeira descoberta imediatamente
      await this.performScan();

      // Configurar scanning periódico
      this.discoveryTimer = setInterval(
        () => {
          this.performScan().catch((error) => {
            console.error('[DiscoveryService] Scan error:', error);
          });
        },
        this.config.scanInterval
      );

      // Configurar detecção de peers offline
      this.peerTimeoutTimer = setInterval(
        () => {
          this.checkPeerTimeouts();
        },
        this.config.timeout / 2
      );

      this.state.isRunning = true;

      // Registrar listeners do TermiteService
      const unsubscribePeerDiscovered = this.termiteService.onPeerDiscovered(
        (peerId) => this.handlePeerDiscovered(peerId)
      );

      const unsubscribePeerLost = this.termiteService.onPeerLost((peerId) =>
        this.handlePeerLost(peerId)
      );

      this.unsubscribeHandlers.push(
        unsubscribePeerDiscovered,
        unsubscribePeerLost
      );

      this.emit('discovery-started', { timestamp: new Date() });
      console.log('[DiscoveryService] Discovery started successfully');
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[DiscoveryService] Failed to start discovery:', err);
      this.emit('discovery-error', err);
      throw error;
    }
  }

  /**
   * Para descoberta de peers
   */
  async stopDiscovery(): Promise<void> {
    try {
      console.log('[DiscoveryService] Stopping discovery...');

      this.state.isRunning = false;

      if (this.discoveryTimer) {
        clearInterval(this.discoveryTimer as any);
        this.discoveryTimer = null;
      }

      if (this.peerTimeoutTimer) {
        clearInterval(this.peerTimeoutTimer as any);
        this.peerTimeoutTimer = null;
      }

      // Limpar listeners
      this.unsubscribeHandlers.forEach((unsubscribe) => unsubscribe());
      this.unsubscribeHandlers = [];

      await this.termiteService.executeCommand({
        type: 'stop_discovery',
        params: {},
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      this.emit('discovery-stopped', { timestamp: new Date() });
      console.log('[DiscoveryService] Discovery stopped');
    } catch (error) {
      console.error('[DiscoveryService] Error stopping discovery:', error);
      throw error;
    }
  }

  /**
   * Executa uma varredura de descoberta
   */
  private async performScan(): Promise<void> {
    try {
      const startTime = Date.now();

      // Executar comando via TermiteService
      await this.termiteService.executeCommand({
        type: 'start_discovery',
        params: {
          timeout: this.config.timeout,
          wfdOnly: this.config.wfdOnly,
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      const duration = Date.now() - startTime;
      this.state.lastScanTime = new Date();
      this.state.scanCount++;

      console.log(
        `[DiscoveryService] Scan completed in ${duration}ms, found ${this.state.peers.length} peers`
      );

      this.emit('scan-completed', {
        peerCount: this.state.peers.length,
        duration,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('[DiscoveryService] Scan error:', error);
      this.emit('scan-error', error);
    }
  }

  /**
   * Trata evento de peer descoberto
   */
  private handlePeerDiscovered(peerId: string): void {
    console.log(`[DiscoveryService] Peer discovered: ${peerId}`);

    const existingPeer = this.state.peers.find((p) => p.id === peerId);

    if (existingPeer) {
      // Atualizar peer existente
      existingPeer.status = 'nearby';
      existingPeer.lastSeen = new Date();
    }

    this.emit('peer-discovered', { peerId, timestamp: new Date() });
  }

  /**
   * Trata evento de peer perdido
   */
  private handlePeerLost(peerId: string): void {
    console.log(`[DiscoveryService] Peer lost: ${peerId}`);

    const peer = this.state.peers.find((p) => p.id === peerId);
    if (peer) {
      peer.status = 'lost';
    }

    this.emit('peer-lost', { peerId, timestamp: new Date() });
  }

  /**
   * Verifica timeouts de peers
   */
  private checkPeerTimeouts(): void {
    const now = new Date();
    const timeoutMs = this.config.timeout;

    this.state.peers.forEach((peer) => {
      const timeSinceLastSeen = now.getTime() - peer.lastSeen.getTime();

      if (timeSinceLastSeen > timeoutMs && peer.status === 'nearby') {
        console.log(
          `[DiscoveryService] Peer timeout: ${peer.id} (${timeSinceLastSeen}ms > ${timeoutMs}ms)`
        );
        peer.status = 'lost';
        this.emit('peer-timeout', { peerId: peer.id, timestamp: now });
      }
    });
  }

  /**
   * Obtém todos os peers descobertos
   */
  getPeers(): Peer[] {
    return [...this.state.peers];
  }

  /**
   * Obtém peers com status específico
   */
  getPeersByStatus(status: PeerStatus): Peer[] {
    return this.state.peers.filter((p) => p.status === status);
  }

  /**
   * Filtra peers por força de sinal mínima
   */
  filterBySignalStrength(minimumRssi: number): Peer[] {
    return this.state.peers.filter(
      (p) => p.signalStrength >= minimumRssi && p.status === 'nearby'
    );
  }

  /**
   * Obtém peer por ID
   */
  getPeerById(peerId: string): Peer | undefined {
    return this.state.peers.find((p) => p.id === peerId);
  }

  /**
   * Adiciona peer à lista
   */
  addPeer(peer: Peer): void {
    const existingIndex = this.state.peers.findIndex((p) => p.id === peer.id);

    if (existingIndex === -1) {
      this.state.peers.push(peer);
      console.log(`[DiscoveryService] Added peer: ${peer.id}`);
    } else {
      // Atualizar peer existente
      this.state.peers[existingIndex] = peer;
      console.log(`[DiscoveryService] Updated peer: ${peer.id}`);
    }
  }

  /**
   * Remove peer da lista
   */
  removePeer(peerId: string): void {
    const index = this.state.peers.findIndex((p) => p.id === peerId);
    if (index !== -1) {
      this.state.peers.splice(index, 1);
      console.log(`[DiscoveryService] Removed peer: ${peerId}`);
    }
  }

  /**
   * Estima distância baseada em RSSI
   * Usando modelo de propagação livre (Free Space Path Loss)
   *
   * Fórmula: distance = 10^((txPower - rssi) / (10 * n))
   * Onde n é o path loss exponent (típico: 2 em espaço livre)
   */
  estimateDistance(rssi: number, txPower: number = -40): number {
    const n = 2; // Path loss exponent
    const distance = Math.pow(10, (txPower - rssi) / (10 * n));
    return Math.round(distance * 100) / 100; // Arredondar para 2 casas decimais
  }

  /**
   * Retorna estado atual de descoberta
   */
  getState(): DiscoveryState {
    return {
      isRunning: this.state.isRunning,
      peers: [...this.state.peers],
      lastScanTime: new Date(this.state.lastScanTime),
      scanCount: this.state.scanCount,
    };
  }

  /**
   * Verifica se descoberta está ativa
   */
  isRunning(): boolean {
    return this.state.isRunning;
  }

  /**
   * Registra listener para peer descoberto
   */
  onPeerDiscovered(callback: (peerId: string) => void): () => void {
    const handler = (event: { peerId: string; timestamp: Date }) => {
      callback(event.peerId);
    };
    this.on('peer-discovered', handler);
    return () => this.off('peer-discovered', handler);
  }

  /**
   * Registra listener para peer perdido
   */
  onPeerLost(callback: (peerId: string) => void): () => void {
    const handler = (event: { peerId: string; timestamp: Date }) => {
      callback(event.peerId);
    };
    this.on('peer-lost', handler);
    return () => this.off('peer-lost', handler);
  }

  /**
   * Registra listener para scan completo
   */
  onScanCompleted(
    callback: (data: { peerCount: number; duration: number }) => void
  ): () => void {
    const handler = (event: {
      peerCount: number;
      duration: number;
      timestamp: Date;
    }) => {
      callback({ peerCount: event.peerCount, duration: event.duration });
    };
    this.on('scan-completed', handler);
    return () => this.off('scan-completed', handler);
  }

  /**
   * Gera ID único
   */
  private generateId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stopDiscovery().catch((error) => {
      console.error('[DiscoveryService] Error during destroy:', error);
    });
  }
}

/**
 * Instância singleton do DiscoveryService
 */
let discoveryServiceInstance: DiscoveryService | null = null;

/**
 * Obter ou criar instância do DiscoveryService
 */
export function getDiscoveryService(
  termiteService: TermiteService,
  config?: Partial<DiscoveryConfig>
): DiscoveryService {
  if (!discoveryServiceInstance) {
    discoveryServiceInstance = new DiscoveryService(termiteService, config);
  }
  return discoveryServiceInstance;
}

/**
 * Resetar instância (para testes)
 */
export function resetDiscoveryService(): void {
  if (discoveryServiceInstance) {
    discoveryServiceInstance.destroy();
    discoveryServiceInstance = null;
  }
}
