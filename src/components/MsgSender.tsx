/**
 * MsgSender Component
 * 
 * Componente de interface para envio e exibição de mensagens.
 * Integra com MessagingService para comunicação P2P.
 * 
 * Recursos:
 * - FlatList de mensagens com timestamp e sender info
 * - Input field para digitar nova mensagem
 * - Button para enviar
 * - Status visual de entrega (enviado, entregue, falhou)
 * - Pull-to-refresh para carregar novas mensagens
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Message } from '@types/index';
import { MessagingService } from '@services/index';
import { useAppContext } from '@services/AppContext';
import { getColor } from '@utils/index';

interface MsgSenderProps {
  /**
   * ID do peer para conversa (undefined = broadcast)
   */
  peerId?: string;

  /**
   * Nome do peer/grupo
   */
  peerName?: string;

  /**
   * Callback quando mensagem é enviada
   */
  onMessageSent?: (message: Message) => void;

  /**
   * Callback quando mensagem é recebida
   */
  onMessageReceived?: (message: Message) => void;
}

export const MsgSender: React.FC<MsgSenderProps> = ({
  peerId,
  peerName = 'Peer',
  onMessageSent,
  onMessageReceived,
}) => {
  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Refs
  const flatListRef = useRef<FlatList>(null);
  const unsubscribersRef = useRef<Array<() => void>>([]);

  // Services
  const { messagingService } = useAppContext();

  /**
   * Effect: Carregar mensagens e registrar listeners
   */
  useEffect(() => {
    loadMessages();
    setupListeners();

    return () => {
      unsubscribersRef.current.forEach((unsub) => unsub());
      unsubscribersRef.current = [];
    };
  }, [peerId]);

  /**
   * Carrega mensagens do histórico
   */
  const loadMessages = () => {
    try {
      setLoading(true);

      let msgs: Message[] = [];

      if (peerId) {
        // Conversa com peer específico
        msgs = messagingService.getConversation(peerId);
      } else {
        // Todas as mensagens
        msgs = messagingService.getAllMessages();
      }

      setMessages(msgs);

      // Scroll para o final
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('[MsgSender] Erro ao carregar mensagens:', error);
      Alert.alert('Erro', 'Não foi possível carregar mensagens');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Configura listeners para mensagens
   */
  const setupListeners = () => {
    try {
      // Listener para mensagem recebida
      const unsubReceived = messagingService.onMessageReceived((data) => {
        if (peerId === undefined || data.senderId === peerId) {
          loadMessages();
          onMessageReceived?.(data);
        }
      });

      // Listener para mensagem enviada
      const unsubSent = messagingService.onMessageSent((data) => {
        if (peerId === undefined || data.peerId === peerId) {
          loadMessages();
          onMessageSent?.(data);
        }
      });

      unsubscribersRef.current = [unsubReceived, unsubSent];
    } catch (error) {
      console.error('[MsgSender] Erro ao configurar listeners:', error);
    }
  };

  /**
   * Envia mensagem
   */
  const handleSendMessage = async () => {
    if (!inputText.trim()) {
      Alert.alert('Aviso', 'Digite uma mensagem antes de enviar');
      return;
    }

    try {
      setSending(true);

      if (peerId) {
        // Enviar para peer específico
        await messagingService.sendMessage(peerId, inputText.trim(), 'text');
      } else {
        // Broadcast
        await messagingService.broadcastMessage(inputText.trim(), 'text');
      }

      setInputText('');
      loadMessages();
    } catch (error) {
      console.error('[MsgSender] Erro ao enviar:', error);
      Alert.alert('Erro', 'Falha ao enviar mensagem');
    } finally {
      setSending(false);
    }
  };

  /**
   * Refresh de mensagens
   */
  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await new Promise((resolve) => setTimeout(resolve, 500)); // Simular delay
      loadMessages();
    } finally {
      setRefreshing(false);
    }
  };

  /**
   * Renderiza item de mensagem
   */
  const renderMessageItem = ({ item, index }: { item: Message; index: number }) => {
    const isOwn = item.senderId === 'device_local';
    const statusColor = getStatusColor(item.status);

    return (
      <View
        style={[
          styles.messageContainer,
          isOwn ? styles.ownMessage : styles.otherMessage,
        ]}
      >
        {/* Info do sender */}
        {!isOwn && (
          <Text style={styles.senderName}>{item.senderName}</Text>
        )}

        {/* Bubble da mensagem */}
        <View
          style={[
            styles.messageBubble,
            isOwn ? styles.ownBubble : styles.otherBubble,
          ]}
        >
          <Text style={[styles.messageText, isOwn && styles.ownText]}>
            {item.content}
          </Text>

          {/* Timestamp e status */}
          <View style={styles.messageFooter}>
            <Text style={[styles.timestamp, isOwn && styles.ownTimestamp]}>
              {formatTime(item.timestamp)}
            </Text>
            {isOwn && (
              <Text
                style={[
                  styles.status,
                  { color: statusColor },
                  styles.ownTimestamp,
                ]}
              >
                {getStatusLabel(item.status)}
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  };

  /**
   * Renderiza footer com input
   */
  const renderFooter = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#007AFF" />
        </View>
      );
    }

    return (
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Digite sua mensagem..."
          placeholderTextColor="#999"
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
          editable={!sending}
        />
        <TouchableOpacity
          style={[styles.sendButton, sending && styles.sendButtonDisabled]}
          onPress={handleSendMessage}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.sendButtonText}>Enviar</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  /**
   * Renderiza lista vazia
   */
  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>Nenhuma mensagem ainda</Text>
      <Text style={styles.emptySubtext}>
        {peerId ? `Comece uma conversa com ${peerName}` : 'Envie uma mensagem para começar'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {peerId ? `Chat com ${peerName}` : 'Broadcast'}
        </Text>
        <View style={styles.stats}>
          <Text style={styles.statsText}>
            {messages.length} mensagem{messages.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Message List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessageItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        onEndReached={() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }}
        onEndReachedThreshold={0.1}
      />

      {/* Input Footer */}
      {renderFooter()}
    </View>
  );
};

/**
 * Obtém cor do status
 */
function getStatusColor(status: string): string {
  switch (status) {
    case 'sent':
      return '#999';
    case 'delivered':
      return '#007AFF';
    case 'failed':
      return '#FF3B30';
    default:
      return '#999';
  }
}

/**
 * Obtém label do status
 */
function getStatusLabel(status: string): string {
  switch (status) {
    case 'sending':
      return '⏳';
    case 'sent':
      return '✓';
    case 'delivered':
      return '✓✓';
    case 'failed':
      return '✗';
    default:
      return status;
  }
}

/**
 * Formata timestamp
 */
function formatTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');

  // Menos de 1 minuto
  if (diff < 60000) {
    return 'Agora';
  }

  // Menos de 1 hora
  if (diff < 3600000) {
    const mins = Math.floor(diff / 60000);
    return `${mins}m`;
  }

  // Hoje
  if (diff < 86400000 && date.toDateString() === now.toDateString()) {
    return `${hours}:${minutes}`;
  }

  // Ontem
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `Ontem ${hours}:${minutes}`;
  }

  // Outro dia
  return date.toLocaleDateString('pt-BR');
}

