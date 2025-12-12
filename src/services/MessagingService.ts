/**
 * MessagingService
 * 
 * Gerencia troca de mensagens entre peers em um grupo WiFi Direct.
 * Implementa envio, recepção e confirmação de mensagens.
 * 
 * Responsabilidades:
 * - Enviar mensagens para peers
 * - Receber mensagens de peers
 * - Confirmar entrega de mensagens
 * - Armazenar histórico de mensagens
 * - Gerenciar retries para mensagens não entregues
 */

import { EventEmitter } from 'events';
import {
  Message,
  MessageStatus,
  WiFiDirectError,
  ErrorCode,
} from '@types/index';
import { TermiteService } from './TermiteService';
import { GroupManagerService } from './GroupManagerService';

/**
 * Tipos de mensagem suportados
 */
export type MessageType = 'text' | 'file' | 'command' | 'system';

/**
 * Classe para gerenciar mensagens P2P
 */
export class MessagingService extends EventEmitter {
  private termiteService: TermiteService;
  private groupManagerService: GroupManagerService;
  private messages: Map<string, Message> = new Map();
  private messageQueue: Message[] = [];
  private retryAttempts: Map<string, number> = new Map();
  private maxRetries = 3;
  private retryTimer: NodeJS.Timer | null = null;
  private localDeviceId: string = 'device_local';
  private unsubscribeHandlers: Array<() => void> = [];

  constructor(
    termiteService: TermiteService,
    groupManagerService: GroupManagerService
  ) {
    super();
    this.termiteService = termiteService;
    this.groupManagerService = groupManagerService;
  }

  /**
   * Envia uma mensagem para um peer específico
   */
  async sendMessage(peerId: string, content: string, type: MessageType = 'text'): Promise<Message> {
    try {
      const message: Message = {
        id: this.generateId('msg'),
        senderId: this.localDeviceId,
        senderName: 'LocalDevice',
        content,
        timestamp: new Date(),
        status: 'sending',
        type,
        metadata: {
          groupId: this.groupManagerService.getActiveGroup()?.id,
        },
      };

      console.log(
        `[MessagingService] Enviando mensagem para ${peerId}: ${content.substring(0, 50)}...`
      );

      // Adicionar à fila de mensagens
      this.messageQueue.push(message);
      this.messages.set(message.id, message);
      this.retryAttempts.set(message.id, 0);

      // Tentar enviar via TermiteService
      await this.sendMessageViaTermite(message, peerId);

      // Emitir evento
      this.emit('message-sent', {
        messageId: message.id,
        peerId,
        content: content.substring(0, 50) + '...',
        timestamp: new Date(),
      });

      return message;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[MessagingService] Erro ao enviar mensagem:', err);
      throw error;
    }
  }

  /**
   * Envia mensagem para todos os membros do grupo
   */
  async broadcastMessage(content: string, type: MessageType = 'text'): Promise<Message[]> {
    try {
      const group = this.groupManagerService.getActiveGroup();
      if (!group) {
        throw new WiFiDirectError(
          'Nenhum grupo ativo',
          ErrorCode.INVALID_PEER
        );
      }

      console.log(
        `[MessagingService] Enviando broadcast para ${group.members.length} membros`
      );

      const sentMessages: Message[] = [];

      // Enviar para cada membro
      for (const member of group.members) {
        if (member.id !== this.localDeviceId) {
          const message = await this.sendMessage(member.id, content, type);
          sentMessages.push(message);
        }
      }

      this.emit('broadcast-sent', {
        messageCount: sentMessages.length,
        groupId: group.id,
        timestamp: new Date(),
      });

      return sentMessages;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[MessagingService] Erro ao fazer broadcast:', err);
      throw error;
    }
  }

  /**
   * Recebe uma mensagem de um peer
   */
  async receiveMessage(
    senderId: string,
    senderName: string,
    content: string,
    type: MessageType = 'text'
  ): Promise<void> {
    try {
      const message: Message = {
        id: this.generateId('msg'),
        senderId,
        senderName,
        content,
        timestamp: new Date(),
        status: 'delivered',
        type,
        metadata: {
          groupId: this.groupManagerService.getActiveGroup()?.id,
        },
      };

      // Armazenar mensagem
      this.messages.set(message.id, message);

      console.log(
        `[MessagingService] Mensagem recebida de ${senderName}: ${content.substring(0, 50)}...`
      );

      // Enviar confirmação de entrega
      await this.sendDeliveryConfirmation(senderId, message.id);

      // Emitir evento
      this.emit('message-received', {
        messageId: message.id,
        senderId,
        senderName,
        content: content.substring(0, 50) + '...',
        timestamp: message.timestamp,
      });
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('[MessagingService] Erro ao receber mensagem:', err);
      throw error;
    }
  }

