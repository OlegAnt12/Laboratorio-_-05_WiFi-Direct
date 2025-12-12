/**
 * Type Definitions for WiFi Direct Laboratory
 * Defines all TypeScript interfaces and types used in the project
 */

// ============================================================================
// DEVICE & PEER TYPES
// ============================================================================

/**
 * Representa um dispositivo descoberto via WiFi Direct
 */
export interface Peer {
  /** ID único do dispositivo (MAC address ou similar) */
  id: string;

  /** Nome do dispositivo */
  name: string;

  /** Endereço MAC */
  macAddress: string;

  /** Força do sinal em dBm (-100 a 0) */
  signalStrength: number;

  /** Status atual do dispositivo */
  status: PeerStatus;

  /** Timestamp da última vez que foi visto */
  lastSeen: Date;

  /** Modelo do dispositivo */
  deviceModel?: string;

  /** Suporta WiFi Direct */
  wfdCapable: boolean;

  /** Distância estimada em metros */
  estimatedDistance?: number;
}

/**
 * Estados possíveis de um peer
 */
export type PeerStatus = 
  | 'nearby'      // Descoberto e próximo
  | 'connected'   // Conectado ao dispositivo local
  | 'lost'        // Fora de alcance
  | 'unavailable' // Não existe mais;

// ============================================================================
// GROUP TYPES
// ============================================================================

/**
 * Representa um grupo WiFi Direct
 */
export interface Group {
  /** ID único do grupo */
  id: string;

  /** ID do Group Owner */
  owner: string;

  /** Nome do grupo (SSID) */
  name: string;

  /** Membros do grupo */
  members: Peer[];

  /** Se o dispositivo local é GO */
  isGroupOwner: boolean;

  /** Se o grupo está ativo */
  isActive: boolean;

  /** Endereço IP do GO */
  goIpAddress: string;

  /** Máscara de rede */
  networkMask: string;

  /** Timestamp de criação */
  createdAt: Date;

  /** Frequência do canal WiFi */
  frequency: number;

  /** Largura do canal em MHz */
  channelWidth: number;

  /** Senha do grupo */
  password?: string;

  /** Se é um grupo persistente */
  persistent: boolean;
}

/**
 * Requisição de formação de grupo
 */
export interface GroupFormationRequest {
  /** ID do peer a conectar */
  peerId: string;

  /** Preferência do GO (0-15) */
  goIntent: number;

  /** Configuração de rede customizada */
  networkConfig?: {
    ssid?: string;
    password?: string;
  };
}

// ============================================================================
// MESSAGE TYPES
// ============================================================================

/**
 * Mensagem P2P enviada entre dispositivos
 */
export interface Message {
  /** ID único da mensagem */
  id: string;

  /** ID do dispositivo remetente */
  senderId: string;

  /** Nome do remetente */
  senderName: string;

  /** Conteúdo da mensagem */
  content: string;

  /** Timestamp do envio */
  timestamp: Date;

  /** Status de entrega */
  status: MessageStatus;

  /** Tipo de mensagem */
  type: MessageType;

  /** Metadados adicionais */
  metadata?: Record<string, unknown>;
}

/**
 * Status de entrega de mensagem
 */
export type MessageStatus = 
  | 'sending'   // Em processo de envio
  | 'sent'      // Enviada com sucesso
  | 'delivered' // Entregue ao destinatário
  | 'failed';   // Falha no envio

/**
 * Tipo de mensagem
 */
export type MessageType = 
  | 'text'      // Texto simples
  | 'data'      // Dados binários
  | 'command'   // Comando de sistema
  | 'file';     // Compartilhamento de arquivo

// ============================================================================
// DISCOVERY & SCANNING TYPES
// ============================================================================

/**
 * Parâmetros para descoberta de peers
 */
export interface DiscoveryConfig {
  /** Timeout em segundos */
  timeout: number;

  /** Intervalo de scan em milisegundos */
  scanInterval: number;

