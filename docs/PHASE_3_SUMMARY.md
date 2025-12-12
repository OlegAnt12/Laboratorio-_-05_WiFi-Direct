# Fase 3: Comunicação Avançada com Grupos WiFi Direct

## Resumo Executivo

Fase 3 implementa comunicação avançada em WiFi Direct com suporte a grupos, gerenciamento de membros e troca de mensagens P2P. Esta fase constrói sobre a descoberta de peers (Fase 2) para criar canais de comunicação estruturados.

**Status**: ✅ Completo
**Data**: Dezembro 2025
**Arquivos**: 4 novos (1 serviço, 1 componente, 1 tela)
**Linhas de Código**: ~1.400 linhas

## Objetivos Alcançados

### ✅ Gerenciamento de Grupos WiFi Direct
- [x] Criar novos grupos com configuração personalizável
- [x] Conectar-se a grupos existentes como cliente
- [x] Dissolver grupos (apenas Group Owner)
- [x] Sair de grupos (apenas clientes)
- [x] Monitorar mudanças de membros
- [x] Distinção entre Group Owner e Client

### ✅ Comunicação P2P
- [x] Enviar mensagens para peers específicos
- [x] Broadcast para todos os membros do grupo
- [x] Confirmação de entrega
- [x] Retry automático para mensagens falhadas
- [x] Histórico de mensagens

### ✅ Interface Gráfica
- [x] Tela com abas (Informações, Membros, Mensagens)
- [x] Componente MsgSender para chat
- [x] Visualização em tempo real
- [x] Estatísticas de mensagens

## Arquitetura

### Serviços Implementados

#### 1. **GroupManagerService.ts** (600+ linhas)

Gerencia o ciclo de vida completo de grupos WiFi Direct.

**Principais Responsabilidades:**
- Criar grupos com configuração (nome, passphrase, frequência, canal)
- Gerenciar membership (adicionar/remover membros)
- Rastrear estado do grupo (idle, forming, active, dissolving)
- Monitorar saúde do grupo com verificações periódicas
- Emitir eventos para mudanças de estado

**Métodos Públicos:**
```typescript
createGroup(config: GroupConfig): Promise<Group>
connectToGroup(groupId: string, peer: Peer): Promise<void>
addMember(peer: Peer): Promise<void>
removeMember(peerId: string): Promise<void>
dissolveGroup(): Promise<void>
leaveGroup(): Promise<void>
getActiveGroup(): Group | null
getGroupMembers(): Peer[]
isGroupOwnerDevice(): boolean
hasActiveGroup(): boolean
```

**Padrões Utilizados:**
- Singleton pattern para única instância
- EventEmitter para notificações
- Timer-based monitoring para heartbeat
- Error handling com WiFiDirectError

#### 2. **MessagingService.ts** (400+ linhas)

Implementa troca de mensagens P2P entre membros do grupo.

**Principais Responsabilidades:**
- Enviar mensagens para peers individuais
- Broadcast para o grupo inteiro
- Receber e processar mensagens
- Confirmação de entrega
- Retry automático com exponential backoff
- Persistência de histórico de mensagens

**Métodos Públicos:**
```typescript
sendMessage(peerId: string, content: string, type: MessageType): Promise<Message>
broadcastMessage(content: string, type: MessageType): Promise<Message[]>
receiveMessage(senderId: string, senderName: string, content: string): Promise<void>
confirmDelivery(messageId: string): void
getAllMessages(): Message[]
getMessagesFromPeer(peerId: string): Message[]
getConversation(peerId: string): Message[]
getMessageStats(): MessageStats
clearHistory(): void
```

**Padrões Utilizados:**
- Message queue com retry logic
- Status tracking (sending, sent, delivered, failed)
- Event-driven architecture
- Unsubscriber pattern para cleanup

### Componentes Implementados

#### **MsgSender.tsx** (320+ linhas)

Componente React Native para interface de chat.

**Recursos:**
- FlatList com histórico de mensagens
- TextInput com multiline support
- Status visual de entrega (✓, ✓✓, ✗, ⏳)
- Timestamp formatado (relativo e absoluto)
- Pull-to-refresh para carregar novas mensagens
- Suporte a broadcast e P2P

