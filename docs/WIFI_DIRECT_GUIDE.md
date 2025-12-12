# Guia Completo: WiFi Direct

## Tabela de Conteúdos
1. [Conceitos Fundamentais](#conceitos-fundamentais)
2. [Arquitetura WiFi Direct](#arquitetura-wifi-direct)
3. [Descoberta de Dispositivos](#descoberta-de-dispositivos)
4. [Formação de Grupos](#formação-de-grupos)
5. [Comunicação P2P](#comunicação-p2p)
6. [Ciclo de Vida](#ciclo-de-vida)
7. [Casos de Uso](#casos-de-uso)

---

## Conceitos Fundamentais

### O que é WiFi Direct?

**WiFi Direct** (também chamado WiFi Peer-to-Peer ou WiFi P2P) é um padrão IEEE 802.11 que permite dispositivos WiFi se conectarem diretamente **sem necessidade de um ponto de acesso (router)**.

### Características Principais

| Característica | Descrição |
|---|---|
| **Padrão** | IEEE 802.11 |
| **Frequência** | 2.4 GHz (principalmente) |
| **Alcance** | ~100 metros (outdoor) |
| **Velocidade** | 250 Mbps (típico) |
| **Topologia** | Peer-to-Peer ou Grupo |
| **Autenticação** | WPA2-Personal |
| **Descuido** | Automático (timeout ~60s) |

### Vantagens vs Bluetooth

| Aspecto | WiFi Direct | Bluetooth |
|---|---|---|
| **Velocidade** | Mais rápido (250+ Mbps) | Mais lento (1-3 Mbps) |
| **Alcance** | Maior (~100m) | Menor (~10m) |
| **Consumo** | Maior | Menor |
| **Throughput** | Melhor para grande volume | Melhor para sensores |

---

## Arquitetura WiFi Direct

### Conceito de Group Owner (GO)

WiFi Direct funciona em **topologia de grupo** onde um dispositivo atua como **Group Owner (GO)** e outros como **Clients**.

```
┌─────────────────────────────────────────┐
│  WiFi Direct Group                      │
├─────────────────────────────────────────┤
│                                         │
│     ┌──────────────────┐                │
│     │ Group Owner (GO) │  (Ponto de     │
│     │ ID: AA:BB:CC:..  │   acesso)      │
│     └──────────────────┘                │
│            ↑   ↑   ↑                    │
│            │   │   │                    │
│     ┌──────┘   │   └──────┐             │
│     │          │          │             │
│  ┌─────┐   ┌─────┐   ┌─────┐           │
│  │Peer1│   │Peer2│   │Peer3│ (Clients) │
│  └─────┘   └─────┘   └─────┘           │
│                                         │
└─────────────────────────────────────────┘
```

### Atributos do Group Owner

- **Atua como DHCP Server**: Distribui IPs aos clients
- **Gerencia Conexões**: Controla quem entra/sai do grupo
- **Power Management**: Mantém rede ativa
- **MAC Address Virtual**: IP 192.168.49.1

### Eleição do Group Owner

Quando dois dispositivos formam um grupo, o GO é eleito por:

1. **Preferência Declarada** (0-15, padrão 10)
2. **Disponibilidade de Bateria** (AC-powered = mais alto)
3. **Histórico** (dispositivo que foi GO antes)
4. **Aleatório** (em caso de empate)

```
Dispositivo A: Preferência 12, AC-powered → GO
Dispositivo B: Preferência 10, Battery      → Client

Ou:

Dispositivo C: Preferência 10, Battery
Dispositivo D: Preferência 10, Battery
→ Aleatório (50/50)
```

---

## Descoberta de Dispositivos

### Fase 1: Service Discovery (Opcional)

Permite descobrir **serviços específicos** em dispositivos WiFi Direct.

```
┌──────────────────┐
│ Dispositivo A    │
│  Anunciando      │
│  Serviço: Chat   │
│  Port: 5000      │
└──────────────────┘
           ↓
    [Broadcast mDNS]
           ↓
┌──────────────────┐
│ Dispositivo B    │
│  Procura por     │
│  Serviço: Chat   │
└──────────────────┘
```

### Fase 2: WiFi Direct Peer Discovery

1. **Scan**: Procura por dispositivos WiFi Direct na proximidade
2. **Response**: Dispositivos respondem com suas capacidades
3. **Classification**: Classificar peers por força de sinal
4. **Timeout**: Remover peers não encontrados por ~60 segundos

```
Timeline:

Dispositivo A                    Dispositivo B
─────────────                    ─────────────
Inicia Scan
         │
         ├─► Envia ProbeRequest
         │        │
         │        └─► Dispositivo B Responde
         │              (Força de Sinal)
         │        
Recebe Response
         │
Adiciona à lista
```

### Indicadores de Força de Sinal (RSSI)

```
RSSI (dBm)  │  Interpretação
────────────┼──────────────────────
-30 a -50   │  ████████████ Excelente
-50 a -70   │  ██████████░░ Bom
-70 a -85   │  ████████░░░░ Aceitável
-85 a -100  │  ██████░░░░░░ Fraco
< -100      │  ████░░░░░░░░ Muito Fraco / Perdido
```

---

## Formação de Grupos

### Iniciação de Conexão

**Cenário: Dispositivo A quer conectar a Dispositivo B**

```
Dispositivo A (Initiator)       Dispositivo B (Responder)
───────────────────────         ──────────────────────

1. Envia Intent (GO Negotiation Request)
            ────────────────────►
                                 2. Processa e Responde
                                    (Aceita/Rejeita)
            ◄────────────────────

3. Confirma Resposta (GO Negotiation Confirmation)
            ────────────────────►
                                 4. Reconhece

5. Grupo formado!
   [Eleição de GO baseado em preferência]
   Estabelece conexão SSL
   Negocia IP (se Cliente)
```

### Estados da Conexão

```
┌─────────┐
│  IDLE   │  (Inicial)
└────┬────┘
     │ startDiscovery()
     ↓
┌─────────────┐
│ DISCOVERING │  (Procurando peers)
└────┬────────┘
     │ selectPeer()
     ↓
┌───────────────────┐
│ CONNECTING        │  (Negociação GO)
│ (GO Negotiation)  │
└────┬──────────────┘
     │ GO eleito
     ↓
┌─────────────┐
│ PROVISIONING│  (Troca de credenciais)
└────┬────────┘
     │ Credenciais OK
     ↓
┌─────────────┐
│ CONNECTED   │  (Pronto para comunicar)
└────┬────────┘
     │ disconnect() ou timeout
     ↓
┌─────────────┐
│ IDLE        │  (Volta ao início)
└─────────────┘
```

### Detalhes Técnicos de GO Negotiation

```
GO Negotiation Request (Initiator → Responder):
├─ GO Intent (preferência 0-15)
├─ Group Owner Capability (APSD, Persistent Groups)
├─ Group Formation Capability
└─ Listen Channel

GO Negotiation Response (Responder → Initiator):
├─ Status (Accept/Reject/Defer)
├─ GO Intent (preferência)
└─ Group Owner Capability

GO Negotiation Confirmation:
├─ Status
├─ Operating Channel
├─ Group BSSID
└─ Credenciais WiFi (SSID, Password)
```

---

## Comunicação P2P

### Camadas de Rede

```
┌─────────────────────────┐
│ Aplicação (App)         │  ← Sua app
├─────────────────────────┤
│ TCP/UDP Socket          │  ← Transporte
├─────────────────────────┤
│ IPv4 / IPv6             │  ← Rede
├─────────────────────────┤
│ WiFi Direct P2P Protocol│  ← WiFi P2P
├─────────────────────────┤
│ IEEE 802.11 (WiFi)      │  ← Físico
└─────────────────────────┘
```

### Exemplo de Comunicação TCP

**Group Owner**: 192.168.49.1 (Server)
**Client 1**: 192.168.49.2 (Cliente)
**Client 2**: 192.168.49.3 (Cliente)

```
Client 1 ──┐
           ├──→ [Group Owner] ←──┐ Client 2
Client 1 ◄─┤    192.168.49.1     ├── Client 2
           └──→ (Central Hub)  ◄──┘
```

### Protocolo de Mensagem (Exemplo)

```json
{
  "type": "MESSAGE",
  "from": "Device_A",
  "to": "Device_B",
  "content": "Olá!",
  "timestamp": "2025-12-12T10:30:00Z",
  "msgId": "UUID-1234"
}
```

### Broadcast vs Unicast

**Unicast** (1-para-1):
```
Device A ──→ [TCP Server] ──→ Device B
```

**Broadcast** (1-para-todos no grupo):
```
Device A ──→ [TCP Server] ──→ ├─ Device B
                              ├─ Device C
                              └─ Device D
```

---

## Ciclo de Vida

### Estados de Um Peer

```
UNKNOWN
   ↓
AVAILABLE (Descoberto, proximal)
   ├─ INVITED (Convidado para grupo)
   │  └─ FAILED (Falhou na conexão)
   │  └─ CONNECTED (Conectado!)
   │     ├─ PROVISIONING (Configurando)
   │     └─ CONNECTED (Ativo)
   │        └─ DISCONNECTED
   └─ LOST (Fora de alcance por 60s)
   
UNAVAILABLE (Já não existe)
```

### Timeout e Limpeza

```
Timeout de Peer (Descoberta):
- Enviado ProbeRequest
- Espera 60 segundos
- Se sem response → Remover da lista

Timeout de Conexão:
- GO envia beacon WiFi Direct
- Cliente não responde por ~30 segundos
- Conexão desfeita automaticamente

Timeout de Grupo:
- GO inativo por ~5 minutos
- Grupo dissolve automaticamente
```

---

## Casos de Uso

### 1. Transferência de Ficheiros
```
Dispositivo A (Origem)
  │
  ├─ Cria grupo WiFi Direct
  │
Dispositivo B (Destino)
  │
  └─ Conecta ao grupo
  
Dispara app de compartilhamento
  │
  └─ TCP server em A recebe conexão de B
     └─ Envia ficheiro via socket
```

### 2. Chat Local (Sem Internet)
```
Dispositivo A              Dispositivo B
  │                          │
  ├─ Descoberta mútua ◄─────┤
  │                          │
  └─ Cria grupo ◄───────────┤
                             │
App de Chat                  │
  │                          │
  └─ TCP Server em A ◄──────┤ TCP Client em B
     │                       │
     ├─ "Olá! Tudo bem?"────►
     │                       │
     └─ "Ótimo! E você?" ◄──┤
```

### 3. Jogo Multiplayer Local
```
Device 1 (Host/GO)
  │
  ├─► Device 2 (Client) - Jogador 2
  ├─► Device 3 (Client) - Jogador 3
  └─► Device 4 (Client) - Jogador 4

Game Loop:
  ├─ Device 1 envia estado do jogo
  ├─ Devices 2-4 enviam inputs
  └─ Colisões calculadas em Device 1
```

### 4. IoT Distribuído
```
Sensor 1 ──┐
           ├─► Gateway WiFi Direct ◄── (Coleta dados)
Sensor 2 ──┤
           │
Sensor 3 ──┘
           │
           └─► Cloud API (quando WiFi volta)
```

---

## Limitações Conhecidas

| Limitação | Descrição | Solução |
|---|---|---|
| Só 1 GO por grupo | Apenas um dispositivo é GO | Usar Persistent Groups |
| Alcance limitado | ~100m outdoor | Repetidores WiFi Direct |
| Interferência | Banda 2.4 GHz congestionada | Usar 5 GHz (se suportado) |
| Sem roaming | Desconecta se GO sai de alcance | Detectar e reconectar |
| Consumo bateria | WiFi consome mais que BT | Otimizar duração de grupos |

---

## Resumo

✅ WiFi Direct permite comunicação **direta entre dispositivos**
✅ Um dispositivo é **Group Owner**, outros são **Clients**
✅ Descoberta baseada em **broadcast WiFi**
✅ Comunicação via **TCP/UDP sockets**
✅ Grupos têm **ciclo de vida automático**
✅ Ideal para **high-bandwidth P2P applications**

### Próximos Passos:
→ Estudar Termite Testbed para emular WiFi Direct
→ Implementar Exercício I: Descoberta de Dispositivos
→ Implementar Exercício II: Comunicação em Grupo
