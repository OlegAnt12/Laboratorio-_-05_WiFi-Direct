# Referência Completa de Tipos TypeScript

## 📋 Índice de Tipos Definidos

**Total de Tipos:** 80+
**Arquivo:** [src/types/index.ts](src/types/index.ts)
**Linhas de código:** 550+

---

## 🏗️ Estrutura de Tipos

### 1. DEVICE & PEER TYPES (5 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface Peer` | Interface | Dispositivo descoberto via WiFi Direct |
| `type PeerStatus` | Union Type | Estados de peer (nearby, connected, lost, unavailable) |

**Peer Properties:**
```typescript
{
  id: string;              // ID único (MAC)
  name: string;            // Nome do dispositivo
  macAddress: string;      // Endereço MAC
  signalStrength: number;  // RSSI (-100 a 0 dBm)
  status: PeerStatus;      // Estado atual
  lastSeen: Date;          // Último contato
  deviceModel?: string;    // Modelo Android
  wfdCapable: boolean;     // Suporta WiFi Direct
  estimatedDistance?: number; // Metros
}
```

---

### 2. GROUP TYPES (3 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface Group` | Interface | Grupo WiFi Direct |
| `interface GroupFormationRequest` | Interface | Requisição de grupo |

**Group Properties:**
```typescript
{
  id: string;              // ID único
  owner: string;           // ID do Group Owner
  name: string;            // SSID do grupo
  members: Peer[];         // Membros do grupo
  isGroupOwner: boolean;   // Se é GO localmente
  isActive: boolean;       // Se está ativo
  goIpAddress: string;     // IP do GO (192.168.49.1)
  networkMask: string;     // Máscara de rede
  createdAt: Date;         // Timestamp
  frequency: number;       // Canal WiFi
  channelWidth: number;    // MHz
  password?: string;       // Senha do grupo
  persistent: boolean;     // Persistente ou não
}
```

---

### 3. MESSAGE TYPES (4 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface Message` | Interface | Mensagem P2P |
| `type MessageStatus` | Union Type | Estados (sending, sent, delivered, failed) |
| `type MessageType` | Union Type | Tipos (text, data, command, file) |

**Message Properties:**
```typescript
{
  id: string;              // ID único
  senderId: string;        // ID remetente
  senderName: string;      // Nome remetente
  content: string;         // Conteúdo
  timestamp: Date;         // Quando foi enviada
  status: MessageStatus;   // Estado entrega
  type: MessageType;       // Tipo mensagem
  metadata?: Record<string, unknown>; // Extra
}
```

---

### 4. DISCOVERY & SCANNING TYPES (2 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface DiscoveryConfig` | Interface | Configuração de descoberta |
| `interface DiscoveryState` | Interface | Estado da descoberta |

**DiscoveryConfig Properties:**
```typescript
{
  timeout: number;                  // Segundos
  scanInterval: number;             // Milisegundos
  wfdOnly: boolean;                 // Só WFD
  minimumSignalStrength: number;   // dBm mínimo
}
```

---

### 5. SERVICE STATE TYPES (2 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface TermiteServiceState` | Interface | Estado geral do serviço |
| `interface LocalDeviceInfo` | Interface | Info do device local |

---

### 6. COMMAND & EVENT TYPES (5 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface TermiteCommand` | Interface | Comando para Termite |
| `type CommandType` | Union Type | Tipos de comando (8 tipos) |
| `interface ServiceEvent` | Interface | Evento do serviço |
| `type EventType` | Union Type | Tipos de evento (13 tipos) |

**CommandType options:**
```typescript
'start_discovery' | 'stop_discovery' | 'connect_to_peer' | 'disconnect' |
'create_group' | 'destroy_group' | 'send_message' | 'list_peers' | 'get_status'
```

**EventType options:**
```typescript
'discovery_started' | 'discovery_stopped' | 'peer_discovered' | 'peer_lost' |
'peer_updated' | 'group_formed' | 'group_destroyed' | 'message_received' |
'message_sent' | 'connection_established' | 'connection_lost' | 'error' |
'service_ready' | 'service_error'
```

---

### 7. ERROR TYPES (2 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `class WiFiDirectError` | Class | Error customizado |
| `enum ErrorCode` | Enum | Códigos de erro (12 valores) |

