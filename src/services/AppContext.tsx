/**
 * AppContext
 * 
 * Contexto React global para compartilhar TermiteService e DiscoveryService
 * entre todos os componentes da aplicação.
 * 
 * Responsabilidades:
 * - Prover acesso ao TermiteService
 * - Prover acesso ao DiscoveryService
 * - Gerenciar inicialização de serviços
 * - Emitir eventos de mudanças de estado
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import {
  TermiteService,
  DiscoveryService,
  GroupManagerService,
  MessagingService,
  getTermiteService,
  getDiscoveryService,
  getGroupManagerService,
  getMessagingService,
} from '@services/index';
import { TermiteServiceState, WiFiDirectError, AppConfig, DEFAULT_CONFIG } from '@types';

/**
 * Interface do contexto
 */
interface AppContextValue {
  // Serviços
  termiteService: TermiteService | null;
  discoveryService: DiscoveryService | null;
  groupManagerService: GroupManagerService | null;
  messagingService: MessagingService | null;

  // Estado
  isInitialized: boolean;
  isLoading: boolean;
  error: WiFiDirectError | null;
  serviceState: TermiteServiceState | null;

  // Ações
  initialize: () => Promise<void>;
  startDiscovery: () => Promise<void>;
  stopDiscovery: () => Promise<void>;
  clearError: () => void;
}

/**
 * Criar contexto
 */
const AppContext = createContext<AppContextValue | undefined>(undefined);

/**
 * Provider component
 */
interface AppContextProviderProps {
  children: ReactNode;
  config?: Partial<AppConfig>;
}

export function AppContextProvider({
  children,
  config = {},
}: AppContextProviderProps) {
  const [termiteService, setTermiteService] = useState<TermiteService | null>(null);
  const [discoveryService, setDiscoveryService] = useState<DiscoveryService | null>(
    null
  );
  const [groupManagerService, setGroupManagerService] = useState<GroupManagerService | null>(
    null
  );
  const [messagingService, setMessagingService] = useState<MessagingService | null>(
    null
  );
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<WiFiDirectError | null>(null);
  const [serviceState, setServiceState] = useState<TermiteServiceState | null>(null);

  /**
   * Inicializa serviços na montagem do componente
   */
  useEffect(() => {
    const initializeServices = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Criar TermiteService
        const termite = getTermiteService({ ...DEFAULT_CONFIG, ...config });
        await termite.initialize();

        setTermiteService(termite);

        // Criar DiscoveryService
        const discovery = getDiscoveryService(termite);
        setDiscoveryService(discovery);

        // Criar GroupManagerService
        const groupManager = getGroupManagerService(termite);
        setGroupManagerService(groupManager);

        // Criar MessagingService
        const messaging = getMessagingService(termite, groupManager);
        setMessagingService(messaging);

        // Registrar listeners
        termite.onError((err: any) => {
          console.error('[AppContext] Service error:', err);
          setError(err);
        });

        // Atualizar estado
        setServiceState(termite.getState());
        setIsInitialized(true);

        console.log('[AppContext] Services initialized successfully');
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        console.error('[AppContext] Failed to initialize services:', error);
        setError(
          error instanceof WiFiDirectError
            ? error
            : new WiFiDirectError(error.message, 'INITIALIZATION_FAILED')
        );
      } finally {
        setIsLoading(false);
      }
    };

    initializeServices();

    // Cleanup
    return () => {
      // Não desconectar na desmontagem para manter os serviços durante navegação
    };
  }, []);

  /**
   * Inicializa serviços
   */
  const initialize = async () => {
    if (isInitialized || !termiteService) {
      return;
    }

    try {
      setIsLoading(true);
      await termiteService.initialize();
      setIsInitialized(true);
    } catch (err) {
      const error =
        err instanceof WiFiDirectError
          ? err
          : new WiFiDirectError(
              err instanceof Error ? err.message : 'Unknown error',
              'INITIALIZATION_FAILED'
            );
      setError(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Inicia descoberta
   */
  const startDiscovery = async () => {
    if (!discoveryService || !isInitialized) {
      throw new Error('Services not initialized');
    }

    try {
      setIsLoading(true);
      await discoveryService.startDiscovery();
    } catch (err) {
      const error =
        err instanceof WiFiDirectError
          ? err
          : new WiFiDirectError(
              err instanceof Error ? err.message : 'Unknown error',
              'DISCOVERY_START_FAILED'
            );
      setError(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Para descoberta
   */
  const stopDiscovery = async () => {
    if (!discoveryService) {
      return;
    }

    try {
      setIsLoading(true);
      await discoveryService.stopDiscovery();
    } catch (err) {
      const error =
        err instanceof WiFiDirectError
          ? err
          : new WiFiDirectError(
              err instanceof Error ? err.message : 'Unknown error',
              'DISCOVERY_STOP_FAILED'
            );
      setError(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Limpa erro
   */
  const clearError = () => {
    setError(null);
  };

  const value: AppContextValue = {
    termiteService,
    discoveryService,
    groupManagerService,
    messagingService,
    isInitialized,
    isLoading,
    error,
    serviceState,
    initialize,
    startDiscovery,
    stopDiscovery,
    clearError,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/**
 * Hook para usar o contexto
 */
export function useAppContext(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext deve ser usado dentro de AppContextProvider');
  }
  return context;
}

/**
 * Hook para usar TermiteService
 */
export function useTermiteService(): TermiteService {
  const { termiteService } = useAppContext();
  if (!termiteService) {
    throw new Error('TermiteService not initialized');
  }
  return termiteService;
}

/**
 * Hook para usar DiscoveryService
 */
export function useDiscoveryService(): DiscoveryService {
  const { discoveryService } = useAppContext();
  if (!discoveryService) {
    throw new Error('DiscoveryService not initialized');
  }
  return discoveryService;
}

/**
 * Hook para usar GroupManagerService
 */
export function useGroupManagerService(): GroupManagerService {
  const { groupManagerService } = useAppContext();
  if (!groupManagerService) {
    throw new Error('GroupManagerService not initialized');
  }
  return groupManagerService;
}

/**
 * Hook para usar MessagingService
 */
export function useMessagingService(): MessagingService {
  const { messagingService } = useAppContext();
  if (!messagingService) {
    throw new Error('MessagingService not initialized');
  }
  return messagingService;
}
