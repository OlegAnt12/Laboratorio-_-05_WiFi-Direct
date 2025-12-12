/**
 * App.tsx
 * 
 * Componente raiz da aplicação React Native.
 * Configura navegação, provê contexto global e inicializa serviços.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  SafeAreaView,
  ScrollView,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { AppContextProvider, useAppContext } from '@services/AppContext';

/**
 * Componente principal da aplicação (após contexto)
 */
function AppContent() {
  const { isInitialized, isLoading, error, clearError, startDiscovery } =
    useAppContext();
  const [discoveryActive, setDiscoveryActive] = useState(false);

  useEffect(() => {
    // Mostrar erro se ocorrer
    if (error) {
      Alert.alert('Erro', error.message, [
        {
          text: 'OK',
          onPress: clearError,
        },
      ]);
    }
  }, [error]);

  if (!isInitialized && !isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.title}>Laboratório WiFi Direct</Text>
          <Text style={styles.subtitle}>Inicializando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Laboratório WiFi Direct</Text>
          <Text style={styles.subtitle}>
            Exploração de Descoberta de Dispositivos
          </Text>
        </View>

        {/* Status */}
        <View style={styles.statusSection}>
          <Text style={styles.sectionTitle}>Estado do Serviço</Text>
          <View style={styles.statusItem}>
            <Text style={styles.label}>Inicializado:</Text>
            <Text style={[styles.value, isInitialized && styles.success]}>
              {isInitialized ? '✓ Sim' : '✗ Não'}
            </Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.label}>Descoberta Ativa:</Text>
            <Text style={[styles.value, discoveryActive && styles.success]}>
              {discoveryActive ? '✓ Sim' : '✗ Não'}
            </Text>
          </View>
        </View>

        {/* Loading */}
        {isLoading && (
          <View style={styles.loadingSection}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Processando...</Text>
          </View>
        )}

        {/* Instructions */}
        <View style={styles.instructionsSection}>
          <Text style={styles.sectionTitle}>Instruções</Text>
          <Text style={styles.instructionText}>
            1. Verifique se o Termite Testbed está instalado e em execução
          </Text>
          <Text style={styles.instructionText}>
            2. Pressione "Iniciar Descoberta" para começar a digitalizar peers
            WiFi Direct
          </Text>
          <Text style={styles.instructionText}>
            3. Os peers descobertos serão exibidos abaixo
          </Text>
        </View>

        {/* Peers Section */}
        <View style={styles.peersSection}>
          <Text style={styles.sectionTitle}>Peers Descobertos</Text>
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              Nenhum peer descoberto ainda
            </Text>
          </View>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Informações</Text>
          <Text style={styles.infoText}>
            Esta é a Fase 2 - Implementação Básica do laboratório WiFi Direct
            React Native.
          </Text>
          <Text style={styles.infoText}>
            Exercício I: Descoberta de Dispositivos WiFi Direct via Termite
            Testbed
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Componente raiz com provider
 */
export default function App() {
  return (
    <AppContextProvider config={{ debug: true, logging: true }}>
      <AppContent />
    </AppContextProvider>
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
  content: {
    flex: 1,
    padding: 16,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  statusSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: '#666666',
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  success: {
    color: '#34C759',
  },
  loadingSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666666',
  },
  instructionsSection: {
    backgroundColor: '#E8F4FF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  instructionText: {
    fontSize: 13,
    color: '#0051BA',
    marginBottom: 8,
    lineHeight: 18,
  },
  peersSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#999999',
  },
  infoSection: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  infoText: {
    fontSize: 13,
    color: '#666666',
    marginBottom: 8,
    lineHeight: 18,
  },
});
