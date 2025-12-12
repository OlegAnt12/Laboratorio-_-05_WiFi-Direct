/**
 * PeerScanner.tsx
 * 
 * Componente para exibir peers WiFi Direct descobertos.
 * Mostra informações de cada peer: nome, MAC address, força de sinal, etc.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Peer, PeerStatus } from '@types/index';
import { useDiscoveryService } from '@services/AppContext';

/**
 * Props do componente
 */
interface PeerScannerProps {
  /**
   * Callback quando um peer é selecionado
   */
  onPeerSelected?: (peer: Peer) => void;

  /**
   * Mostrar apenas peers com status específico
   */
  filterStatus?: PeerStatus;

  /**
   * RSSI mínimo para exibir peers
   */
  minimumRssi?: number;
}

/**
 * Componente para exibir lista de peers
 */
export function PeerScanner({
  onPeerSelected,
  filterStatus,
  minimumRssi = -100,
}: PeerScannerProps) {
  const discoveryService = useDiscoveryService();
  const [peers, setPeers] = useState<Peer[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  /**
   * Atualiza lista de peers
   */
  const updatePeers = () => {
    let filteredPeers = discoveryService.getPeers();

    // Aplicar filtros
    if (filterStatus) {
      filteredPeers = filteredPeers.filter((p) => p.status === filterStatus);
    }

    if (minimumRssi !== undefined) {
      filteredPeers = filteredPeers.filter((p) => p.signalStrength >= minimumRssi);
    }

    setPeers(filteredPeers);
  };

  /**
   * Inicia varredura de peers
   */
  const startScanning = async () => {
    try {
      setIsScanning(true);
      await discoveryService.startDiscovery();
    } catch (error) {
      console.error('[PeerScanner] Failed to start scanning:', error);
    }
  };

  /**
   * Para varredura de peers
   */
  const stopScanning = async () => {
    try {
      setIsScanning(false);
      await discoveryService.stopDiscovery();
    } catch (error) {
      console.error('[PeerScanner] Failed to stop scanning:', error);
    }
  };

  /**
   * Atualização por pull-to-refresh
   */
  const onRefresh = async () => {
    try {
      setRefreshing(true);
      updatePeers();
      await new Promise((resolve) => setTimeout(resolve, 500));
    } finally {
      setRefreshing(false);
    }
  };

  /**
   * Registra listeners
   */
  useEffect(() => {
    updatePeers();

    const unsubscribePeerDiscovered = discoveryService.onPeerDiscovered(
      (peerId) => {
        console.log('[PeerScanner] Peer discovered:', peerId);
        updatePeers();
      }
    );

    const unsubscribePeerLost = discoveryService.onPeerLost((peerId) => {
      console.log('[PeerScanner] Peer lost:', peerId);
      updatePeers();
    });

    const unsubscribeScanCompleted = discoveryService.onScanCompleted(
      ({ peerCount }) => {
        console.log('[PeerScanner] Scan completed, peers:', peerCount);
        updatePeers();
      }
    );

    return () => {
      unsubscribePeerDiscovered();
      unsubscribePeerLost();
      unsubscribeScanCompleted();
    };
  }, []);

  /**
   * Renderiza item de peer
   */
  const renderPeerItem = ({ item: peer }: { item: Peer }) => {
    const signalStrength = peer.signalStrength;
    const signalPercentage = Math.max(0, Math.min(100, signalStrength + 100));
    const signalColor =
      signalPercentage > 70
        ? '#34C759'
        : signalPercentage > 40
          ? '#FF9500'
          : '#FF3B30';

    return (
      <TouchableOpacity
        style={styles.peerItem}
        onPress={() => onPeerSelected?.(peer)}
        activeOpacity={0.7}
      >
        {/* Header */}
        <View style={styles.peerHeader}>
          <View style={styles.peerInfo}>
            <Text style={styles.peerName} numberOfLines={1}>
              {peer.name || 'Unknown Device'}
            </Text>
            <Text style={styles.peerMac}>{peer.macAddress}</Text>
          </View>
          <View style={styles.statusIndicator}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    peer.status === 'online' ? '#34C759' : '#999999',
                },
              ]}
            />
            <Text style={styles.statusText}>{peer.status}</Text>
          </View>
        </View>

        {/* Signal */}
        <View style={styles.peerMetrics}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Sinal:</Text>
            <View style={styles.signalBar}>
              <View
                style={[
                  styles.signalFill,
                  {
                    width: `${signalPercentage}%`,
                    backgroundColor: signalColor,
                  },
                ]}
              />
            </View>
            <Text style={[styles.metricValue, { color: signalColor }]}>
              {signalStrength} dBm
            </Text>
          </View>

          {peer.estimatedDistance && (
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Distância:</Text>
              <Text style={styles.metricValue}>
                ~{peer.estimatedDistance.toFixed(1)}m
              </Text>
            </View>
          )}

          {peer.deviceModel && (
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Modelo:</Text>
              <Text style={styles.metricValue} numberOfLines={1}>
                {peer.deviceModel}
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <View style={styles.peerFooter}>
          <Text style={styles.lastSeenText}>
            Último avistamento:{' '}
            {peer.lastSeen
              ? new Date(peer.lastSeen).toLocaleTimeString('pt-BR')
              : 'nunca'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  /**
   * Lista vazia
   */
  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>Nenhum Peer Descoberto</Text>
      <Text style={styles.emptyDescription}>
        Pressione o botão abaixo para começar a digitalizar peers WiFi Direct
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Scanning Controls */}
      <View style={styles.controlsSection}>
        {!isScanning ? (
          <TouchableOpacity
            style={[styles.button, styles.startButton]}
            onPress={startScanning}
          >
            <Text style={styles.buttonText}>Iniciar Varredura</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, styles.stopButton]}
            onPress={stopScanning}
          >
            <Text style={styles.buttonText}>Parar Varredura</Text>
          </TouchableOpacity>
        )}

        {isScanning && (
          <View style={styles.scanningIndicator}>
            <ActivityIndicator size="small" color="#007AFF" />
            <Text style={styles.scanningText}>Digitalizando...</Text>
          </View>
        )}
      </View>

      {/* Peer Count */}
      <View style={styles.countSection}>
        <Text style={styles.countText}>
          {peers.length} peer{peers.length !== 1 ? 's' : ''} descoberto
          {peers.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Peer List */}
      <FlatList
        data={peers}
        renderItem={renderPeerItem}
        keyExtractor={(peer) => peer.id}
        ListEmptyComponent={renderEmptyList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        scrollEnabled={true}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

/**
 * Estilos
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  controlsSection: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButton: {
    backgroundColor: '#34C759',
  },
  stopButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  scanningIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#E8F4FF',
    borderRadius: 6,
  },
  scanningText: {
    marginLeft: 8,
    color: '#007AFF',
    fontWeight: '500',
  },
  countSection: {
    backgroundColor: '#F9F9F9',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  countText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  peerItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginVertical: 6,
    marginHorizontal: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  peerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  peerInfo: {
    flex: 1,
    marginRight: 12,
  },
  peerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  peerMac: {
    fontSize: 12,
    color: '#999999',
    fontFamily: 'monospace',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#666666',
    fontWeight: '500',
  },
  peerMetrics: {
    marginTop: 12,
    paddingHorizontal: 12,
  },
  metricItem: {
    marginBottom: 10,
  },
  metricLabel: {
    fontSize: 12,
    color: '#999999',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  signalBar: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
    marginVertical: 4,
  },
  signalFill: {
    height: '100%',
    borderRadius: 3,
  },
  peerFooter: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 8,
  },
  lastSeenText: {
    fontSize: 11,
    color: '#999999',
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
    lineHeight: 20,
  },
});
