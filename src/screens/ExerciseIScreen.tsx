/**
 * ExerciseIScreen.tsx
 * 
 * Tela do Exercício I - Descoberta de Dispositivos WiFi Direct
 * 
 * Objetivo: Explorar descoberta de peers P2P usando Termite Testbed
 * Tarefas:
 * 1. Iniciar/parar varredura de peers
 * 2. Visualizar peers descobertos
 * 3. Analisar força de sinal e distância estimada
 * 4. Observar mudanças de estado de peers
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  SafeAreaView,
  ScrollView,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { PeerScanner } from '@components/PeerScanner';
import { useAppContext } from '@services/AppContext';
import { Peer } from '@types/index';

/**
 * Tela do Exercício I
 */
export function ExerciseIScreen() {
  const { discoveryService, isInitialized } = useAppContext();
  const [selectedPeer, setSelectedPeer] = useState<Peer | null>(null);
  const [statistics, setStatistics] = useState({
    totalScans: 0,
    totalPeersFound: 0,
    averageSignal: 0,
  });

  /**
   * Atualiza estatísticas
   */
  const updateStatistics = () => {
    if (!discoveryService) return;

    const state = discoveryService.getState();
    const peers = state.peers;

    const totalPeers = peers.length;
    const averageSignal =
      totalPeers > 0
        ? Math.round(peers.reduce((sum, p) => sum + p.signalStrength, 0) / totalPeers)
        : 0;

    setStatistics({
      totalScans: state.scanCount,
      totalPeersFound: totalPeers,
      averageSignal,
    });
  };

  /**
   * Registra listeners para atualizações
   */
  useEffect(() => {
    if (!discoveryService) return;

    updateStatistics();

    const unsubscribeScanCompleted = discoveryService.onScanCompleted(() => {
      updateStatistics();
    });

    return () => {
      unsubscribeScanCompleted();
    };
  }, [discoveryService]);

  /**
   * Trata peer selecionado
   */
  const handlePeerSelected = (peer: Peer) => {
    setSelectedPeer(peer);

    const message = `
Nome: ${peer.name || 'Unknown'}
MAC: ${peer.macAddress}
Sinal: ${peer.signalStrength} dBm
Status: ${peer.status}
Modelo: ${peer.deviceModel || 'Desconhecido'}
Distância: ${peer.estimatedDistance?.toFixed(1)}m
Último avistamento: ${new Date(peer.lastSeen).toLocaleTimeString('pt-BR')}
    `.trim();

    Alert.alert('Detalhes do Peer', message);
  };

  /**
   * Abre instruções
   */
  const showInstructions = () => {
    Alert.alert(
      'Instruções do Exercício I',
      `
Descoberta de Dispositivos WiFi Direct

Objetivo: Aprender como peers WiFi Direct são descobertos e gerenciados através do Termite Testbed.

Passos:
1. Pressione "Iniciar Varredura" para começar a digitalizar peers
2. Observe a lista de peers descobertos abaixo
3. Clique em um peer para ver seus detalhes
4. Analise a força do sinal (dBm) e distância estimada
5. Pressione "Parar Varredura" quando terminar

Conceitos:
- Peers: Dispositivos WiFi Direct descobertos
- Sinal (dBm): Força de sinal, quanto maior melhor
- Distância: Estimada baseada em força de sinal
- Status: online/offline indica se está alcançável

Observações úteis:
- Peers com -70dBm ou superior têm sinal bom
- Peers offline podem voltar online (timeout de 30s)
- Cada varredura leva ~5 segundos
      `,
      [{ text: 'OK' }]
    );
  };

  if (!isInitialized) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.loadingText}>Inicializando serviços...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} nestedScrollEnabled={true}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>Exercício I</Text>
            <Text style={styles.subtitle}>
              Descoberta de Dispositivos WiFi Direct
            </Text>
          </View>
          <TouchableOpacity
            style={styles.helpButton}
            onPress={showInstructions}
          >
            <Text style={styles.helpButtonText}>?</Text>
          </TouchableOpacity>
        </View>

        {/* Statistics */}
        <View style={styles.statisticsSection}>
          <Text style={styles.sectionTitle}>Estatísticas</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{statistics.totalScans}</Text>
              <Text style={styles.statLabel}>Varreduras</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{statistics.totalPeersFound}</Text>
              <Text style={styles.statLabel}>Peers Encontrados</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{statistics.averageSignal}</Text>
              <Text style={styles.statLabel}>Sinal Médio (dBm)</Text>
            </View>
          </View>
        </View>

        {/* Selected Peer Info */}
        {selectedPeer && (
          <View style={styles.selectedPeerSection}>
            <Text style={styles.sectionTitle}>Peer Selecionado</Text>
            <View style={styles.selectedPeerCard}>
              <View style={styles.selectedPeerHeader}>
                <View>
                  <Text style={styles.selectedPeerName}>
                    {selectedPeer.name || 'Unknown Device'}
                  </Text>
                  <Text style={styles.selectedPeerMac}>
                    {selectedPeer.macAddress}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedPeer(null)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.selectedPeerDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status:</Text>
                  <Text
                    style={[
                      styles.detailValue,
                      selectedPeer.status === 'online'
                        ? styles.onlineText
                        : styles.offlineText,
                    ]}
                  >
                    {selectedPeer.status}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Sinal:</Text>
                  <Text style={styles.detailValue}>
                    {selectedPeer.signalStrength} dBm
                  </Text>
                </View>

                {selectedPeer.estimatedDistance && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Distância:</Text>
                    <Text style={styles.detailValue}>
                      ~{selectedPeer.estimatedDistance.toFixed(1)}m
                    </Text>
                  </View>
                )}

                {selectedPeer.deviceModel && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Modelo:</Text>
                    <Text style={styles.detailValue}>{selectedPeer.deviceModel}</Text>
                  </View>
                )}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Último avistamento:</Text>
                  <Text style={styles.detailValue}>
                    {new Date(selectedPeer.lastSeen).toLocaleTimeString('pt-BR')}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Peer Scanner */}
        <View style={styles.peerScannerSection}>
          <Text style={styles.sectionTitle}>Peers Descobertos</Text>
          <View style={styles.peerScannerContainer}>
            <PeerScanner
              onPeerSelected={handlePeerSelected}
              filterStatus="online"
              minimumRssi={-100}
            />
          </View>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Sobre o Exercício</Text>
          <Text style={styles.infoText}>
            Este exercício demonstra como descobrir e monitorar dispositivos WiFi
            Direct usando o Termite Testbed. Você aprenderá sobre:
          </Text>
          <View style={styles.infoBullets}>
            <Text style={styles.infoBullet}>
              • Descoberta de peers P2P usando varredura WiFi Direct
            </Text>
            <Text style={styles.infoBullet}>
              • Interpretação de força de sinal (dBm) para estimar proximidade
            </Text>
            <Text style={styles.infoBullet}>
              • Rastreamento de estado de peers (online/offline)
            </Text>
            <Text style={styles.infoBullet}>
              • Uso de Termite para emular cenários de rede
            </Text>
          </View>
        </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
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
  scrollView: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666666',
  },
  header: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
  },
  helpButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  helpButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666666',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  statisticsSection: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginHorizontal: 8,
    marginTop: 12,
    marginBottom: 12,
    borderRadius: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
  selectedPeerSection: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginHorizontal: 8,
    marginBottom: 12,
    borderRadius: 8,
  },
  selectedPeerCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  selectedPeerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  selectedPeerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  selectedPeerMac: {
    fontSize: 12,
    color: '#999999',
    fontFamily: 'monospace',
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 20,
    color: '#999999',
  },
  selectedPeerDetails: {
    paddingHorizontal: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 13,
    color: '#666666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  onlineText: {
    color: '#34C759',
  },
  offlineText: {
    color: '#FF3B30',
  },
  peerScannerSection: {
    backgroundColor: '#FFFFFF',
    margin: 8,
    marginBottom: 12,
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  peerScannerContainer: {
    height: 500,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    marginHorizontal: -16,
    marginTop: 12,
  },
  infoSection: {
    backgroundColor: '#F0F8FF',
    padding: 16,
    marginHorizontal: 8,
    marginBottom: 24,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#0051BA',
  },
  infoText: {
    fontSize: 14,
    color: '#0051BA',
    lineHeight: 20,
    marginBottom: 12,
  },
  infoBullets: {
    paddingLeft: 8,
  },
  infoBullet: {
    fontSize: 13,
    color: '#0051BA',
    lineHeight: 20,
    marginBottom: 8,
  },
});
