# Arquitetura do Laboratório WiFi Direct React Native

## Visão Geral

Este projeto implementa um laboratório educacional sobre WiFi Direct utilizando:
- **React Native** como framework de interface
- **TypeScript** para type safety
- **Termite Testbed** para emulação de redes WiFi Direct
- **Bridge Nativa** (Android Java) para comunicação com API Termite

## Arquitetura em Camadas

```
┌─────────────────────────────────────────────┐
│     Camada de Apresentação (UI)              │
│  - PeerScanner (Exercício I)                 │
│  - MsgSender (Exercício II)                  │
│  - ExerciseIScreen, ExerciseIIScreen         │
└─────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────┐
│     Camada de Serviços (Business Logic)      │
│  - DiscoveryService (descoberta de peers)    │
│  - GroupManagerService (formação de grupos)  │
│  - MessagingService (troca de mensagens)     │
│  - TermiteService (orquestração)             │
└─────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────┐
│     Camada de Bridge Nativa                  │
│  - TermiteModule (Native Module Android)     │
│  - Event Listeners (RNEventEmitter)          │
│  - Command Handlers                          │
└─────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────┐
│     Camada Nativa Android                    │
│  - Termite API (Java)                        │
│  - WiFi Direct Manager                       │
│  - Socket Communication                      │
└─────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────┐
│     Camada de Emulação                       │
│  - Termite Testbed                           │
│  - Emuladores Android Virtuais               │
│  - Simulação de Rede WiFi Direct             │
└─────────────────────────────────────────────┘
```

## Componentes Principais

### 1. **PeerScanner** (Exercício I)
Componente React que exibe lista de dispositivos descobertos via WiFi Direct.

**Responsabilidades:**
- Renderizar lista de peers
- Mostrar status de conexão
- Indicadores visuais de força de sinal
- Botão para iniciar/parar scanning

### 2. **MsgSender** (Exercício II)
Componente React para comunicação P2P entre dispositivos.

**Responsabilidades:**
- Interface de chat
- Envio/recepção de mensagens
- Histórico de conversação
- Status de grupo

### 3. **DiscoveryService**
Serviço que gerencia descoberta de peers.

**Métodos:**
- `startDiscovery()`: Inicia scanning
- `stopDiscovery()`: Para scanning
- `getPeers()`: Retorna lista de peers
- Event: `onPeerDiscovered`
- Event: `onPeerLost`

### 4. **GroupManagerService**
Serviço que gerencia formação e gestão de grupos WiFi Direct.

**Métodos:**
- `createGroup()`: Cria novo grupo
- `joinGroup(peerId)`: Conecta a grupo existente
- `leaveGroup()`: Sai do grupo
- `getGroupInfo()`: Retorna info do grupo
- Event: `onGroupFormed`
- Event: `onGroupDisconnected`

### 5. **MessagingService**
Serviço para troca de mensagens entre peers.

**Métodos:**
- `sendMessage(peerId, message)`: Envia mensagem
- `broadcast(message)`: Envia para todos do grupo
- Event: `onMessageReceived`
- Event: `onSendError`

### 6. **TermiteService**
Serviço de orquestração que coordena com o Termite Testbed.

**Métodos:**
- `initializeTermite()`: Inicializa conexão
- `executeCommand(command)`: Executa comando Termite
- `addEventListener(event, handler)`: Registra listeners
- `getStatus()`: Status da conexão

### 7. **TermiteModule** (Native Module)
Módulo nativo Android que comunica com Termite API.

**Métodos Expostos:**
- `startDiscovery()`
- `stopDiscovery()`
- `createGroup()`
- `joinGroup()`
- `sendMessage()`
- `receiveMessages()`

## Fluxo de Dados