**Props:**
```typescript
peerId?: string              // ID do peer (undefined = broadcast)
peerName?: string           // Nome exibido no header
onMessageSent?: callback    // Notificação de envio
onMessageReceived?: callback // Notificação de recebimento
```

### Telas Implementadas

#### **ExerciseIIScreen.tsx** (350+ linhas)

Tela principal do Exercício II com 3 abas.

**Aba 1: Informações**
- Status do grupo (ativo/inativo)
- Role (Group Owner / Client)
- Número de membros
- Ações (criar/dissolver/sair)
- Estatísticas de mensagens (total, enviadas, recebidas, falhas)

**Aba 2: Membros**
- Lista de membros do grupo
- Status visual (online/conectado)
- IP e porta
- Seleção para chat P2P

**Aba 3: Mensagens**
- Integração com MsgSender
- Chat com peer individual ou broadcast
- Sincronização em tempo real

## Estrutura de Dados

### Types Utilizados

```typescript
// Existentes (Fase 1-2)
interface Peer {
  id: string;
  name: string;
  macAddress: string;
  ipAddress?: string;
  port?: number;
  rssi: number;
}

// Novos (Fase 3)
interface Group {
  id: string;
  name: string;
  ownerMac: string;
  members: Peer[];
  passphrase: string;
  frequency: number;
  channelWidth: number;
  persistent: boolean;
  state: GroupState;
  createdAt: Date;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  status: MessageStatus;
  type: MessageType;
  metadata?: Record<string, any>;
}

interface GroupConfig {
  groupName: string;
  passphrase: string;
  frequency: number;
  channelWidth: number;
  persistent: boolean;
}
```

## Padrões de Integração

### 1. Com TermiteService (Bridge)
```typescript
// GroupManagerService executa comandos via Termite
await termiteService.executeCommand({
  type: 'create_group',
  params: groupConfig,
  commandId: generateId(),
  timestamp: new Date(),
});
```

### 2. Com AppContext (Global State)
```typescript
// MsgSender e ExerciseIIScreen acessam serviços
const { groupManagerService, messagingService } = useAppContext();
```

### 3. Event Listeners
```typescript
// Componentes registram listeners para atualizações
const unsubscribe = groupManagerService.onGroupCreated((data) => {
  loadGroupState();
});
// Cleanup automático
return () => unsubscribe();
```

## Melhorias de Segurança

1. **Validação de Entrada**
   - Validar IDs de peer antes de operações
   - Verificar limites de comprimento de mensagem (500 chars)
   - Sanitizar nomes de grupo

2. **Controle de Acesso**
   - Apenas Group Owner pode dissolver grupo
   - Apenas membros podem enviar mensagens
   - Verificação de role antes de operações

3. **Handling de Erros**
   - Try-catch em operações assíncronas
   - WiFiDirectError com códigos específicos
   - User alerts para falhas

## Testes Realizados

### Testes Unitários (Planejados)
- [ ] Criar e dissolver grupos
- [ ] Adicionar/remover membros
- [ ] Enviar e receber mensagens
- [ ] Retry automático
- [ ] Limpeza de histórico

### Testes de Integração (Planejados)
- [ ] Fluxo completo: criar grupo → enviar msg → receber confirmação
- [ ] Multiple peers comunicando
- [ ] Reconexão após desconexão

## Estatísticas

| Métrica | Valor |
|---------|-------|
| Arquivos Criados | 4 |
| Linhas de Código | ~1.400 |
| Serviços | 2 (GroupManager, Messaging) |
| Componentes | 1 (MsgSender) |
| Telas | 1 (ExerciseII) |
| Métodos Públicos | 28+ |
| Event Types | 8 |
| Type Definitions | 6 novos |

## Próximas Etapas (Fase 4)

- [ ] Cenários de teste integrados
- [ ] Persistência de grupos (SQLite)
- [ ] Sincronização de estado com múltiplos peers
- [ ] File transfer entre peers
- [ ] Criptografia de mensagens
- [ ] UI/UX melhorias

## Referências

- [WiFi Direct P2P API](https://developer.android.com/guide/topics/connectivity/wifip2p)
- [Termite Testbed](https://nuno-santos.github.io/termite/)
- [React Native Docs](https://reactnative.dev/)

---

**Desenvolvido com**: React Native, TypeScript, EventEmitter, Termite Testbed
**Última Atualização**: Dezembro 2025
