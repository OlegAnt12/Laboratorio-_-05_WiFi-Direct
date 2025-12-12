# Documentação da API Termite Testbed

## ⚠️ Documentação Oficial

**Consulte a documentação oficial do Termite:**  
→ https://nuno-santos.github.io/termite/

Este documento é uma **adaptação para React Native** da documentação oficial.  
Para informações atualizadas e completas, sempre consulte a fonte oficial.

**Relação com documentação oficial:**  
→ Ver: [TERMITE_REFERENCE.md](TERMITE_REFERENCE.md)

---

## Tabela de Conteúdos
1. [Introdução ao Termite](#introdução-ao-termite)
2. [Instalação](#instalação)
3. [Estrutura de Comandos](#estrutura-de-comandos)
4. [Operações de Rede](#operações-de-rede)
5. [Topologias Suportadas](#topologias-suportadas)
6. [Exemplo de Uso](#exemplo-de-uso)

---

## Introdução ao Termite

### O que é Termite?

**Termite Testbed** é uma plataforma de emulação que permite:
- Simular redes WiFi Direct sem múltiplos dispositivos físicos
- Teste de aplicações WiFi Direct em laboratório
- Automação de cenários de teste
- Análise de comportamento de rede

### Arquitetura Termite

```
┌──────────────────────────────────────────┐
│       Console Termite (CLI)              │
│  (Controlador de rede virtual)           │
└────┬─────────────────────────────────────┘
     │ TCP/Socket
     ↓
┌──────────────────────────────────────────┐
│    Termite Daemon (Service)              │
│  (Gerencia dispositivos virtuais)        │
└────┬──────────────────────────────────────┘
     │
     ├─► Emulador Android 1
     │   └─ WiFi Direct Virtual Interface
     │
     ├─► Emulador Android 2
     │   └─ WiFi Direct Virtual Interface
     │
     └─► Emulador Android N
         └─ WiFi Direct Virtual Interface

     [Rede Virtual Compartilhada]
```

### Comunicação React Native ↔ Termite

```
React Native App
      │
      ├─ JavaScript Layer (Services)
      │      │
      │      └─ TermiteService.ts
      │
      ├─ Bridge Native
      │      │
      │      └─ TermiteModule.java
      │
      └─ Native Android
             │
             └─ Termite SDK
                    │
                    └─ TCP Socket to Termite Daemon
                           │
                           └─ Termite Testbed
                                  │
                                  └─ Virtual Network
```

---

## Instalação

### Pré-requisitos

```bash
# Verificar Java
java -version

# Verificar Android SDK
$ANDROID_HOME/tools/bin/sdkmanager --list

# Verificar Android Emulator
$ANDROID_HOME/emulator/emulator -list-avds
```

### 1. Instalar Termite SDK

```bash
# Download
wget https://example.com/termite-sdk.tar.gz

# Extract
tar -xzf termite-sdk.tar.gz -C ~/Android/

# Add to PATH
export PATH="$PATH:$HOME/Android/termite/bin"

# Verificar
termite --version
```

### 2. Configurar Emuladores

```bash
# Criar AVD com WiFi Direct support
$ANDROID_HOME/tools/bin/avdmanager create avd \
  --name "wfd_device_1" \
  --package "system-images;android;34;google_apis"

# Iniciar emulador
$ANDROID_HOME/emulator/emulator -avd wfd_device_1 -no-boot-anim
```

### 3. Iniciar Termite Daemon

```bash
# Terminal 1: Termite Daemon
termited -daemon

# Terminal 2: Verificar status
termite status
```

---

## Estrutura de Comandos

### Anatomia de um Comando

```
termite [COMANDO] [SUBCOMANDO] [ARGUMENTOS] [OPÇÕES]

Exemplo:
termite device add -name "device1" -type "android" -model "pixel4"
```

### Convenções

- **MAIÚSCULAS**: Constantes/valores
- **minúsculas**: Comandos/subcomandos
- **<argumento>**: Valor obrigatório
- **[argumento]**: Valor opcional

---

## Operações de Rede

### 1. Gerenciar Dispositivos

#### Listar Dispositivos
```bash
termite device list
termite device list --verbose
```

**Saída:**
```
ID          Name        Type    State    Location
────────────────────────────────────────────────
device_1    Pixel4_1    android running  (50, 50)
device_2    Pixel4_2    android running  (100, 50)
device_3    Pixel4_3    android offline  (80, 80)
```

#### Adicionar Dispositivo Virtual
```bash
termite device add -name "device1" -type "android" -model "pixel4a"

# Com localização
termite device add -name "device1" -x 50 -y 50 -z 0

# Com propriedades WiFi Direct
termite device add -name "device1" -wfd-enabled true
```

#### Remover Dispositivo
```bash
termite device remove -id device_1
```

#### Obter Informações
```bash
termite device info -id device_1
```

**Saída:**
```
Device: device_1
├─ Name: Pixel4_1
├─ Type: android
├─ State: running
├─ Location: (50, 50, 0)
├─ WiFi Direct: enabled
├─ MAC: aa:bb:cc:dd:ee:ff
└─ Connected Peers: 2
```

### 2. Gerenciar Conectividade

#### Habilitar WiFi Direct
```bash
termite wfd enable -id device_1
```

#### Desabilitar WiFi Direct
```bash
termite wfd disable -id device_1
```

#### Iniciar Descoberta de Peers
```bash
termite wfd peer-discover -id device_1 -timeout 30
```

#### Listar Peers Descobertos
```bash
termite wfd peer-list -id device_1
```

**Saída:**
```
Device: device_1 - Peers Discovered:

Peer ID              Name         RSSI    Status
─────────────────────────────────────────────
aa:bb:cc:dd:ee:02   Pixel4_2     -65     available
aa:bb:cc:dd:ee:03   Pixel4_3     -80     available
```

#### Conectar Dois Dispositivos
```bash
# Device 1 inicia conexão
termite wfd connect -source device_1 -target device_2

# Aguardar conexão estabelecida
termite wfd wait-connected -id device_1 -timeout 10
```

#### Desconectar
```bash
termite wfd disconnect -id device_1
```

#### Obter Status de Conexão
```bash
termite wfd status -id device_1
```

**Saída:**
```
Connection Status: device_1

├─ WiFi Direct: enabled
├─ Discovery: active
├─ Group Role: none
├─ Connected Devices: 0
└─ Last Peer Event: 2025-12-12 10:30:45 UTC
```

### 3. Gerenciar Grupos

#### Criar Grupo (Device como GO)
```bash
termite wfd group-create -id device_1

# Com configuração customizada
termite wfd group-create -id device_1 \
  -ssid "P2P_Group" \
  -password "1234567890"
```

#### Criar Grupo Persistente
```bash
termite wfd group-create-persistent -id device_1 -key "group1"
```

#### Listar Grupos
```bash
termite wfd group-list
```

**Saída:**
```
Active Groups:

ID      GO Device   Clients   Created              Status
──────────────────────────────────────────────────────────
grp_1   device_1    2         2025-12-12 10:30    active
grp_2   device_2    1         2025-12-12 10:35    active
```

#### Adicionar Device a Grupo
```bash
termite wfd group-add -group-id grp_1 -device-id device_2
```

#### Remover Device de Grupo
```bash
termite wfd group-remove -group-id grp_1 -device-id device_2
```

#### Destruir Grupo
```bash
termite wfd group-destroy -id device_1
```

### 4. Gerenciar Comunicação

#### Enviar Mensagem P2P
```bash
termite msg send \
  -from device_1 \
  -to device_2 \
  -data "Hello from device_1"
```

#### Listar Mensagens Recebidas
```bash
termite msg list -id device_2
```

#### Abrir Socket TCP Entre Devices
```bash
# Device 1: Inicia servidor
termite socket listen -id device_1 -port 5000

# Device 2: Conecta
termite socket connect -id device_2 -target-device device_1 -port 5000

# Device 1: Envia dados
termite socket send -id device_1 -data "test message" -port 5000
```

### 5. Gerenciar Localização (Simulação)

#### Mover Dispositivo
```bash
termite location move -id device_1 -x 75 -y 50 -z 0
```

#### Mover em Linha
```bash
termite location path -id device_1 \
  -waypoints "50,50,0 100,50,0 150,50,0" \
  -speed 5 \
  -delay 1000
```

#### Obter Distância Entre Devices
```bash
termite location distance -id1 device_1 -id2 device_2

# Output: 70.71 meters
```

#### Simular Movimento Contínuo (Strada)
```bash
# Seguir rota predefinida
termite location follow-route -id device_1 -route-id "street_main"
```

---

## Topologias Suportadas

### Topologia Linear (Linha Reta)
```
Device1 ─── Device2 ─── Device3 ─── Device4

Comando:
termite topology linear -devices 4 -spacing 50
```

### Topologia Circular
```
        Device1
       /      \
   Device4    Device2
      |        |
   Device3────┘

Comando:
termite topology circle -devices 4 -radius 75
```

### Topologia em Grid
```
Device1 ─── Device2 ─── Device3
  │          │          │
Device4 ─── Device5 ─── Device6
  │          │          │
Device7 ─── Device8 ─── Device9

Comando:
termite topology grid -rows 3 -cols 3 -spacing 40
```

### Topologia Customizada
```bash
termite device add -name "d1" -x 0 -y 0
termite device add -name "d2" -x 50 -y 0
termite device add -name "d3" -x 25 -y 43
# ... desenhar manualmente
```

---

## Exemplo de Uso

### Cenário: Dois Dispositivos Conectados

```bash
#!/bin/bash

# 1. Adicionar dois dispositivos
echo "Criando devices..."
termite device add -name "device_a" -x 25 -y 25
termite device add -name "device_b" -x 75 -y 25

# 2. Habilitar WiFi Direct
echo "Habilitando WiFi Direct..."
termite wfd enable -id device_a
termite wfd enable -id device_b

# 3. Iniciar descoberta
echo "Iniciando descoberta..."
termite wfd peer-discover -id device_a -timeout 5
termite wfd peer-discover -id device_b -timeout 5

# 4. Listar peers descobertos
echo "Peers descobertos:"
termite wfd peer-list -id device_a

# 5. Device A conecta a Device B
echo "Conectando..."
termite wfd connect -source device_a -target device_b
sleep 3

# 6. Verificar status
echo "Status da conexão:"
termite wfd status -id device_a
termite wfd status -id device_b

# 7. Trocar mensagens
echo "Enviando mensagem..."
termite msg send -from device_a -to device_b -data "Hello B!"
sleep 1

# 8. Verificar mensagens recebidas
echo "Mensagens em B:"
termite msg list -id device_b

# 9. Desconectar
echo "Desconectando..."
termite wfd disconnect -id device_a

# 10. Limpar
echo "Limpando..."
termite device remove -id device_a
termite device remove -id device_b

echo "Concluído!"
```

**Saída esperada:**
```
Criando devices...
✓ device_a criado em (25, 25)
✓ device_b criado em (75, 25)

Habilitando WiFi Direct...
✓ WiFi Direct ativado em device_a
✓ WiFi Direct ativado em device_b

Iniciando descoberta...
✓ Descoberta iniciada em device_a
✓ Descoberta iniciada em device_b

Peers descobertos:
aa:bb:cc:dd:ee:02 device_b -68

Conectando...
✓ Conexão iniciada de device_a para device_b
✓ Conexão estabelecida em 2.5s

Status da conexão:
device_a: connected (role: initiator)
device_b: connected (role: responder)

Enviando mensagem...
✓ Mensagem enviada com sucesso

Mensagens em B:
[2025-12-12 10:30:45] device_a: "Hello B!"

Desconectando...
✓ Desconectado com sucesso

Limpeza...
✓ device_a removido
✓ device_b removido

Concluído!
```

---

## Referência Rápida de Comandos

```bash
# Device Management
termite device list                      # Listar todos
termite device add -name "dev1"         # Adicionar
termite device remove -id device_1      # Remover

# WiFi Direct
termite wfd enable -id device_1         # Ativar WiFi Direct
termite wfd peer-discover -id device_1  # Descobrir peers
termite wfd connect -source d1 -target d2  # Conectar

# Grupos
termite wfd group-create -id device_1   # Criar grupo
termite wfd group-list                  # Listar grupos
termite wfd group-destroy -id device_1  # Destruir grupo

# Comunicação
termite msg send -from d1 -to d2 -data "msg"  # Enviar msg
termite socket listen -id d1 -port 5000       # Listen socket

# Localização
termite location move -id device_1 -x 100 -y 100  # Mover
termite location path -id d1 -waypoints "..."     # Rota

# Monitoramento
termite monitor events              # Ver eventos em tempo real
termite log tail -n 50             # Últimas 50 linhas de log
```

---

## Notas Importantes

⚠️ **Versão**: Documentação para Termite v2.0+
⚠️ **Plataforma**: Android API Level 31+
⚠️ **Timeout**: Padrão 60s para descoberta
⚠️ **Porta**: Termite daemon roda em localhost:9999

### Próximas Seções:
→ [ARCHITECTURE.md](ARCHITECTURE.md) - Arquitetura do projeto
→ [SETUP.md](SETUP.md) - Configuração do ambiente