  /** Só encontrar dispositivos WFD capazes */
  wfdOnly: boolean;

  /** Força mínima de sinal aceitável (dBm) */
  minimumSignalStrength: number;
}

/**
 * Estado da descoberta
 */
export interface DiscoveryState {
  /** Se discovery está ativa */
  isRunning: boolean;

  /** Peers descobertos até agora */
  peers: Peer[];

  /** Timestamp do último scan */
  lastScanTime: Date;

  /** Número de scans realizados */
  scanCount: number;
}

// ============================================================================
// SERVICE STATE TYPES
// ============================================================================

/**
 * Estado geral do serviço Termite
 */
export interface TermiteServiceState {
  /** Se o serviço está inicializado */
  initialized: boolean;

  /** Se conectado ao Termite daemon */
  connected: boolean;

  /** Estado da descoberta */
  discovery: DiscoveryState;

  /** Grupos ativos */
  activeGroups: Group[];

  /** Dispositivo local */
  localDevice: LocalDeviceInfo;

  /** Últimas mensagens recebidas */
  messages: Message[];

  /** Erro atual, se houver */
  error?: string;

  /** Timestamp da última atualização */
  lastUpdated: Date;
}

/**
 * Informações do dispositivo local
 */
export interface LocalDeviceInfo {
  /** ID do dispositivo local */
  id: string;

  /** Nome do dispositivo */
  name: string;

  /** Endereço MAC */
  macAddress: string;

  /** Modelo Android */
  androidModel: string;

  /** Versão Android */
  androidVersion: number;

  /** Se WiFi Direct está habilitado */
  wfdEnabled: boolean;
}

// ============================================================================
// COMMAND & EVENT TYPES
// ============================================================================

/**
 * Comando para executar no Termite
 */
export interface TermiteCommand {
  /** Tipo do comando */
  type: CommandType;

  /** Parâmetros do comando */
  params: Record<string, unknown>;

  /** ID único para tracking */
  commandId: string;

  /** Timestamp de criação */
  timestamp: Date;
}

/**
 * Tipos de comando suportados
 */
export type CommandType = 
  | 'start_discovery'
  | 'stop_discovery'
  | 'connect_to_peer'
  | 'disconnect'
  | 'create_group'
  | 'destroy_group'
  | 'send_message'
  | 'list_peers'
  | 'get_status';

/**
 * Evento emitido pelo serviço
 */
export interface ServiceEvent {
  /** Tipo do evento */
  type: EventType;

  /** Dados do evento */
  data?: unknown;

  /** Timestamp do evento */
  timestamp: Date;

  /** ID único do evento */
  eventId: string;
}

/**
 * Tipos de eventos suportados
 */
export type EventType =
  | 'discovery_started'
  | 'discovery_stopped'
  | 'peer_discovered'
  | 'peer_lost'
  | 'peer_updated'
  | 'group_formed'
  | 'group_destroyed'
  | 'message_received'
  | 'message_sent'
  | 'connection_established'
  | 'connection_lost'
  | 'error'
  | 'service_ready'
  | 'service_error';

// ============================================================================
// ERROR TYPES
// ============================================================================

/**
 * Erro específico do WiFi Direct
 */
export class WiFiDirectError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'WiFiDirectError';
  }
}

/**
 * Códigos de erro conhecidos
 */
export enum ErrorCode {
  // Descoberta
  DISCOVERY_TIMEOUT = 'DISCOVERY_TIMEOUT',
  DISCOVERY_FAILED = 'DISCOVERY_FAILED',
  
  // Conexão
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
  PEER_NOT_FOUND = 'PEER_NOT_FOUND',
  
  // Grupo
  GROUP_CREATION_FAILED = 'GROUP_CREATION_FAILED',
  GROUP_JOIN_FAILED = 'GROUP_JOIN_FAILED',
  
