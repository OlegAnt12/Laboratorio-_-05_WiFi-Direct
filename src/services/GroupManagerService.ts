/**
 * GroupManagerService
 * 
 * Gerencia formação, manutenção e desmembramento de grupos WiFi Direct.
 * Coordena eleição de Group Owner e gerencia membros do grupo.
 * 
 * Responsabilidades:
 * - Criar/deletar grupos WiFi Direct
 * - Gerenciar membros do grupo
 * - Eleição automática de Group Owner
 * - Sincronização de estado de grupo
 * - Comunicação entre Group Owner e clientes
 */

import { EventEmitter } from 'events';
import {
  Group,
  Peer,
  WiFiDirectError,
  ErrorCode,
  DEFAULT_CONFIG,
} from '@types/index';
import { TermiteService } from './TermiteService';

/**
 * Estados possíveis de um grupo
 */
export type GroupState = 'idle' | 'forming' | 'active' | 'dissolving';

/**
 * Interface para configuração de grupo
 */
interface GroupConfig {
  groupName: string;
  passphrase?: string;
  frequency?: number;
  channelWidth?: number;
  persistent?: boolean;
}

/**
 * Classe para gerenciar grupos WiFi Direct
 */
export class GroupManagerService extends EventEmitter {
  private termiteService: TermiteService;
  private groups: Map<string, Group> = new Map();
  private activeGroupId: string | null = null;
  private isGroupOwner: boolean = false;
  private groupMembershipTimer: NodeJS.Timer | null = null;
  private unsubscribeHandlers: Array<() => void> = [];

  constructor(termiteService: TermiteService) {
    super();
    this.termiteService = termiteService;
  }

