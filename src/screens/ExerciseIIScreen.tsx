/**
 * Exercise II Screen
 * 
 * Tela interativa para o Exercício II: Comunicação Avançada
 * 
 * Permite:
 * - Criar grupos WiFi Direct
 * - Conectar a grupos existentes
 * - Visualizar membros do grupo
 * - Trocar mensagens P2P
 * - Broadcast para todos os membros
 * - Monitora estado da conexão
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
  SectionList,
  RefreshControl,
} from 'react-native';
import { Message } from '@types/index';
import { useAppContext } from '@services/AppContext';
import { MsgSender } from '@components/index';
import { Logger } from '@utils/index';

const logger = new Logger('[ExerciseIIScreen]');

interface Member {
  id: string;
  name: string;
  ip?: string;
  port?: number;
  status: 'connected' | 'disconnected' | 'connecting';
}

export const ExerciseIIScreen: React.FC = () => {
  // Services
  const { groupManagerService, messagingService } = useAppContext();

  // State - Group
  const [hasActiveGroup, setHasActiveGroup] = useState(false);
  const [isGroupOwner, setIsGroupOwner] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [members, setMembers] = useState<Member[]>([]);

  // State - UI
  const [tab, setTab] = useState<'info' | 'members' | 'messages'>('info');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeer, setSelectedPeer] = useState<string | null>(null);

  // State - Stats
  const [stats, setStats] = useState({
    messagesTotal: 0,
    messagesSent: 0,
    messagesReceived: 0,
    messagesFailed: 0,
  });

  // Refs
  const unsubscribersRef = useRef<Array<() => void>>([]);

  /**
   * Effect: Carregar estado e listeners
   */
  useEffect(() => {
    loadGroupState();
    setupListeners();

    return () => {
      unsubscribersRef.current.forEach((unsub) => unsub());
      unsubscribersRef.current = [];
    };
  }, []);

  /**
   * Effect: Atualizar stats
   */
  useEffect(() => {
    const interval = setInterval(updateStats, 2000);
    updateStats();
    return () => clearInterval(interval);
  }, []);

  /**
   * Carrega estado do grupo
   */
  const loadGroupState = () => {
    try {
      const group = groupManagerService.getActiveGroup();
      const isOwner = groupManagerService.isGroupOwnerDevice();
      const hasGroup = groupManagerService.hasActiveGroup();

      setHasActiveGroup(hasGroup);
      setIsGroupOwner(isOwner);

      if (group) {
        setActiveGroupId(group.id);
        setGroupName(group.name);
        setMembers(
          group.members.map((peer) => ({
            id: peer.id,
            name: peer.name,
            ip: peer.ipAddress,
            port: peer.port,
            status: 'connected',
          }))
        );
      } else {
        setMembers([]);
      }

      updateStats();
      logger.info('Estado do grupo carregado');
    } catch (error) {
      logger.error('Erro ao carregar estado', error);
    }
  };

  /**
   * Configura listeners
   */
  const setupListeners = () => {
    try {
      // Listener para grupo criado
      const unsubGroupCreated = groupManagerService.onGroupCreated((data) => {
        logger.info('Grupo criado:', data);
        loadGroupState();
      });

      // Listener para grupo conectado
      const unsubGroupConnected = groupManagerService.onGroupConnected((data) => {
        logger.info('Grupo conectado:', data);
        loadGroupState();
      });

      // Listener para membro adicionado
      const unsubMemberAdded = groupManagerService.onMemberAdded((data) => {
        logger.info('Membro adicionado:', data);
        loadGroupState();
      });

      // Listener para membro removido
      const unsubMemberRemoved = groupManagerService.onMemberRemoved((data) => {
        logger.info('Membro removido:', data);
        loadGroupState();
      });

      unsubscribersRef.current = [
        unsubGroupCreated,
        unsubGroupConnected,
        unsubMemberAdded,
        unsubMemberRemoved,
      ];
    } catch (error) {
      logger.error('Erro ao configurar listeners', error);
    }
  };

  /**
   * Atualiza estatísticas
   */
  const updateStats = () => {
    const msgStats = messagingService.getMessageStats();
    setStats({
      messagesTotal: msgStats.total,
      messagesSent: msgStats.sent,
      messagesReceived: msgStats.received,
      messagesFailed: msgStats.failed,
    });
  };

  /**
   * Cria novo grupo
   */
  const handleCreateGroup = async () => {
    try {
      setLoading(true);

      const config = {
        groupName: `WiFi-Direct-${Date.now()}`,
        passphrase: 'lab12345',
        frequency: 2412,
        channelWidth: 20,
        persistent: true,
      };

      await groupManagerService.createGroup(config);

      Alert.alert('Sucesso', 'Grupo WiFi Direct criado com sucesso!');
      loadGroupState();
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Erro ao criar grupo', err);
      Alert.alert('Erro', `Falha ao criar grupo: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Dissolve grupo (apenas Group Owner)
   */
  const handleDissolveGroup = async () => {
    if (!isGroupOwner) {
      Alert.alert('Aviso', 'Apenas o Group Owner pode dissolver o grupo');
      return;
    }

    Alert.alert(
      'Confirmar',
      'Tem certeza que deseja dissolver o grupo?',
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Dissolver',
          onPress: async () => {
            try {
              setLoading(true);
              await groupManagerService.dissolveGroup();
              Alert.alert('Sucesso', 'Grupo dissolvido');
              loadGroupState();
            } catch (error) {
              const err = error instanceof Error ? error : new Error(String(error));
              Alert.alert('Erro', `Falha ao dissolver: ${err.message}`);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  /**
   * Sai do grupo (apenas cliente)
   */
  const handleLeaveGroup = async () => {
    if (isGroupOwner) {
      Alert.alert('Aviso', 'Use "Dissolver Grupo" para sair como Group Owner');
      return;
    }

    Alert.alert(
      'Confirmar',
      'Tem certeza que deseja sair do grupo?',
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Sair',
          onPress: async () => {
            try {
              setLoading(true);
              await groupManagerService.leaveGroup();
              Alert.alert('Sucesso', 'Saiu do grupo');
              loadGroupState();
            } catch (error) {
              const err = error instanceof Error ? error : new Error(String(error));
              Alert.alert('Erro', `Falha ao sair: ${err.message}`);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  /**
   * Renderiza aba de informações do grupo
   */
  const renderInfoTab = () => (
    <View style={styles.tabContent}>
      {/* Status */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status do Grupo</Text>

        {!hasActiveGroup ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Nenhum grupo ativo</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleCreateGroup}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.buttonText}>Criar Grupo</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Detalhes do grupo */}
            <View style={styles.detailRow}>
              <Text style={styles.label}>Nome:</Text>
              <Text style={styles.value}>{groupName}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>ID:</Text>
              <Text style={styles.value}>{activeGroupId?.substring(0, 12)}...</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>Role:</Text>
              <Text style={[styles.value, { color: isGroupOwner ? '#FF9500' : '#007AFF' }]}>
                {isGroupOwner ? 'Group Owner' : 'Client'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>Membros:</Text>
              <Text style={styles.value}>{members.length}</Text>
            </View>

            {/* Actions */}
            <View style={styles.actionRow}>
              {isGroupOwner ? (
                <TouchableOpacity
                  style={[styles.button, styles.dangerButton]}
                  onPress={handleDissolveGroup}
                  disabled={loading}
                >
                  <Text style={styles.buttonText}>Dissolver Grupo</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.button, styles.dangerButton]}
                  onPress={handleLeaveGroup}
                  disabled={loading}
                >
                  <Text style={styles.buttonText}>Sair do Grupo</Text>
                </TouchableOpacity>
              )}
            </View>
          </>
        )}
      </View>

      {/* Mensagens Stats */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Estatísticas de Mensagens</Text>

        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.messagesTotal}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#34C759' }]}>
              {stats.messagesSent}
            </Text>
            <Text style={styles.statLabel}>Enviadas</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#007AFF' }]}>
              {stats.messagesReceived}
            </Text>
            <Text style={styles.statLabel}>Recebidas</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#FF3B30' }]}>
              {stats.messagesFailed}
            </Text>
            <Text style={styles.statLabel}>Falhas</Text>
          </View>
        </View>
      </View>
    </View>
  );

  /**
   * Renderiza aba de membros
   */
  const renderMembersTab = () => (
    <View style={styles.tabContent}>
      {members.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Nenhum membro no grupo</Text>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Membros do Grupo ({members.length})</Text>

          {members.map((member, index) => (
            <TouchableOpacity
              key={member.id}
              style={[
                styles.memberItem,
                index !== members.length - 1 && styles.memberItemBorder,
                selectedPeer === member.id && styles.memberItemSelected,
              ]}
              onPress={() => setSelectedPeer(member.id === selectedPeer ? null : member.id)}
            >
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.name}</Text>
                <Text style={styles.memberId}>{member.id.substring(0, 12)}...</Text>
                {member.ip && (
                  <Text style={styles.memberIp}>{member.ip}:{member.port}</Text>
                )}
              </View>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      member.status === 'connected'
                        ? '#34C759'
                        : member.status === 'connecting'
                        ? '#FF9500'
                        : '#999',
                  },
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  /**
   * Renderiza aba de mensagens
   */
  const renderMessagesTab = () => {
    if (!hasActiveGroup) {
      return (
        <View style={styles.tabContent}>
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Nenhum grupo ativo</Text>
            <Text style={styles.emptySubtext}>
              Crie ou conecte a um grupo para trocar mensagens
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.messagingContainer}>
        <MsgSender
          peerId={selectedPeer || undefined}
          peerName={
            selectedPeer
              ? members.find((m) => m.id === selectedPeer)?.name || 'Peer'
              : 'Grupo'
          }
        />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Exercício II - Comunicação Avançada</Text>
        <Text style={styles.headerSubtitle}>Grupos WiFi Direct e P2P Messaging</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {(['info', 'members', 'messages'] as const).map((tabName) => (
          <TouchableOpacity
            key={tabName}
            style={[
              styles.tab,
              tab === tabName && styles.tabActive,
            ]}
            onPress={() => setTab(tabName)}
          >
            <Text
              style={[
                styles.tabLabel,
                tab === tabName && styles.tabLabelActive,
              ]}
            >
              {tabName === 'info' && 'Informações'}
              {tabName === 'members' && 'Membros'}
              {tabName === 'messages' && 'Mensagens'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {tab === 'info' && renderInfoTab()}
      {tab === 'members' && renderMembersTab()}
      {tab === 'messages' && renderMessagesTab()}
    </View>
  );
};

/**
 * Estilos
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },

  header: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#666',
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },

  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },

  tabActive: {
    borderBottomColor: '#007AFF',
  },

  tabLabel: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500',
  },

  tabLabelActive: {
    color: '#007AFF',
  },

  // Content
  tabContent: {
    flex: 1,
    padding: 12,
  },

  messagingContainer: {
    flex: 1,
  },

  // Cards
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },

  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 24,
  },

  emptyText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#999',
    marginBottom: 8,
  },

  emptySubtext: {
    fontSize: 12,
    color: '#CCC',
  },

  // Details
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E0E0E0',
  },

  label: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },

  value: {
    fontSize: 12,
    color: '#000',
    fontWeight: '600',
  },

  // Actions
  actionRow: {
    marginTop: 12,
    gap: 8,
  },

  primaryButton: {
    backgroundColor: '#007AFF',
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 12,
  },

  button: {
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },

  dangerButton: {
    backgroundColor: '#FF3B30',
  },

  buttonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  statItem: {
    alignItems: 'center',
  },

  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },

  statLabel: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },

  // Members
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },

  memberItemBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#E0E0E0',
  },

  memberItemSelected: {
    backgroundColor: '#F0F0F0',
  },

  memberInfo: {
    flex: 1,
  },

  memberName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },

  memberId: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },

  memberIp: {
    fontSize: 10,
    color: '#CCC',
    marginTop: 2,
    fontFamily: 'monospace',
  },

  statusBadge: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: 12,
  },
});

export default ExerciseIIScreen;