### Descoberta de Peers (Exercício I)
```
User clica "Start Scanning"
         ↓
   PeerScanner component
         ↓
   DiscoveryService.startDiscovery()
         ↓
   TermiteService.executeCommand("wfd scan")
         ↓
   TermiteModule (Native)
         ↓
   Termite API
         ↓
   [Rede Virtual Termite]
         ↓
   Peer descoberto → Event onPeerDiscovered
         ↓
   TermiteModule emite evento RN
         ↓
   DiscoveryService recebe
         ↓
   React state atualizado
         ↓
   PeerScanner re-renderiza
```

### Formação de Grupo e Mensagens (Exercício II)
```
User seleciona peer para formar grupo
         ↓
   MsgSender component
         ↓
   GroupManagerService.createGroup()
         ↓
   TermiteService.executeCommand("wfd connect")
         ↓
   TermiteModule (Native)
         ↓
   Grupo WiFi Direct criado
         ↓
   Event onGroupFormed
         ↓
   User digita mensagem
         ↓
   MessagingService.sendMessage()
         ↓
   TermiteModule envia via socket
         ↓
   Outro dispositivo recebe
         ↓
   Event onMessageReceived
         ↓
   MsgSender exibe mensagem
```

## Padrões de Design

### 1. **Observer Pattern**
Serviços emitem eventos que componentes escutam.

```typescript
// Em um componente
useEffect(() => {
  const unsubscribe = DiscoveryService.addEventListener('onPeerDiscovered', (peer) => {
    setPeers(prev => [...prev, peer]);
  });
  
  return () => unsubscribe();
}, []);
```

### 2. **Service Locator**
Serviços centralizados acessíveis globalmente.

```typescript
import { DiscoveryService } from '@services/DiscoveryService';
DiscoveryService.startDiscovery();
```

### 3. **Repository Pattern**
Abstração de acesso a dados Termite.

```typescript
class TermiteRepository {
  async executePeerScan(): Promise<Peer[]> { ... }
  async createGroup(peerId: string): Promise<Group> { ... }
}
```

## Tipos de Dados

### Peer
```typescript
interface Peer {
  id: string;
  name: string;
  signalStrength: number; // -100 to 0 dBm
  status: 'nearby' | 'connected' | 'lost';
  lastSeen: Date;
}
```

### Group
```typescript
interface Group {
  id: string;
  owner: string; // Group Owner ID
  members: Peer[];
  isActive: boolean;
  createdAt: Date;
}
```

### Message
```typescript
interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  status: 'sending' | 'sent' | 'failed';
}
```

## Fluxo de Inicialização

1. **App Startup**
   - React Native carrega App.tsx
   - Inicializa Navigation
   - Carrega Screens

2. **TermiteService Initialization**
   - Chama `initializeTermite()`
   - Conecta ao Termite Testbed
   - Registra listeners globais
   - Emite evento `onReady`

3. **Screen Mounted (Exercício I)**
   - Aguarda TermiteService ready
   - Inicia DiscoveryService
   - PeerScanner subscribe a eventos

4. **Screen Mounted (Exercício II)**
   - Aguarda TermiteService ready
   - Inicializa GroupManagerService
   - MsgSender pronto para ações

## Tratamento de Erros

Cada serviço implementa:
- Try-catch para operações async
- Event `onError` com detalhes
- Retry automático para falhas transientes
- Logging estruturado

## Performance

### Otimizações:
- **Memoization**: Componentes e callbacks memoizados
- **Lazy Loading**: Screens carregados sob demanda
- **Batched Updates**: Múltiplos eventos em batch
- **Event Debouncing**: Limite de eventos por segundo

## Segurança

- ⚠️ **Fase 1**: Sem autenticação (apenas conceitos)
- 🔒 **Extensão Futura**: TLS/SSL para peer communication
- 🔐 **Extensão Futura**: Assinatura digital de mensagens

## Extensibilidade

Design permite:
- Adicionar novos cenários de teste
- Estender tipos de mensagens
- Suporte a diferentes protocolos Termite
- Integração com APIs externas
