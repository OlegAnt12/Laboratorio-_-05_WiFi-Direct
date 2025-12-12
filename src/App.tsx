/**
 * App.tsx
 * 
 * Componente raiz da aplicação React Native.
 * Configura navegação entre exercícios, provê contexto global e inicializa serviços.
 * 
 * Exercícios:
 * - Exercício I: Descoberta de Peers WiFi Direct
 * - Exercício II: Grupos WiFi Direct e P2P Messaging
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
  TouchableOpacity,
} from 'react-native';
import { AppContextProvider, useAppContext } from '@services/AppContext';
import { ExerciseIScreen, ExerciseIIScreen } from '@screens/index';

type ExerciseType = 'menu' | 'exercise-i' | 'exercise-ii';

/**
 * Componente de menu principal
 */
function MenuScreen({ onSelectExercise }: { onSelectExercise: (exercise: ExerciseType) => void }) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Laboratório WiFi Direct</Text>
          <Text style={styles.subtitle}>Fase 2 & 3: Descoberta e Comunicação Avançada</Text>
        </View>

        {/* Exercícios */}
        <View style={styles.exerciseCard}>
          <View style={styles.exerciseHeader}>
            <Text style={styles.exerciseTitle}>Exercício I</Text>
            <Text style={styles.exerciseBadge}>Fase 2</Text>
          </View>
          <Text style={styles.exerciseDescription}>
            Descoberta de Peers WiFi Direct
          </Text>
          <Text style={styles.exerciseDetails}>
            Digitalizar e descobrir dispositivos WiFi Direct próximos usando o Termite Testbed.
            Visualizar informações de peers como MAC, RSSI e distância estimada.
          </Text>
          <TouchableOpacity
            style={styles.exerciseButton}
            onPress={() => onSelectExercise('exercise-i')}
          >
            <Text style={styles.buttonText}>Iniciar Exercício I</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.exerciseCard}>
          <View style={styles.exerciseHeader}>
            <Text style={styles.exerciseTitle}>Exercício II</Text>
            <Text style={[styles.exerciseBadge, { backgroundColor: '#FF9500' }]}>Fase 3</Text>
          </View>
          <Text style={styles.exerciseDescription}>
            Grupos WiFi Direct e P2P Messaging
          </Text>
          <Text style={styles.exerciseDetails}>
            Criar grupos WiFi Direct, gerenciar membros, e trocar mensagens entre peers.
            Implementar comunicação P2P com confirmação de entrega.
          </Text>
          <TouchableOpacity
            style={styles.exerciseButton}
            onPress={() => onSelectExercise('exercise-ii')}
          >
            <Text style={styles.buttonText}>Iniciar Exercício II</Text>
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Sobre este Laboratório</Text>
          <Text style={styles.infoText}>
            Laboratório prático de WiFi Direct em React Native com integração ao Termite Testbed.
          </Text>
          <Text style={styles.infoText}>
            • Fase 1: Conceitos Fundamentais{'\n'}
            • Fase 2: Implementação Básica (Descoberta){'\n'}
            • Fase 3: Comunicação Avançada (Grupos e P2P){'\n'}
            • Fase 4: Cenários e Testes (Em desenvolvimento)
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Componente com botão de voltar
 */
function ExerciseScreen({
  exercise,
  onBack,
}: {
  exercise: ExerciseType;
  onBack: () => void;
}) {
  return (
    <View style={styles.exerciseContainer}>
      {exercise === 'exercise-i' && <ExerciseIScreen />}
      {exercise === 'exercise-ii' && <ExerciseIIScreen />}

      {/* Botão voltar */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={onBack}
      >
        <Text style={styles.backButtonText}>← Menu</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Componente principal da aplicação (após contexto)
 */
function AppContent() {
  const { isInitialized, isLoading, error, clearError } = useAppContext();
  const [currentExercise, setCurrentExercise] = useState<ExerciseType>('menu');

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

  // Renderizar exercício selecionado ou menu
  if (currentExercise === 'menu') {
    return <MenuScreen onSelectExercise={(exercise) => setCurrentExercise(exercise)} />;
  }

  return (
    <ExerciseScreen
      exercise={currentExercise}
      onBack={() => setCurrentExercise('menu')}
    />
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

  exerciseContainer: {
    flex: 1,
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

  // Exercise Cards
  exerciseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },

  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  exerciseTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },

  exerciseBadge: {
    backgroundColor: '#34C759',
    color: '#FFFFFF',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
    overflow: 'hidden',
  },

  exerciseDescription: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },

  exerciseDetails: {
    fontSize: 13,
    color: '#666666',
    lineHeight: 18,
    marginBottom: 12,
  },

  exerciseButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  // Info Card
  infoCard: {
    backgroundColor: '#F0F8FF',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },

  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },

  infoText: {
    fontSize: 13,
    color: '#666666',
    lineHeight: 18,
    marginBottom: 8,
  },

  // Back Button
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#007AFF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    zIndex: 10,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