  // Comunicação
  MESSAGE_SEND_FAILED = 'MESSAGE_SEND_FAILED',
  MESSAGE_RECEIVE_FAILED = 'MESSAGE_RECEIVE_FAILED',
  
  // Sistema
  SERVICE_NOT_INITIALIZED = 'SERVICE_NOT_INITIALIZED',
  TERMITE_CONNECTION_FAILED = 'TERMITE_CONNECTION_FAILED',
  UNSUPPORTED_OPERATION = 'UNSUPPORTED_OPERATION',
  
  // Geral
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

// ============================================================================
// CALLBACK TYPES
// ============================================================================

/**
 * Callback para evento de descoberta
 */
export type PeerDiscoveryCallback = (peer: Peer) => void;

/**
 * Callback para evento de mensagem
 */
export type MessageReceivedCallback = (message: Message) => void;

/**
 * Callback para evento de grupo
 */
export type GroupFormedCallback = (group: Group) => void;

/**
 * Callback genérico para erro
 */
export type ErrorCallback = (error: WiFiDirectError) => void;

/**
 * Callback genérico de evento
 */
export type EventCallback = (event: ServiceEvent) => void;

// ============================================================================
// RESPONSE TYPES
// ============================================================================

/**
 * Resposta genérica de operação
 */
export interface OperationResult<T> {
  /** Sucesso da operação */
  success: boolean;

  /** Dados retornados */
  data?: T;

  /** Mensagem de erro, se houver */
  error?: string;

  /** Código de erro */
  errorCode?: string;

  /** Tempo de execução em ms */
  executionTime: number;
}

/**
 * Resposta para descoberta
 */
export interface DiscoveryResult extends OperationResult<Peer[]> {
  /** Número de peers descobertos */
  peersFound: number;

  /** Tempo total de descoberta */
  discoveryDuration: number;
}

/**
 * Resposta para conexão
 */
export interface ConnectionResult extends OperationResult<Group> {
  /** Role do dispositivo local (GO ou Client) */
  role: 'GROUP_OWNER' | 'CLIENT';
}

// ============================================================================
// SCENARIO TEST TYPES
// ============================================================================

/**
 * Define um cenário de teste
 */
export interface TestScenario {
  /** Nome do cenário */
  name: string;

  /** Descrição */
  description: string;

  /** Dispositivos necessários */
  requiredDevices: number;

  /** Passos do teste */
  steps: TestStep[];

  /** Timeout total em segundos */
  timeout: number;

  /** Validações esperadas */
  expectations: TestExpectation[];
}

/**
 * Passo individual de um teste
 */
export interface TestStep {
  /** Descrição do passo */
  description: string;

  /** Ação a executar */
  action: () => Promise<void>;

  /** Tempo de espera após ação (ms) */
  delay: number;

  /** Validação opcional */
  validate?: () => Promise<boolean>;
}

/**
 * Expectativa de validação
 */
export interface TestExpectation {
  /** Descrição */
  description: string;

  /** Função de validação */
  validate: () => Promise<boolean>;
}

// ============================================================================
// CONFIGURATION TYPES
// ============================================================================

/**
 * Configuração da aplicação
 */
export interface AppConfig {
  /** Debug mode */
  debug: boolean;

  /** Host do Termite daemon */
  termiteHost: string;

  /** Porta do Termite daemon */
  termitePort: number;

  /** Configurações de descoberta padrão */
  discoveryConfig: DiscoveryConfig;

  /** Timeout padrão para operações (ms) */
  operationTimeout: number;

  /** Logging habilitado */
  logging: boolean;

  /** Nível de log */
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export const DEFAULT_CONFIG: AppConfig = {
  debug: false,
  termiteHost: 'localhost',
  termitePort: 9999,
  discoveryConfig: {
    timeout: 30,
    scanInterval: 1000,
    wfdOnly: true,
    minimumSignalStrength: -85,
  },
  operationTimeout: 10000,
  logging: true,
  logLevel: 'info',
};