/**
 * Estilos
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },

  header: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    backgroundColor: '#F9F9F9',
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },

  stats: {
    flexDirection: 'row',
  },

  statsText: {
    fontSize: 12,
    color: '#666',
  },

  // Message List
  listContent: {
    paddingVertical: 12,
  },

  messageContainer: {
    paddingHorizontal: 12,
    marginVertical: 6,
    flexDirection: 'row',
  },

  ownMessage: {
    justifyContent: 'flex-end',
  },

  otherMessage: {
    justifyContent: 'flex-start',
  },

  messageBubble: {
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    maxWidth: '75%',
  },

  ownBubble: {
    backgroundColor: '#007AFF',
  },

  otherBubble: {
    backgroundColor: '#E0E0E0',
  },

  senderName: {
    fontSize: 11,
    color: '#666',
    marginBottom: 4,
    marginLeft: 12,
  },

  messageText: {
    fontSize: 14,
    color: '#000',
    lineHeight: 20,
  },

  ownText: {
    color: '#fff',
  },

  messageFooter: {
    flexDirection: 'row',
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  timestamp: {
    fontSize: 11,
    color: '#999',
  },

  ownTimestamp: {
    color: '#fff',
    opacity: 0.7,
  },

  status: {
    fontSize: 11,
    marginLeft: 6,
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },

  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    marginBottom: 8,
  },

  emptySubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },

  // Loading
  loadingContainer: {
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Input
  inputContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#fff',
    gap: 8,
  },

  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#000',
    maxHeight: 100,
  },

  sendButton: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 70,
  },

  sendButtonDisabled: {
    opacity: 0.5,
  },

  sendButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default MsgSender;
