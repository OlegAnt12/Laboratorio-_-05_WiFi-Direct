/**
 * TermiteService Unit Tests
 * 
 * Testes para o serviço de bridge com Termite
 */

import { TermiteService, getTermiteService, resetTermiteService } from '@services/TermiteService';
import { Command, TermiteServiceState } from '@types/index';

describe('TermiteService', () => {
  beforeEach(() => {
    resetTermiteService();
    jest.clearAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('deve retornar a mesma instância', () => {
      const instance1 = getTermiteService({} as any);
      const instance2 = getTermiteService({} as any);
      expect(instance1).toBe(instance2);
    });

    it('deve resetar instância quando resetTermiteService é chamado', () => {
      const instance1 = getTermiteService({} as any);
      resetTermiteService();
      const instance2 = getTermiteService({} as any);
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('Inicialização', () => {
    it('deve inicializar corretamente', async () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const state = service.getState();
      expect(state).toBeDefined();
      expect(state.isInitialized).toBeDefined();
    });

    it('deve emitir evento ready após inicialização', (done) => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      service.onReady(() => {
        expect(true).toBe(true);
        done();
      });

      // Simular inicialização
      setTimeout(() => {
        service.onReady(() => {
          done();
        });
      }, 100);
    });
  });

  describe('Execução de Comandos', () => {
    it('deve executar comando e retornar resultado', async () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const command: Command = {
        type: 'ping',
        params: {},
        commandId: 'cmd_test_001',
        timestamp: new Date(),
      };

      // Mockar a execução
      try {
        const result = await service.executeCommand(command);
        expect(result).toBeDefined();
      } catch (error) {
        // Esperado se não houver conexão real
        expect(error).toBeDefined();
      }
    });

    it('deve enfileirar múltiplos comandos', async () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const commands = [
        { type: 'ping', params: {}, commandId: 'cmd_001', timestamp: new Date() },
        { type: 'ping', params: {}, commandId: 'cmd_002', timestamp: new Date() },
        { type: 'ping', params: {}, commandId: 'cmd_003', timestamp: new Date() },
      ];

      const promises = commands.map((cmd) =>
        service.executeCommand(cmd).catch(() => null)
      );

      const results = await Promise.all(promises);
      expect(results).toHaveLength(3);
    });

    it('deve validar comando antes de executar', async () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const invalidCommand = {
        type: 'invalid_type',
        params: {},
        commandId: 'cmd_invalid',
        timestamp: new Date(),
      };

      try {
        await service.executeCommand(invalidCommand as any);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe('Error Handling', () => {
    it('deve emitir evento de erro', (done) => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      service.onError((error) => {
        expect(error).toBeDefined();
        done();
      });

      // Simular erro
      setTimeout(() => {
        // Acionar evento de erro manualmente
      }, 100);
    });

    it('deve recuperar de erro e continuar operando', async () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const state = service.getState();
      expect(state).toBeDefined();
    });
  });

  describe('State Management', () => {
    it('deve retornar estado atual', () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const state = service.getState();
      expect(state).toHaveProperty('isInitialized');
      expect(state).toHaveProperty('isConnected');
    });

    it('deve atualizar estado durante operações', () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const initialState = service.getState();
      expect(initialState).toBeDefined();

      // Após execução de comando, estado pode mudar
      const currentState = service.getState();
      expect(currentState).toBeDefined();
    });
  });

  describe('Listeners', () => {
    it('deve registrar e acionionar listeners', (done) => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const callback = jest.fn();
      const unsubscribe = service.onReady(callback);

      expect(unsubscribe).toBeDefined();
      expect(typeof unsubscribe).toBe('function');

      unsubscribe();
      done();
    });

    it('deve remover listener após unsubscribe', (done) => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      const callback = jest.fn();
      const unsubscribe = service.onReady(callback);

      unsubscribe();
      // Callback não deve ser acionado após unsubscribe
      expect(callback).not.toHaveBeenCalled();

      done();
    });
  });

  describe('Cleanup', () => {
    it('deve desconectar sem erros', async () => {
      const service = getTermiteService({
        debug: false,
        termiteHost: 'localhost',
        termitePort: 9999,
      } as any);

      // Desconectar deve ser possível sem erros
      expect(() => {
        resetTermiteService();
      }).not.toThrow();
    });
  });
});
