# 🗳️ Urna Eletrônica - Simulação Electron

Um simulador realista de urna eletrônica desenvolvido com **Electron**, replicando o comportamento e interface de máquinas de votação brasileiras.

## 📋 Visão Geral

Este projeto implementa uma aplicação desktop que simula o processo de votação eletrônica, permitindo:

- **Votação interativa** para candidatos cadastrados
- **Armazenamento persistente** de votos
- **Consulta de resultados** agregados
- **Interface realista** similar às urnas reais

### Tecnologias Utilizadas

| Tecnologia | Versão | Propósito |
|-----------|--------|----------|
| **Node.js** | - | Runtime JavaScript |
| **Electron** | ^31.7.7 | Framework desktop |
| **HTML5** | - | Markup |
| **CSS3** | - | Estilos |
| **JavaScript** | ES6+ | Lógica de negócio |

---

## 📁 Estrutura do Projeto

```
urna/
├── package.json                    # Configurações do projeto e dependências
├── README.md                       # Este arquivo
│
├── data/
│   ├── candidates.json             # Lista de candidatos com dados
│   └── votes.json                  # Registros de votos (gerado em runtime)
│
├── assets/
│   └── images/
│       └── fotos/                  # Fotografias dos candidatos
│           ├── lula.jpg
│           ├── bolsonaro.jpg
│           └── [outras imagens]
│
└── src/
    ├── main/
    │   └── main.cjs                # Processo principal (Node.js puro)
    │
    ├── preload/
    │   └── preload.cjs             # Bridge seguro entre renderer e main
    │
    └── renderer/
        ├── index.html              # Estrutura HTML da urna
        ├── renderer.js             # Lógica da interface (DOM)
        └── style.css               # Estilos CSS (design da urna)
```

---

## 🎯 Fluxo de Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                    ELECTRON APP                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────┐         ┌──────────────────┐        │
│  │  MAIN PROCESS    │◄────────►│ PRELOAD BRIDGE   │        │
│  │  (main.cjs)      │         │ (preload.cjs)    │        │
│  │                  │         │                  │        │
│  │ • IPC Listeners  │         │ • contextBridge │        │
│  │ • File I/O       │         │ • exposeInMain  │        │
│  │ • Segurança      │         └──────────────────┘        │
│  └──────────────────┘                ▲                     │
│                                       │                    │
│                    ┌──────────────────┘                    │
│                    │                                       │
│  ┌─────────────────▼──────────────┐                       │
│  │   RENDERER PROCESS             │                       │
│  │   (UI - HTML/CSS/JS)           │                       │
│  │                                │                       │
│  │  renderer.js ◄──► index.html   │                       │
│  │     (JS Logic)      + CSS      │                       │
│  └────────────────────────────────┘                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔧 Componentes Principais

### 1. **main.cjs** - Processo Principal
Responsável pela lógica de negócio e acesso ao sistema de arquivos:

| Função | Descrição |
|--------|-----------|
| `createWindow()` | Cria a janela principal da urna |
| `getVotesFile()` | Retorna o caminho do arquivo de votos |
| `assertSafePath()` | Valida segurança de caminhos (previne path traversal) |
| IPC Handler: `get-candidates` | Lê e retorna candidatos de `candidates.json` |
| IPC Handler: `confirm-vote` | Registra voto no arquivo `votes.json` |
| IPC Handler: `get-results` | Calcula resultados agregados |

**Segurança:**
- ✅ Context isolation ativado
- ✅ Node integration desativado
- ✅ Preload script para exposição segura de APIs

### 2. **preload.cjs** - Bridge Seguro
Expõe apenas 3 métodos necessários ao renderer via `contextBridge`:

```javascript
window.electronAPI.getCandidates()  // → Promise<candidates>
window.electronAPI.confirmVote(vote) // → Promise<void>
window.electronAPI.getResults()    // → Promise<results>
```

### 3. **index.html** - Interface
Layout estilo urna real com:
- **Tela digital** (500x420px)
- **Teclado numérico** (0-9)
- **Botões de controle:**
  - ⬜ Branco (voto em branco)
  - 🔄 Corrige (limpa entrada)
  - ✔️ Confirma (valida voto)
  - 📊 Resultados (mostra apuração)

### 4. **renderer.js** - Lógica da Interface
Gerencia estados e interações:

| Estado | Descrição |
|--------|-----------|
| `START` | Tela inicial, aguardando entrada |
| `VOTING` | Usuário digitando número do candidato |
| `BLANK` | Voto em branco confirmado |
| `NULLED` | Voto nulo (número não encontrado) |
| `CONFIRMED` | Voto registrado com sucesso |

### 5. **style.css** - Design
Emula visualmente uma urna real:
- Painel cinzento com borda em relevo
- Tela com efeito de LCD
- Teclado numérico com estilo físico
- Animação de "piscar" para voto nulo

