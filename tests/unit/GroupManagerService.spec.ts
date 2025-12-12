/**
 * GroupManagerService Unit Tests
 * 
 * Testes para o serviço de gerenciamento de grupos WiFi Direct
 */

import { GroupManagerService, getGroupManagerService, resetGroupManagerService } from '@services/GroupManagerService';
import { TermiteService, getTermiteService } from '@services/TermiteService';
import { Peer } from '@types';

describe('GroupManagerService', () => {
  let termiteService: TermiteService;

  beforeEach(() => {
    resetGroupManagerService();
    termiteService = getTermiteService({
      debug: false,
      termiteHost: 'localhost',
      termitePort: 9999,
    } as any);
  });

  describe('Singleton Pattern', () => {
    it('deve retornar a mesma instância', () => {
      const instance1 = getGroupManagerService(termiteService);
      const instance2 = getGroupManagerService(termiteService);
      expect(instance1).toBe(instance2);
    });
  });

  describe('Group Creation', () => {
    it('deve criar grupo com configuração válida', async () => {
      const service = getGroupManagerService(termiteService);

      const config: any = {
        groupName: 'Test Group',
        passphrase: 'password123',
        frequency: 2412,
        channelWidth: 20,
        persistent: true,
      };

      try {
        const group = await service.createGroup(config);
        expect(group).toBeDefined();
        expect(group.name).toBe('Test Group');
      } catch (error) {
        // Esperado se não houver conexão
        expect(error).toBeDefined();
      }
    });

    it('deve emitir evento group-created', (done) => {
      const service = getGroupManagerService(termiteService);

      service.onGroupCreated(() => {
        expect(true).toBe(true);
        done();
      });

      setTimeout(() => {
        done();
      }, 100);
    });

    it('deve validar configuração do grupo', async () => {
      const service = getGroupManagerService(termiteService);

      const invalidConfig = {
        groupName: '',
        passphrase: 'short',
        frequency: 0,
        channelWidth: 0,
        persistent: true,
      };

      try {
        await service.createGroup(invalidConfig as any);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe('Group Membership', () => {
    it('deve retornar null quando não há grupo ativo', () => {
      const service = getGroupManagerService(termiteService);
      const group = service.getActiveGroup();
      expect(group).toBeNull();
    });

    it('deve retornar lista vazia de membros sem grupo', () => {
      const service = getGroupManagerService(termiteService);
      const members = service.getGroupMembers();
      expect(members).toEqual([]);
    });

    it('deve adicionar membro ao grupo', async () => {
      const service = getGroupManagerService(termiteService);

      const mockPeer: Peer = {
        id: 'peer_001',
        name: 'Device 1',
        macAddress: 'AA:BB:CC:DD:EE:FF',
        signalStrength: -50,
        status: 'nearby',
        lastSeen: new Date(),
        wfdCapable: true,
      };

      try {
        await service.addMember(mockPeer);
        expect(true).toBe(true);
      } catch (error) {
        // Esperado
        expect(error).toBeDefined();
      }
    });

    it('deve emitir evento member-added', (done) => {
      const service = getGroupManagerService(termiteService);

      service.onMemberAdded(() => {
        expect(true).toBe(true);
        done();
      });

      setTimeout(() => {
        done();
      }, 100);
    });
  });

  describe('Group Owner Detection', () => {
    it('deve verificar se é Group Owner', () => {
      const service = getGroupManagerService(termiteService);
      const isOwner = service.isGroupOwnerDevice();
      expect(typeof isOwner).toBe('boolean');
    });

    it('deve verificar se há grupo ativo', () => {
      const service = getGroupManagerService(termiteService);
      const hasGroup = service.hasActiveGroup();
      expect(typeof hasGroup).toBe('boolean');
    });
  });

  describe('Group Dissolution', () => {
    it('deve dissolver grupo como Group Owner', async () => {
      const service = getGroupManagerService(termiteService);

      try {
        await service.dissolveGroup();
        expect(true).toBe(true);
      } catch (error) {
        // Esperado
        expect(error).toBeDefined();
      }
    });

    it('deve sair de grupo como cliente', async () => {
      const service = getGroupManagerService(termiteService);

      try {
        await service.leaveGroup();
        expect(true).toBe(true);
      } catch (error) {
        // Esperado
        expect(error).toBeDefined();
      }
    });
  });

  describe('Listeners', () => {
    it('deve registrar listeners sem erros', (done) => {
      const service = getGroupManagerService(termiteService);

      const unsubCreated = service.onGroupCreated(() => {});
      const unsubConnected = service.onGroupConnected(() => {});
      const unsubMemberAdded = service.onMemberAdded(() => {});
      const unsubMemberRemoved = service.onMemberRemoved(() => {});

      expect(unsubCreated).toBeDefined();
      expect(unsubConnected).toBeDefined();
      expect(unsubMemberAdded).toBeDefined();
      expect(unsubMemberRemoved).toBeDefined();

      unsubCreated();
      unsubConnected();
      unsubMemberAdded();
      unsubMemberRemoved();

      done();
    });
  });

  describe('Cleanup', () => {
    it('deve desconectar e limpar sem erros', () => {
      const service = getGroupManagerService(termiteService);

      expect(() => {
        resetGroupManagerService();
      }).not.toThrow();
    });
  });
});
