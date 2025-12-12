# Guia de Configuração - Fase 1

## Ambiente de Desenvolvimento

### Requisitos do Sistema

| Componente | Versão Mínima | Recomendado |
|---|---|---|
| **Node.js** | 14.0.0 | 18.0.0+ |
| **npm** | 6.0.0 | 8.0.0+ |
| **Java** | OpenJDK 11 | OpenJDK 17 |
| **Android SDK** | API 31 | API 34+ |
| **Android NDK** | r21+ | r25+ |
| **Gradle** | 7.0+ | 8.0+ |

### Instalação Passo-a-Passo

#### 1. Configurar Variáveis de Ambiente

```bash
# ~/.bashrc ou ~/.zshrc

# Android
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$PATH:$ANDROID_HOME/tools"
export PATH="$PATH:$ANDROID_HOME/tools/bin"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
export PATH="$PATH:$ANDROID_HOME/emulator"

# Java
export JAVA_HOME="/usr/lib/jvm/java-17-openjdk"
export PATH="$PATH:$JAVA_HOME/bin"

# React Native
export REACT_NATIVE_DIR="$HOME/.react-native"
```

#### 2. Clonar Projeto

```bash
git clone https://github.com/OlegAnt12/Laboratorio-_-05_WiFi-Direct
cd Laboratorio-_-05_WiFi-Direct
```

#### 3. Instalar Dependências Node

```bash
npm install

# Verificar instalação
npm list react-native
```

#### 4. Configurar Android SDK

```bash
# Listar SDKs disponíveis
$ANDROID_HOME/tools/bin/sdkmanager --list

# Instalar SDK necessários
$ANDROID_HOME/tools/bin/sdkmanager \
  "platforms;android;34" \
  "build-tools;34.0.0" \
  "system-images;android;34;google_apis"
```

#### 5. Criar Emuladores Android

```bash
# Criar AVD para WiFi Direct (Emulator 1)
$ANDROID_HOME/tools/bin/avdmanager create avd \
  -n "wfd_device_1" \
  -k "system-images;android;34;google_apis" \
  -d "Pixel 4"

# Criar AVD para WiFi Direct (Emulator 2)
$ANDROID_HOME/tools/bin/avdmanager create avd \
  -n "wfd_device_2" \
  -k "system-images;android;34;google_apis" \
  -d "Pixel 4"

# Listar AVDs criados
$ANDROID_HOME/tools/bin/avdmanager list avd
```

#### 6. Instalar Termite SDK

```bash
# Download (substitua URL real)
cd ~/Downloads
wget https://termite-testbed.example.com/v2.0/termite-sdk-linux.tar.gz

# Extract
mkdir -p ~/Android/termite
tar -xzf termite-sdk-linux.tar.gz -C ~/Android/termite

# Add to PATH
export PATH="$PATH:$HOME/Android/termite/bin"
echo 'export PATH="$PATH:$HOME/Android/termite/bin"' >> ~/.bashrc

# Verificar
termite --version
```

---

## Iniciando o Projeto

### Passo 1: Iniciar Termite Daemon

```bash
# Terminal 1: Termite Daemon
termited -daemon -port 9999

# Verificar status
sleep 2
termite status
```

**Saída esperada:**
```
Termite Daemon Status
├─ Status: running
├─ Port: 9999
├─ Devices: 0
└─ Version: 2.0.0
```

### Passo 2: Iniciar Emuladores

```bash
# Terminal 2: Emulador 1
$ANDROID_HOME/emulator/emulator -avd wfd_device_1 -no-boot-anim

# Terminal 3: Emulador 2
$ANDROID_HOME/emulator/emulator -avd wfd_device_2 -no-boot-anim

# Aguardar boot (2-3 minutos)
adb wait-for-device
```

### Passo 3: Iniciar React Native Dev Server

```bash
# Terminal 4: Metro Bundler
npm start

# Esperar pela mensagem:
# "Metro waiting on exp://..."
```

### Passo 4: Compilar e Executar

```bash
# Terminal 5: Build & Deploy para Device 1
npm run android -- --device wfd_device_1

# Terminal 6: Deploy para Device 2
npm run android -- --device wfd_device_2
```

---

## Estrutura de Pastas Criada