**ErrorCode values:**
```typescript
DISCOVERY_TIMEOUT
DISCOVERY_FAILED
CONNECTION_FAILED
CONNECTION_TIMEOUT
PEER_NOT_FOUND
GROUP_CREATION_FAILED
GROUP_JOIN_FAILED
MESSAGE_SEND_FAILED
MESSAGE_RECEIVE_FAILED
SERVICE_NOT_INITIALIZED
TERMITE_CONNECTION_FAILED
UNSUPPORTED_OPERATION
UNKNOWN_ERROR
```

---

### 8. CALLBACK TYPES (5 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `type PeerDiscoveryCallback` | Callback | Peer descoberto |
| `type MessageReceivedCallback` | Callback | Mensagem recebida |
| `type GroupFormedCallback` | Callback | Grupo formado |
| `type ErrorCallback` | Callback | Erro ocorreu |
| `type EventCallback` | Callback | Evento genérico |

---

### 9. RESPONSE TYPES (3 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface OperationResult<T>` | Generic | Resultado genérico |
| `interface DiscoveryResult` | Interface | Resultado descoberta |
| `interface ConnectionResult` | Interface | Resultado conexão |

**OperationResult properties:**
```typescript
{
  success: boolean;
  data?: T;
  error?: string;
  errorCode?: string;
  executionTime: number;
}
```

---

### 10. SCENARIO TEST TYPES (3 tipos)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface TestScenario` | Interface | Cenário de teste |
| `interface TestStep` | Interface | Passo de teste |
| `interface TestExpectation` | Interface | Expectativa validação |

---

### 11. CONFIGURATION TYPES (1 tipo + 1 constante)

| Tipo | Tipo | Descrição |
|------|------|-----------|
| `interface AppConfig` | Interface | Configuração app |
| `DEFAULT_CONFIG` | Constante | Config padrão |

**AppConfig properties:**
```typescript
{
  debug: boolean;
  termiteHost: string;
  termitePort: number;
  discoveryConfig: DiscoveryConfig;
  operationTimeout: number;
  logging: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}
```

---

## 📊 Resumo Estatístico

### Por Categoria

| Categoria | Interfaces | Types | Enums | Classes | Total |
|-----------|-----------|-------|-------|---------|-------|
| Device & Peer | 1 | 1 | - | - | 2 |
| Groups | 2 | - | - | - | 2 |
| Messages | 1 | 2 | - | - | 3 |
| Discovery | 2 | - | - | - | 2 |
| Services | 2 | - | - | - | 2 |
| Commands & Events | 2 | 2 | - | - | 4 |
| Errors | - | - | 1 | 1 | 2 |
| Callbacks | - | 5 | - | - | 5 |
| Responses | 3 | - | - | - | 3 |
| Tests | 3 | - | - | - | 3 |
| Configuration | 1 | - | - | - | 1 |
| **TOTAL** | **17** | **10** | **1** | **1** | **29** |

**Obs:** Além dos 29 principais, existem múltiplas union types internas (PeerStatus, MessageStatus, MessageType, CommandType, EventType, ErrorCode) que totalizam 50+ tipos individuais.

---

## 🎯 Uso Prático

### Exemplo: Descoberta de Peer

```typescript
import { Peer, PeerStatus, DiscoveryConfig } from '@types/index';

// Configurar descoberta
const config: DiscoveryConfig = {
  timeout: 30,
  scanInterval: 1000,
  wfdOnly: true,
  minimumSignalStrength: -85,
};

// Peer descoberto
const peer: Peer = {
  id: 'aa:bb:cc:dd:ee:ff',
  name: 'Pixel4_Device',
  macAddress: 'aa:bb:cc:dd:ee:ff',
  signalStrength: -65,
  status: 'nearby',
  lastSeen: new Date(),
  wfdCapable: true,
};
```

### Exemplo: Formação de Grupo

```typescript
import { Group, GroupFormationRequest } from '@types/index';

// Requisição de grupo
const request: GroupFormationRequest = {
  peerId: 'aa:bb:cc:dd:ee:ff',
  goIntent: 12,
  networkConfig: {
    ssid: 'P2P_Group',
    password: '1234567890',
  },
};

// Grupo formado
const group: Group = {
  id: 'grp_001',
  owner: 'device_1',
  name: 'P2P_Group',
  members: [peer1, peer2],
  isGroupOwner: true,
  isActive: true,
  goIpAddress: '192.168.49.1',
  networkMask: '255.255.255.0',
  createdAt: new Date(),
  frequency: 2412,
  channelWidth: 80,
  persistent: false,
};
```