---

## 📊 Formato de Dados

### candidates.json
```json
{
  "13": {
    "name": "EMANUEL",
    "party": "PT",
    "photo": "../../assets/images/lula.jpg"
  },
  "22": {
    "name": "LENILDO",
    "party": "PL",
    "photo": "../../assets/images/bolsonaro.jpg"
  },
  "50": {
    "name": "CANDIDATO TESTE",
    "party": "PSOL",
    "photo": ""
  }
}
```

**Nota:** Chaves são os números de votação (2 dígitos para vereador).

### votes.json (Gerado em Runtime)
```json
[
  {
    "vote": "13",
    "timestamp": "2025-04-21T14:30:45.123Z",
    "type": "NORMAL"
  },
  {
    "vote": "00",
    "timestamp": "2025-04-21T14:31:12.456Z",
    "type": "BLANK"
  },
  {
    "vote": "99",
    "timestamp": "2025-04-21T14:32:01.789Z",
    "type": "NULL"
  }
]
```

---

## 🚀 Como Usar

### Pré-requisitos
- **Node.js** 16+ instalado
- **npm** (ou yarn)

### Instalação

```bash
# 1. Clone ou navegue para o diretório do projeto
cd e:\SDD\projetos\urna

# 2. Instale as dependências
npm install
```

### Executar

```bash
# Inicia a aplicação Electron
npm start
```

Ou manualmente:
```bash
npx electron .
```

### Fluxo de Votação

1. **Tela inicial:** "Pressione um número para começar"
2. **Digite o número:** Ex: `13` para EMANUEL
3. **Confirme dados:** Verifique nome, partido e foto
4. **Botões de ação:**
   - **Corrige** (C): Volta e permite nova entrada
   - **Branco** (B): Registra voto em branco
   - **Confirma** (ENTER): Registra voto para o candidato
5. **Encerramento:** Mensagem de sucesso e retorno à tela inicial

---

## ➕ Como Adicionar Candidatos

### Passo 1: Adicionar foto
1. Coloque a imagem em `assets/images/fotos/`
2. Anote o caminho relativo (ex: `../../assets/images/fotos/candidato.jpg`)

### Passo 2: Editar candidates.json
```json
{
  "99": {
    "name": "NOME COMPLETO",
    "party": "SIGLA PARTIDO",
    "photo": "../../assets/images/fotos/candidato.jpg"
  }
}
```

### Passo 3: Reiniciar aplicação
Feche e releia a app. Os novos candidatos carregarão automaticamente.

---

## 🔒 Segurança

### Implementações
- ✅ **Context Isolation:** Renderer e Main separados
- ✅ **Content Security Policy (CSP):** Scripts inline bloqueados
- ✅ **Path Validation:** Função `assertSafePath()` previne path traversal
- ✅ **IPC Chamadas:** Apenas métodos explícitos expostos
- ✅ **No Node Integration:** Renderer não tem acesso ao módulo `require()`

### Pontos de Atenção
⚠️ **DevTools:** Aberto automaticamente em desenvolvimento (remover em produção)
⚠️ **CORS:** Não aplicável (app local), mas CSP está configurada

---

## 🐛 Troubleshooting

| Problema | Solução |
|----------|---------|
| **"npm start" falha** | Execute `npm install` e tente novamente |
| **Imagens não carregam** | Verifique o caminho em `candidates.json` |
| **Arquivo votes.json não aparece** | Voto não foi confirmado ou erro de escrita |
| **DevTools não abre** | Você está em produção (padrão) |

---

## 📦 Scripts NPM

```json
{
  "start": "set ELECTRON_RUN_AS_NODE=&& electron ."
}
```

| Script | Comando | Descrição |
|--------|---------|-----------|
| `npm start` | `electron .` | Inicia a aplicação |

---

## 🔮 Melhorias Futuras

- [ ] Persistência de votos em banco de dados
- [ ] Relatórios estatísticos em tempo real
- [ ] Autenticação de eleitores
- [ ] Modo kiosk (tela cheia)
- [ ] Exportação de resultados em PDF
- [ ] Suporte a múltiplas cargos (Presidente, Governador, etc.)
- [ ] Testes automatizados
- [ ] Build para executável (.exe)

---

## 📄 Licença

ISC (conforme `package.json`)

---

## 👤 Informações do Projeto

| Campo | Valor |
|-------|-------|
| **Nome** | urna-electron |
| **Versão** | 1.0.0 |
| **Descrição** | Simulador de urna eletrônica com Electron |
| **Data de Criação** | 21 de abril de 2026 |

---

## 📞 Notas

- Este é um **simulador educacional** de urnas eletrônicas reais
- Os candidatos e dados são fictícios para fins de demonstração
- A aplicação armazena votos localmente em `userData`

---

**Última atualização:** 21 de abril de 2026
