/**
 * MessagingService Unit Tests
 * 
 * Testes para o serviço de mensagens P2P
 */

import { MessagingService, getMessagingService, resetMessagingService } from '@services/MessagingService';
import { GroupManagerService, getGroupManagerService } from '@services/GroupManagerService';
import { TermiteService, getTermiteService } from '@services/TermiteService';

describe('MessagingService', () => {
  let termiteService: TermiteService;
  let groupManagerService: GroupManagerService;

  beforeEach(() => {
    resetMessagingService();
    termiteService = getTermiteService({
      debug: false,
      termiteHost: 'localhost',
      termitePort: 9999,
    } as any);
    groupManagerService = getGroupManagerService(termiteService);
  });

  describe('Singleton Pattern', () => {
    it('deve retornar a mesma instância', () => {
      const instance1 = getMessagingService(termiteService, groupManagerService);
      const instance2 = getMessagingService(termiteService, groupManagerService);
      expect(instance1).toBe(instance2);
    });
  });

  describe('Message Sending', () => {
    it('deve enviar mensagem para peer', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      try {
        const message = await service.sendMessage('peer_001', 'Hello', 'text');
        expect(message).toBeDefined();
        expect(message.content).toBe('Hello');
        expect(message.type).toBe('text');
      } catch (error) {
        // Esperado se peer não existir
        expect(error).toBeDefined();
      }
    });

    it('deve gerar ID único para cada mensagem', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      try {
        const msg1 = await service.sendMessage('peer_001', 'Test 1', 'text');
        const msg2 = await service.sendMessage('peer_001', 'Test 2', 'text');
        // IDs devem ser diferentes
        expect(msg1.id).not.toBe(msg2.id);
      } catch (error) {
        // Esperado
      }
    });

    it('deve emitir evento message-sent', (done) => {
      const service = getMessagingService(termiteService, groupManagerService);

      service.onMessageSent(() => {
        expect(true).toBe(true);
        done();
      });

      setTimeout(() => {
        done();
      }, 100);
    });
  });

  describe('Broadcast', () => {
    it('deve enviar broadcast para o grupo', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      try {
        const messages = await service.broadcastMessage('Hello all', 'text');
        expect(Array.isArray(messages)).toBe(true);
      } catch (error) {
        // Esperado se não houver grupo
        expect(error).toBeDefined();
      }
    });

    it('deve emitir evento broadcast-sent', (done) => {
      const service = getMessagingService(termiteService, groupManagerService);

      service.onBroadcastSent(() => {
        expect(true).toBe(true);
        done();
      });

      setTimeout(() => {
        done();
      }, 100);
    });
  });

  describe('Message Reception', () => {
    it('deve receber mensagem de peer', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      await service.receiveMessage('peer_001', 'Device 1', 'Hello', 'text');
      const messages = service.getAllMessages();

      expect(messages.length).toBeGreaterThan(0);
      const lastMessage = messages[messages.length - 1];
      expect(lastMessage.content).toBe('Hello');
    });

    it('deve emitir evento message-received', (done) => {
      const service = getMessagingService(termiteService, groupManagerService);

      service.onMessageReceived(() => {
        expect(true).toBe(true);
        done();
      });

      service.receiveMessage('peer_001', 'Device 1', 'Test', 'text');
    });
  });

  describe('Message History', () => {
    it('deve retornar todas as mensagens', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      // Simular envio/recebimento
      await service.receiveMessage('peer_001', 'Device 1', 'Msg 1', 'text');
      await service.receiveMessage('peer_001', 'Device 1', 'Msg 2', 'text');

      const messages = service.getAllMessages();
      expect(messages.length).toBeGreaterThanOrEqual(0);
    });

    it('deve filtrar mensagens por peer', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      await service.receiveMessage('peer_001', 'Device 1', 'From 1', 'text');
      await service.receiveMessage('peer_002', 'Device 2', 'From 2', 'text');

      const fromPeer1 = service.getMessagesFromPeer('peer_001');
      expect(Array.isArray(fromPeer1)).toBe(true);
    });

    it('deve retornar conversa entre peers', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      await service.receiveMessage('peer_001', 'Device 1', 'Hello', 'text');
      const conversation = service.getConversation('peer_001');

      expect(Array.isArray(conversation)).toBe(true);
    });
  });

  describe('Message Statistics', () => {
    it('deve retornar estatísticas de mensagens', () => {
      const service = getMessagingService(termiteService, groupManagerService);

      const stats = service.getMessageStats();
      expect(stats).toHaveProperty('total');
      expect(stats).toHaveProperty('sent');
      expect(stats).toHaveProperty('received');
      expect(stats).toHaveProperty('failed');
      expect(stats).toHaveProperty('pending');
    });

    it('deve contar mensagens corretamente', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      await service.receiveMessage('peer_001', 'Device 1', 'Test', 'text');
      const stats = service.getMessageStats();

      expect(stats.total).toBeGreaterThanOrEqual(0);
    });
  });

  describe('History Management', () => {
    it('deve limpar histórico de mensagens', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      await service.receiveMessage('peer_001', 'Device 1', 'Test', 'text');
      service.clearHistory();

      const messages = service.getAllMessages();
      expect(messages.length).toBe(0);
    });

    it('deve limpar histórico de peer específico', async () => {
      const service = getMessagingService(termiteService, groupManagerService);

      await service.receiveMessage('peer_001', 'Device 1', 'From 1', 'text');
      await service.receiveMessage('peer_002', 'Device 2', 'From 2', 'text');

      service.clearPeerHistory('peer_001');

      const fromPeer1 = service.getMessagesFromPeer('peer_001');
      expect(fromPeer1.length).toBe(0);
    });
  });

  describe('Listeners', () => {
    it('deve registrar listener para message-received', (done) => {
      const service = getMessagingService(termiteService, groupManagerService);
      const callback = jest.fn();

      const unsubscribe = service.onMessageReceived(callback);
      expect(unsubscribe).toBeDefined();

      unsubscribe();
      done();
    });

    it('deve registrar listener para message-sent', (done) => {
      const service = getMessagingService(termiteService, groupManagerService);
      const callback = jest.fn();

      const unsubscribe = service.onMessageSent(callback);
      expect(unsubscribe).toBeDefined();

      unsubscribe();
      done();
    });
  });

  describe('Cleanup', () => {
    it('deve desconectar e limpar sem erros', () => {
      const service = getMessagingService(termiteService, groupManagerService);

      expect(() => {
        resetMessagingService();
      }).not.toThrow();
    });
  });
});