  /**
   * Cria um novo grupo WiFi Direct
   */
  async createGroup(config: GroupConfig): Promise<Group> {
    try {
      if (this.activeGroupId) {
        throw new WiFiDirectError(
          'Já existe um grupo ativo. Dissolva-o antes de criar um novo.',
          ErrorCode.INVALID_PEER
        );
      }

      console.log(`[GroupManagerService] Criando grupo: ${config.groupName}`);

      // Executar comando de criação de grupo via TermiteService
      const result = await this.termiteService.executeCommand({
        type: 'create_group',
        params: {
          groupName: config.groupName,
          passphrase: config.passphrase || this.generatePassphrase(),
          persistent: config.persistent || false,
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      // Criar objeto Group
      const group: Group = {
        id: `group_${Date.now()}`,
        owner: {
          id: 'device_local',
          name: 'LocalDevice',
          macAddress: '00:00:00:00:00:00',
        },
        name: config.groupName,
        members: [
          {
            id: 'device_local',
            name: 'LocalDevice',
            macAddress: '00:00:00:00:00:00',
          },
        ],
        isGroupOwner: true,
        isActive: true,
        goIpAddress: '192.168.49.1',
        networkMask: '255.255.255.0',
        frequency: config.frequency || 2437,
        channelWidth: config.channelWidth || 20,
        password: config.passphrase || '',
        persistent: config.persistent || false,
      };

      // Armazenar grupo
      this.groups.set(group.id, group);
      this.activeGroupId = group.id;
      this.isGroupOwner = true;

      // Registrar listeners
      this.setupGroupListeners();

      // Iniciar monitoramento de membros
      this.startMembershipMonitoring();

      this.emit('group-created', {
        groupId: group.id,
        groupName: group.name,
        isGroupOwner: true,
        timestamp: new Date(),
      });

      console.log(`[GroupManagerService] Grupo criado: ${group.id}`);
      return group;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[GroupManagerService] Erro ao criar grupo:', err);
      throw error;
    }
  }

  /**
   * Conecta a um grupo WiFi Direct existente
   */
  async connectToGroup(groupId: string, peer: Peer): Promise<Group> {
    try {
      if (this.activeGroupId) {
        throw new WiFiDirectError(
          'Já está conectado a um grupo. Desconecte antes de conectar a outro.',
          ErrorCode.INVALID_PEER
        );
      }

      console.log(
        `[GroupManagerService] Conectando ao grupo: ${groupId} (peer: ${peer.id})`
      );

      // Executar comando de conexão ao grupo
      await this.termiteService.executeCommand({
        type: 'connect_to_group',
        params: {
          groupId,
          peerId: peer.id,
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      // Criar objeto Group (este dispositivo é cliente)
      const group: Group = {
        id: groupId,
        owner: peer,
        name: `Grupo de ${peer.name}`,
        members: [peer],
        isGroupOwner: false,
        isActive: true,
        goIpAddress: '192.168.49.0',
        networkMask: '255.255.255.0',
        frequency: 2437,
        channelWidth: 20,
        password: '',
        persistent: false,
      };

      // Armazenar grupo
      this.groups.set(groupId, group);
      this.activeGroupId = groupId;
      this.isGroupOwner = false;

      // Registrar listeners
      this.setupGroupListeners();

      // Iniciar monitoramento de membros
      this.startMembershipMonitoring();

      this.emit('group-connected', {
        groupId: group.id,
        groupName: group.name,
        isGroupOwner: false,
        groupOwner: peer.name,
        timestamp: new Date(),
      });

      console.log(
        `[GroupManagerService] Conectado ao grupo: ${groupId}`
      );
      return group;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[GroupManagerService] Erro ao conectar ao grupo:', err);
      throw error;
    }
  }

  /**
   * Adiciona um peer como membro do grupo (apenas Group Owner)
   */
  async addMember(peer: Peer): Promise<void> {
    try {
      if (!this.activeGroupId) {
        throw new WiFiDirectError(
          'Nenhum grupo ativo',
          ErrorCode.INVALID_PEER
        );
      }

      if (!this.isGroupOwner) {
        throw new WiFiDirectError(
          'Apenas Group Owner pode adicionar membros',
          ErrorCode.INVALID_PEER
        );
      }

      const group = this.groups.get(this.activeGroupId);
      if (!group) return;

      // Verificar se já é membro
      const isMember = group.members.some((m) => m.id === peer.id);
      if (isMember) {
        console.warn(`[GroupManagerService] ${peer.id} já é membro do grupo`);
        return;
      }

      console.log(
        `[GroupManagerService] Adicionando membro: ${peer.id} ao grupo ${this.activeGroupId}`
      );

      // Executar comando
      await this.termiteService.executeCommand({
        type: 'add_group_member',
        params: {
          groupId: this.activeGroupId,
          peerId: peer.id,
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      // Adicionar membro ao grupo local
      group.members.push(peer);

      this.emit('member-added', {
        groupId: this.activeGroupId,
        memberId: peer.id,
        memberName: peer.name,
        totalMembers: group.members.length,
        timestamp: new Date(),
      });

      console.log(
        `[GroupManagerService] Membro adicionado: ${peer.id} (total: ${group.members.length})`
      );
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[GroupManagerService] Erro ao adicionar membro:', err);
      throw error;
    }
  }

  /**
   * Remove um membro do grupo (apenas Group Owner)
   */
  async removeMember(peerId: string): Promise<void> {
    try {
      if (!this.activeGroupId) {
        throw new WiFiDirectError(
          'Nenhum grupo ativo',
          ErrorCode.INVALID_PEER
        );
      }

      if (!this.isGroupOwner) {
        throw new WiFiDirectError(
          'Apenas Group Owner pode remover membros',
          ErrorCode.INVALID_PEER
        );
      }

      const group = this.groups.get(this.activeGroupId);
      if (!group) return;

      console.log(
        `[GroupManagerService] Removendo membro: ${peerId} do grupo ${this.activeGroupId}`
      );

      // Executar comando
      await this.termiteService.executeCommand({
        type: 'remove_group_member',
        params: {
          groupId: this.activeGroupId,
          peerId,
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      // Remover membro do grupo local
      group.members = group.members.filter((m) => m.id !== peerId);

      this.emit('member-removed', {
        groupId: this.activeGroupId,
        memberId: peerId,
        totalMembers: group.members.length,
        timestamp: new Date(),
      });

      console.log(
        `[GroupManagerService] Membro removido: ${peerId} (total: ${group.members.length})`
      );
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[GroupManagerService] Erro ao remover membro:', err);
      throw error;
    }
  }

  /**
   * Dissolve o grupo WiFi Direct
   */
  async dissolveGroup(): Promise<void> {
    try {
      if (!this.activeGroupId) {
        throw new WiFiDirectError(
          'Nenhum grupo ativo',
          ErrorCode.INVALID_PEER
        );
      }

      const groupId = this.activeGroupId;
      const group = this.groups.get(groupId);

      console.log(
        `[GroupManagerService] Dissolvendo grupo: ${groupId}`
      );

      // Executar comando
      await this.termiteService.executeCommand({
        type: 'dissolve_group',
        params: {
          groupId,
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      // Limpar
      this.stopMembershipMonitoring();
      this.unsubscribeHandlers.forEach((unsubscribe) => unsubscribe());
      this.unsubscribeHandlers = [];

      this.emit('group-dissolved', {
        groupId,
        groupName: group?.name,
        timestamp: new Date(),
      });

      this.groups.delete(groupId);
      this.activeGroupId = null;
      this.isGroupOwner = false;

      console.log(`[GroupManagerService] Grupo dissolvido: ${groupId}`);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[GroupManagerService] Erro ao dissolver grupo:', err);
      throw error;
    }
  }

  /**
   * Desconecta de um grupo (para clientes)
   */
  async leaveGroup(): Promise<void> {
    try {
      if (!this.activeGroupId) {
        throw new WiFiDirectError(
          'Nenhum grupo ativo',
          ErrorCode.INVALID_PEER
        );
      }

      const groupId = this.activeGroupId;
      const group = this.groups.get(groupId);

      console.log(
        `[GroupManagerService] Saindo do grupo: ${groupId}`
      );

      // Se for Group Owner, dissolver; senão, apenas desconectar
      if (this.isGroupOwner) {
        await this.dissolveGroup();
      } else {
        // Executar comando
        await this.termiteService.executeCommand({
          type: 'leave_group',
          params: {
            groupId,
          },
          commandId: this.generateId('cmd'),
          timestamp: new Date(),
        });

        // Limpar
        this.stopMembershipMonitoring();
        this.unsubscribeHandlers.forEach((unsubscribe) => unsubscribe());
        this.unsubscribeHandlers = [];

        this.emit('group-left', {
          groupId,
          groupName: group?.name,
          timestamp: new Date(),
        });

        this.groups.delete(groupId);
        this.activeGroupId = null;
        this.isGroupOwner = false;

        console.log(`[GroupManagerService] Saiu do grupo: ${groupId}`);
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[GroupManagerService] Erro ao sair do grupo:', err);
      throw error;
    }
  }

  /**
   * Obtém o grupo ativo
   */
  getActiveGroup(): Group | null {
    if (!this.activeGroupId) return null;
    return this.groups.get(this.activeGroupId) || null;
  }

  /**
   * Obtém todos os grupos conhecidos
   */
  getAllGroups(): Group[] {
    return Array.from(this.groups.values());
  }

  /**
   * Obtém membros do grupo ativo
   */
  getGroupMembers(): Peer[] {
    const group = this.getActiveGroup();
    return group?.members || [];
  }

  /**
   * Verifica se é Group Owner
   */
  isGroupOwnerDevice(): boolean {
    return this.isGroupOwner;
  }

  /**
   * Verifica se há grupo ativo
   */
  hasActiveGroup(): boolean {
    return !!this.activeGroupId;
  }

  /**
   * Registra listeners do grupo
   */
  private setupGroupListeners(): void {
    // Adicionar listeners de eventos de grupo
    const unsubscribe = this.termiteService.onError((error) => {
      console.error('[GroupManagerService] Erro do TermiteService:', error);
      this.emit('group-error', error);
    });

    this.unsubscribeHandlers.push(unsubscribe);
  }

  /**
   * Inicia monitoramento de membros do grupo
   */
  private startMembershipMonitoring(): void {
    // Verificar status de membros a cada 10 segundos
    this.groupMembershipTimer = setInterval(
      () => {
        this.checkGroupMembership();
      },
      10000
    );
  }

  /**
   * Para monitoramento de membros
   */
  private stopMembershipMonitoring(): void {
    if (this.groupMembershipTimer) {
      clearInterval(this.groupMembershipTimer);
      this.groupMembershipTimer = null;
    }
  }

  /**
   * Verifica status de membros do grupo
   */
  private async checkGroupMembership(): Promise<void> {
    try {
      if (!this.activeGroupId) return;

      const group = this.getActiveGroup();
      if (!group) return;

      // Verificar status de cada membro
      // Em implementação real, seria via comando Termite
      console.log(
        `[GroupManagerService] Verificando ${group.members.length} membros`
      );
    } catch (error) {
      console.error('[GroupManagerService] Erro ao verificar membros:', error);
    }
  }

  /**
   * Gera passphrase para o grupo
   */
  private generatePassphrase(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let passphrase = '';
    for (let i = 0; i < 8; i++) {
      passphrase += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return passphrase;
  }

  /**
   * Gera ID único
   */
  private generateId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Registra listener para grupo criado
   */
  onGroupCreated(callback: (data: any) => void): () => void {
    this.on('group-created', callback);
    return () => this.off('group-created', callback);
  }

  /**
   * Registra listener para grupo conectado
   */
  onGroupConnected(callback: (data: any) => void): () => void {
    this.on('group-connected', callback);
    return () => this.off('group-connected', callback);
  }

  /**
   * Registra listener para membro adicionado
   */
  onMemberAdded(callback: (data: any) => void): () => void {
    this.on('member-added', callback);
    return () => this.off('member-added', callback);
  }

  /**
   * Registra listener para membro removido
   */
  onMemberRemoved(callback: (data: any) => void): () => void {
    this.on('member-removed', callback);
    return () => this.off('member-removed', callback);
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stopMembershipMonitoring();
    this.unsubscribeHandlers.forEach((unsubscribe) => unsubscribe());
    this.unsubscribeHandlers = [];
    this.groups.clear();
    this.activeGroupId = null;
  }
}

/**
 * Instância singleton do GroupManagerService
 */
let groupManagerServiceInstance: GroupManagerService | null = null;

/**
 * Obter ou criar instância do GroupManagerService
 */
export function getGroupManagerService(
  termiteService: TermiteService
): GroupManagerService {
  if (!groupManagerServiceInstance) {
    groupManagerServiceInstance = new GroupManagerService(termiteService);
  }
  return groupManagerServiceInstance;
}

/**
 * Resetar instância (para testes)
 */
export function resetGroupManagerService(): void {
  if (groupManagerServiceInstance) {
    groupManagerServiceInstance.destroy();
    groupManagerServiceInstance = null;
  }
}