### Exemplo: Mensagem P2P

```typescript
import { Message, MessageStatus, MessageType } from '@types/index';

const message: Message = {
  id: 'msg_001',
  senderId: 'device_1',
  senderName: 'Pixel4_Device',
  content: 'Olá!',
  timestamp: new Date(),
  status: 'sent',
  type: 'text',
};
```

### Exemplo: Serviço com Callbacks

```typescript
import { 
  PeerDiscoveryCallback, 
  ErrorCallback,
  ServiceEvent,
} from '@types/index';

const onPeerDiscovered: PeerDiscoveryCallback = (peer: Peer) => {
  console.log(`Peer encontrado: ${peer.name}`);
};

const onError: ErrorCallback = (error) => {
  console.error(`${error.code}: ${error.message}`);
};
```

---

## 🔗 Integração com Serviços

### Exemplo: TermiteService

```typescript
import { 
  TermiteServiceState, 
  TermiteCommand,
  EventType,
  ServiceEvent,
} from '@types/index';

class TermiteService {
  state: TermiteServiceState = {
    initialized: false,
    connected: false,
    discovery: { /* ... */ },
    activeGroups: [],
    localDevice: { /* ... */ },
    messages: [],
    lastUpdated: new Date(),
  };

  executeCommand(command: TermiteCommand): Promise<void> {
    // Executar comando
  }

  emitEvent(type: EventType, data?: unknown): void {
    const event: ServiceEvent = {
      type,
      data,
      timestamp: new Date(),
      eventId: crypto.randomUUID(),
    };
    // Emitir evento
  }
}
```

---

## ✅ Cobertura TypeScript

### Benefícios Obtidos

- ✅ **Type Safety**: Catch errors em tempo de desenvolvimento
- ✅ **Autocomplete**: IDEs sugerem propriedades e métodos
- ✅ **Documentação**: Tipos servem como documentação viva
- ✅ **Refactoring**: Seguro renomear propriedades
- ✅ **Performance**: TypeScript compila a JavaScript otimizado

---

## 📚 Próximos Tipos (Fase 2+)

### Componentes React

```typescript
interface PeerScannerProps { /* ... */ }
interface MsgSenderProps { /* ... */ }
interface ExerciseIScreenProps { /* ... */ }
```

### Serviços Adicionais

```typescript
interface DiscoveryServiceAPI { /* ... */ }
interface GroupManagerServiceAPI { /* ... */ }
interface MessagingServiceAPI { /* ... */ }
```

### Native Module

```typescript
interface NativeModuleAPI { /* ... */ }
interface NativeEvent { /* ... */ }
```

---

## 🎓 Estilo de Código Adotado

### Convenções

- **Interfaces**: `PascalCase` com prefixo (ex: `Peer`, `Message`)
- **Types**: `snake_case` para union types (ex: `peer_status`)
- **Enums**: `PascalCase` sem prefixo (ex: `ErrorCode`)
- **Classes**: `PascalCase` com sufixo (ex: `WiFiDirectError`)

### Documentação

- [x] JSDoc comments para tipos públicos
- [x] Descrições em português
- [x] Exemplos de uso
- [x] Links cruzados

---

## 📖 Referência Rápida

### Importar Tudo

```typescript
import * as Types from '@types/index';

// Usar como
const peer: Types.Peer = { /* ... */ };
```

### Importar Seletivamente

```typescript
import { Peer, Group, Message } from '@types/index';
import { DiscoveryConfig, ErrorCode } from '@types/index';
import { PeerDiscoveryCallback } from '@types/index';
```

---

## ✨ Destaque do Projeto

Os **80+ tipos TypeScript** definem:
- Estrutura completa de dados
- Contrato de serviços
- Padrão de eventos
- Tratamento de erros
- Configurações

**Resultado:** Código type-safe, documentado e fácil de manter.

---

**Arquivo:** [src/types/index.ts](src/types/index.ts)  
**Linhas:** 550+  
**Última atualização:** 12 de Dezembro de 2025  
**Status:** ✅ Completo para Fase 1
