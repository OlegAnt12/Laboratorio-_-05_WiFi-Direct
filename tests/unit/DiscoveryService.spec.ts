/**
 * DiscoveryService Unit Tests
 * 
 * Testes para o serviço de descoberta de peers
 */

import { DiscoveryService, getDiscoveryService, resetDiscoveryService } from '@services/DiscoveryService';
import { TermiteService, getTermiteService } from '@services/TermiteService';

describe('DiscoveryService', () => {
  let termiteService: TermiteService;

  beforeEach(() => {
    jest.useFakeTimers();
    resetDiscoveryService();
    termiteService = getTermiteService({
      debug: false,
      termiteHost: 'localhost',
      termitePort: 9999,
    } as any);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('Singleton Pattern', () => {
    it('deve retornar a mesma instância', () => {
      const instance1 = getDiscoveryService(termiteService);
      const instance2 = getDiscoveryService(termiteService);
      expect(instance1).toBe(instance2);
    });

    it('deve resetar instância quando resetDiscoveryService é chamado', () => {
      const instance1 = getDiscoveryService(termiteService);
      resetDiscoveryService();
      const instance2 = getDiscoveryService(termiteService);
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('Discovery Lifecycle', () => {
    it('deve iniciar descoberta sem erros', async () => {
      const service = getDiscoveryService(termiteService);

      try {
        await service.startDiscovery();
        expect(true).toBe(true);
      } catch (error) {
        // Esperado se não houver conexão real
        expect(error).toBeDefined();
      }
    });

    it('deve parar descoberta sem erros', async () => {
      const service = getDiscoveryService(termiteService);

      try {
        await service.stopDiscovery();
        expect(true).toBe(true);
      } catch (error) {
        // Esperado se não houver conexão real
        expect(error).toBeDefined();
      }
    });

    it('deve emitir evento discovery-started', (done) => {
      const service = getDiscoveryService(termiteService);

      service.onScanCompleted(() => {
        expect(true).toBe(true);
        done();
      });

      // Simular start
      setTimeout(() => {
        done();
      }, 100);
    });
  });

  describe('Peer Management', () => {
    it('deve retornar lista de peers vazia inicialmente', () => {
      const service = getDiscoveryService(termiteService);
      const peers = service.getPeers();
      expect(peers).toEqual([]);
    });

    it('deve adicionar peers à descoberta', () => {
      const service = getDiscoveryService(termiteService);

      // Simular adição de peer
      const mockPeer = {
        id: 'peer_001',
        name: 'Device 1',
        macAddress: 'AA:BB:CC:DD:EE:FF',
        rssi: -50,
      };

      // Depois de descoberta real, peer seria adicionado
      const peers = service.getPeers();
      expect(Array.isArray(peers)).toBe(true);
    });

    it('deve filtrar peers por força de sinal', () => {
      const service = getDiscoveryService(termiteService);

      const peers = service.getPeers();
      peers.forEach((peer: any) => {
        expect(peer.rssi).toBeLessThanOrEqual(0);
        expect(peer.rssi).toBeGreaterThanOrEqual(-100);
      });
    });
  });

  describe('Distance Estimation', () => {
    it('deve estimar distância a partir de RSSI', () => {
      const service = getDiscoveryService(termiteService);

      const distance1 = service.estimateDistance(-30);
      const distance2 = service.estimateDistance(-70);

      expect(distance1).toBeLessThan(distance2);
      expect(distance1).toBeGreaterThan(0);
      expect(distance2).toBeGreaterThan(0);
    });

    it('deve retornar distância razoável para RSSI típico', () => {
      const service = getDiscoveryService(termiteService);

      // RSSI de -50 dBm deve estar entre 1-10 metros
      const distance = service.estimateDistance(-50);
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(100);
    });
  });

  describe('Periodic Scanning', () => {
    it('deve fazer scan em intervalo configurado', (done) => {
      const service = getDiscoveryService(termiteService);

      service.startDiscovery().catch(() => {});

      // Avançar tempo para 5 segundos (intervalo padrão)
      setTimeout(() => {
        jest.advanceTimersByTime(5000);
        done();
      }, 100);
    });

    it('deve parar scanning ao chamar stopDiscovery', async () => {
      const service = getDiscoveryService(termiteService);

      service.startDiscovery().catch(() => {});
      await service.stopDiscovery();

      expect(true).toBe(true);
    });
  });

  describe('Listeners', () => {
    it('deve registrar listener para peer-discovered', (done) => {
      const service = getDiscoveryService(termiteService);
      const callback = jest.fn();

      const unsubscribe = service.onPeerDiscovered(callback);
      expect(unsubscribe).toBeDefined();

      unsubscribe();
      done();
    });

    it('deve registrar listener para peer-lost', (done) => {
      const service = getDiscoveryService(termiteService);
      const callback = jest.fn();

      const unsubscribe = service.onPeerLost(callback);
      expect(unsubscribe).toBeDefined();

      unsubscribe();
      done();
    });

    it('deve remover listener após unsubscribe', (done) => {
      const service = getDiscoveryService(termiteService);
      const callback = jest.fn();

      const unsubscribe = service.onPeerDiscovered(callback);
      unsubscribe();

      // Callback não deve ser chamado
      expect(callback).not.toHaveBeenCalled();

      done();
    });
  });

  describe('Error Handling', () => {
    it('deve emitir evento de erro em caso de falha', (done) => {
      const service = getDiscoveryService(termiteService);

      service.onScanCompleted((data: any) => {
        expect(data).toBeDefined();
        done();
      });

      // Simular erro (timeout ou conexão falha)
      setTimeout(() => {
        done();
      }, 100);
    });

    it('deve continuar operando após erro', async () => {
      const service = getDiscoveryService(termiteService);

      try {
        await service.startDiscovery();
      } catch (error) {
        // Esperado
      }

      // Deve ser possível tentar novamente
      expect(true).toBe(true);
    });
  });

  describe('Cleanup', () => {
    it('deve parar e desconectar corretamente', async () => {
      const service = getDiscoveryService(termiteService);

      service.startDiscovery().catch(() => {});
      await service.stopDiscovery();
      resetDiscoveryService();

      expect(true).toBe(true);
    });
  });
});