  /**
   * Envia confirmação de entrega
   */
  private async sendDeliveryConfirmation(peerId: string, messageId: string): Promise<void> {
    try {
      await this.termiteService.executeCommand({
        type: 'send_message',
        params: {
          peerId,
          messageId,
          content: JSON.stringify({
            type: 'delivery-confirmation',
            messageId,
          }),
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('[MessagingService] Erro ao enviar confirmação:', error);
    }
  }

  /**
   * Envia mensagem via TermiteService
   */
  private async sendMessageViaTermite(message: Message, peerId: string): Promise<void> {
    try {
      const result = await this.termiteService.executeCommand({
        type: 'send_message',
        params: {
          peerId,
          messageId: message.id,
          content: message.content,
          type: message.type,
        },
        commandId: this.generateId('cmd'),
        timestamp: new Date(),
      });

      // Atualizar status
      message.status = 'sent';
      this.messages.set(message.id, message);

      console.log(`[MessagingService] Mensagem enviada: ${message.id}`);
    } catch (error) {
      // Adicionar à fila de retry
      const attempts = this.retryAttempts.get(message.id) || 0;
      if (attempts < this.maxRetries) {
        this.retryAttempts.set(message.id, attempts + 1);
        console.warn(
          `[MessagingService] Falha ao enviar, retry ${attempts + 1}/${this.maxRetries}`
        );
      } else {
        message.status = 'failed';
        this.messages.set(message.id, message);
        console.error('[MessagingService] Mensagem falhou após retries');
      }
      throw error;
    }
  }

  /**
   * Confirma recebimento de mensagem
   */
  confirmDelivery(messageId: string): void {
    const message = this.messages.get(messageId);
    if (message) {
      message.status = 'delivered';
      this.messages.set(messageId, message);
      console.log(
        `[MessagingService] Entrega confirmada: ${messageId}`
      );
    }
  }

  /**
   * Obtém todas as mensagens
   */
  getAllMessages(): Message[] {
    return Array.from(this.messages.values()).sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );
  }

  /**
   * Obtém mensagens de um peer específico
   */
  getMessagesFromPeer(peerId: string): Message[] {
    return Array.from(this.messages.values())
      .filter((m) => m.senderId === peerId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  /**
   * Obtém mensagens de um peer para o local (enviadas)
   */
  getMessagesToPeer(peerId: string): Message[] {
    return Array.from(this.messages.values())
      .filter((m) => m.metadata?.peerId === peerId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  /**
   * Obtém histórico de conversa com um peer
   */
  getConversation(peerId: string): Message[] {
    const incoming = this.getMessagesFromPeer(peerId);
    const outgoing = this.getMessagesToPeer(peerId);
    const combined = [...incoming, ...outgoing];
    return combined.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  /**
   * Obtém estatísticas de mensagens
   */
  getMessageStats(): {
    total: number;
    sent: number;
    received: number;
    failed: number;
    pending: number;
  } {
    const messages = Array.from(this.messages.values());
    return {
      total: messages.length,
      sent: messages.filter((m) => m.status === 'sent').length,
      received: messages.filter((m) => m.senderId !== this.localDeviceId).length,
      failed: messages.filter((m) => m.status === 'failed').length,
      pending: messages.filter((m) => m.status === 'sending').length,
    };
  }

  /**
   * Limpa histórico de mensagens
   */
  clearHistory(): void {
    this.messages.clear();
    this.messageQueue = [];
    this.retryAttempts.clear();
    console.log('[MessagingService] Histórico de mensagens limpo');
  }

  /**
   * Limpa mensagens de um peer específico
   */
  clearPeerHistory(peerId: string): void {
    const toDelete: string[] = [];
    this.messages.forEach((msg, id) => {
      if (msg.senderId === peerId || msg.metadata?.peerId === peerId) {
        toDelete.push(id);
      }
    });
    toDelete.forEach((id) => this.messages.delete(id));
    console.log(`[MessagingService] Histórico de ${peerId} limpo`);
  }

  /**
   * Registra listener para mensagem recebida
   */
  onMessageReceived(callback: (data: any) => void): () => void {
    this.on('message-received', callback);
    return () => this.off('message-received', callback);
  }

  /**
   * Registra listener para mensagem enviada
   */
  onMessageSent(callback: (data: any) => void): () => void {
    this.on('message-sent', callback);
    return () => this.off('message-sent', callback);
  }

  /**
   * Registra listener para broadcast
   */
  onBroadcastSent(callback: (data: any) => void): () => void {
    this.on('broadcast-sent', callback);
    return () => this.off('broadcast-sent', callback);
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
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
      this.retryTimer = null;
    }
    this.unsubscribeHandlers.forEach((unsubscribe) => unsubscribe());
    this.unsubscribeHandlers = [];
    this.messages.clear();
    this.messageQueue = [];
    this.retryAttempts.clear();
  }
}

/**
 * Instância singleton do MessagingService
 */
let messagingServiceInstance: MessagingService | null = null;

/**
 * Obter ou criar instância do MessagingService
 */
export function getMessagingService(
  termiteService: TermiteService,
  groupManagerService: GroupManagerService
): MessagingService {
  if (!messagingServiceInstance) {
    messagingServiceInstance = new MessagingService(termiteService, groupManagerService);
  }
  return messagingServiceInstance;
}

/**
 * Resetar instância (para testes)
 */
export function resetMessagingService(): void {
  if (messagingServiceInstance) {
    messagingServiceInstance.destroy();
    messagingServiceInstance = null;
  }
}