```
Laboratorio-_-05_WiFi-Direct/
├── docs/
│   ├── ARCHITECTURE.md          ✓ Arquitetura do projeto
│   ├── WIFI_DIRECT_GUIDE.md     ✓ Guia WiFi Direct
│   ├── TERMITE_API.md           ✓ API Termite
│   ├── SETUP.md                 ✓ Este arquivo
│   └── PHASE_1_CHECKLIST.md     ← TODO
│
├── src/
│   ├── components/              ← Componentes React Native
│   │   ├── PeerScanner.tsx      ← TODO (Fase 2)
│   │   └── MsgSender.tsx        ← TODO (Fase 3)
│   │
│   ├── services/                ← Lógica de negócio
│   │   ├── TermiteService.ts    ← TODO (Fase 2)
│   │   ├── DiscoveryService.ts  ← TODO (Fase 2)
│   │   ├── GroupManagerService.ts ← TODO (Fase 3)
│   │   └── MessagingService.ts  ← TODO (Fase 3)
│   │
│   ├── screens/                 ← Telas da app
│   │   ├── ExerciseIScreen.tsx  ← TODO (Fase 2)
│   │   └── ExerciseIIScreen.tsx ← TODO (Fase 3)
│   │
│   ├── types/
│   │   └── index.ts             ← TODO (Tipos TypeScript)
│   │
│   └── App.tsx                  ← TODO (Entry point)
│
├── android/
│   └── app/src/main/java/com/wifidirect/
│       └── TermiteModule.java   ← TODO (Native Module)
│
├── scripts/
│   ├── scenario1-beacons.termite        ← TODO
│   ├── scenario2-meeting.termite        ← TODO
│   └── scenario3-group.termite          ← TODO
│
├── tests/
│   ├── integration/              ← TODO (Testes integração)
│   └── scenarios/                ← TODO (Testes cenários)
│
├── package.json                  ✓ Dependências Node
├── tsconfig.json                 ✓ Configuração TypeScript
├── .eslintrc.js                  ✓ Linter
├── .gitignore                    ✓ Git ignore
└── README.md                     (Arquivo original)

✓ = Criado
← TODO = Próximo passo
```

---

## Verificação de Instalação

Após seguir todos os passos, execute:

```bash
# Testar Node
node --version          # v18.0.0+
npm --version           # 8.0.0+

# Testar Java
java -version          # 17+
javac -version         # 17+

# Testar Android
adb --version          # Android Debug Bridge
sdkmanager --version   # SDK Manager

# Testar Termite
termite --version      # 2.0.0+
termite status        # Daemon running

# Testar React Native
npx react-native --version  # 0.72.0+
```

---

## Troubleshooting

### Problema: "command not found: termite"
```bash
# Solução: Adicionar ao PATH
export PATH="$PATH:$HOME/Android/termite/bin"
echo $PATH | grep termite  # Verificar
```

### Problema: "ANDROID_HOME not set"
```bash
# Solução: Configurar variável
export ANDROID_HOME="$HOME/Android/Sdk"
echo $ANDROID_HOME
```

### Problema: Emulador não inicia
```bash
# Solução: Resetar AVD
$ANDROID_HOME/tools/bin/avdmanager delete avd -n wfd_device_1
# Recriar usando passos acima
```

### Problema: "Cannot find module 'react-native'"
```bash
# Solução: Reinstalar dependências
rm -rf node_modules package-lock.json
npm install
```

### Problema: Termite daemon não responde
```bash
# Solução: Reiniciar
pkill termited
sleep 2
termited -daemon -port 9999
```

---

## Próximos Passos

Após configuração bem-sucedida:

1. ✅ Revisar documentação:
   - [ARCHITECTURE.md](ARCHITECTURE.md)
   - [WIFI_DIRECT_GUIDE.md](WIFI_DIRECT_GUIDE.md)
   - [TERMITE_API.md](TERMITE_API.md)

2. ✅ Testar ambiente:
   ```bash
   # Em um terminal
   termite device add -name "test_device" -x 0 -y 0
   termite device list
   termite device remove -id test_device
   ```

3. ✅ Próxima fase: Implementar Exercício I (PeerScanner)

---

## Recursos Adicionais

- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Android Developer Guide](https://developer.android.com/guide)
- [Termite Documentation](https://termite-testbed.example.com/docs)

---

## Suporte

Para problemas:
1. Verificar logs: `termite log tail -n 100`
2. Verificar status: `termite status --verbose`
3. Consultar documentação: `docs/` folder
4. Criar issue no GitHub

---

**Fase 1 Completa!** ✓

Próximo: [Fase 2 - Implementação Básica (Exercício I)](../README.md#fase-2-implementação-básica)
