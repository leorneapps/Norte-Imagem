# NorteImagem — Controle Financeiro v1.0

## 📋 Visão Geral

**NorteImagem — Controle Financeiro** é uma Progressive Web App (PWA) desenvolvida especificamente para clínicas de radiologia odontológica, permitindo gerenciamento completo de atendimentos, pacientes, exames, saídas financeiras, depósitos e relatórios com funcionalidade offline.

### Características Principais

- ✅ **Totalmente Offline**: Funciona perfeitamente sem conexão com a internet
- ✅ **Instalável**: Pode ser instalada como aplicativo nativo em dispositivos
- ✅ **Responsivo**: Layout desktop com sidebar fixo e navegação intuitiva
- ✅ **Identidade Visual**: Paleta de cores preto, laranja e branco
- ✅ **Dados Persistentes**: Armazenamento local com IndexedDB
- ✅ **Relatórios**: Análises diárias e mensais de receitas e despesas

---

## 🎯 Módulos Disponíveis

### 1. **Atendimentos** 📋
Registre novos atendimentos de pacientes com:
- Seleção obrigatória de paciente
- Escolha do tipo de exame realizado
- Forma de pagamento (Dinheiro, Pix, Cartão)
- Valor do atendimento
- Observações adicionais
- Histórico de atendimentos do dia

### 2. **Pacientes** 👤
Gerencie a base de pacientes com:
- Cadastro de nome completo
- Telefone para contato
- Observações clínicas
- Lista de todos os pacientes cadastrados
- Edição e exclusão de registros

### 3. **Exames** ⚙️
Cadastro dinâmico de tipos de exames:
- Radiografia Intraoral (padrão)
- Radiografia Panorâmica (padrão)
- Tomografia Computadorizada (padrão)
- Telerradiografia (padrão)
- Radiografia Oclusal (padrão)
- **Adicione novos tipos conforme necessário**
- Edite ou remova tipos de exames

### 4. **Saídas** 💸
Registre despesas operacionais:
- Categorias: Manutenção, Insumos, Funcionários, Radiologista
- Descrição detalhada da saída
- Valor da despesa
- Forma de pagamento (Dinheiro, Pix)
- Histórico de saídas do dia

### 5. **Depósitos** 🏦
Controle de caixa:
- Registro de valores depositados
- Origem do depósito (Dinheiro, Pix)
- Observações sobre o depósito
- Histórico de depósitos do dia

### 6. **Relatórios** 📊
Análises financeiras:
- **Relatório Diário**: Resumo de atendimentos, receitas e despesas do dia
- **Relatório Mensal**: Análise completa do mês com totalizações
- Exportação de dados em JSON

### 7. **Configurações** ⚙️
Gerenciamento do sistema:
- Informações sobre o sistema
- Exportar todos os dados (backup JSON)
- Limpar todos os dados (com confirmação)

---

## 📁 Estrutura de Arquivos

```
norte-imagem/
├── index.html          # Arquivo principal da aplicação
├── styles.css          # Estilos e layout (paleta NorteImagem)
├── app.js              # Lógica completa da aplicação
├── sw.js               # Service Worker para offline
├── manifest.json       # Configuração PWA
├── logo-topo.png       # Logo da empresa
└── README.md           # Este arquivo
```

### Descrição dos Arquivos

| Arquivo | Descrição |
|---------|-----------|
| `index.html` | HTML semântico com estrutura de sidebar e conteúdo responsivo |
| `styles.css` | CSS moderno com paleta preto (#1a1a1a), laranja (#ff9500) e branco (#ffffff) |
| `app.js` | JavaScript com toda lógica: CRUD de dados, cálculos, relatórios, persistência |
| `sw.js` | Service Worker com estratégia cache-first para offline completo |
| `manifest.json` | Configuração PWA com ícones, shortcuts e metadados |
| `logo-topo.png` | Logo "Água Lírios" da empresa |

---

## 🚀 Como Usar

### Instalação Local

1. **Baixe os arquivos** do repositório
2. **Coloque em um servidor web** (recomendado HTTPS):
   ```bash
   # Usando Python
   python3 -m http.server 8000
   
   # Ou usando Node.js
   npx http-server
   ```
3. **Acesse** `http://localhost:8000` no navegador
4. **Instale como PWA** (clique no ícone de instalação no navegador)

### Hospedagem no GitHub Pages

1. **Crie um repositório** no GitHub
2. **Faça upload** de todos os arquivos para a raiz do repositório
3. **Ative GitHub Pages** nas configurações do repositório
4. **Acesse** `https://seu-usuario.github.io/seu-repositorio`
5. **Instale como PWA** no seu dispositivo

### Hospedagem em Servidor Próprio

- Copie todos os arquivos para o diretório raiz do seu servidor web
- Configure HTTPS com certificado SSL válido
- Certifique-se de que o servidor serve `index.html` para rotas não encontradas

---

## 💾 Armazenamento de Dados

Todos os dados são armazenados **localmente** no dispositivo usando:

- **LocalStorage**: Configurações e preferências
- **IndexedDB**: Dados principais (atendimentos, pacientes, exames, saídas, depósitos)

**Nenhum dado é enviado para servidores externos.** Você tem controle total sobre seus dados.

### Backup e Restauração

1. **Exportar Dados**: Vá para Configurações → Exportar Dados
2. **Salve o arquivo JSON** em local seguro
3. **Para restaurar**: Limpe tudo, recarregue a página e importe o arquivo

---

## 🔒 Segurança e Privacidade

- ✅ Funciona completamente offline
- ✅ Nenhum dado é enviado para a internet
- ✅ Dados armazenados localmente no dispositivo
- ✅ Recomenda-se usar HTTPS em produção
- ✅ Faça backups regulares dos seus dados

---

## 📱 Compatibilidade

| Navegador | Desktop | Mobile |
|-----------|---------|--------|
| Chrome/Edge | ✅ | ✅ |
| Firefox | ✅ | ✅ |
| Safari | ✅ | ✅ |
| Opera | ✅ | ✅ |

### Requisitos Mínimos

- Navegador moderno com suporte a:
  - Service Workers
  - IndexedDB
  - LocalStorage
  - ES6 JavaScript

---

## 🎨 Paleta de Cores

| Cor | Hex | Uso |
|-----|-----|-----|
| Preto | `#1a1a1a` | Sidebar, texto principal |
| Laranja | `#ff9500` | Botões, destaque, CTA |
| Branco | `#ffffff` | Fundo, cards |
| Cinza | `#f5f5f5` | Fundo secundário |
| Vermelho | `#e74c3c` | Erros, exclusão |
| Verde | `#27ae60` | Sucesso, confirmação |

---

## 🔧 Desenvolvimento e Customização

### Adicionar Novo Módulo

1. Adicione um botão na sidebar em `index.html`
2. Crie uma seção de conteúdo correspondente
3. Implemente a lógica em `app.js`
4. Atualize o CSS em `styles.css`

### Modificar Categorias de Saídas

Edite o array `saidaCategorias` em `app.js`:

```javascript
const saidaCategorias = [
  'Manutenção',
  'Insumos',
  'Funcionários',
  'Radiologista',
  'Sua Nova Categoria' // Adicione aqui
];
```

### Modificar Tipos de Exames

Edite o array `examesDefault` em `app.js`:

```javascript
const examesDefault = [
  'Radiografia Intraoral',
  'Radiografia Panorâmica',
  'Seu Novo Exame' // Adicione aqui
];
```

---

## 🐛 Troubleshooting

### A aplicação não carrega offline
- Verifique se o Service Worker foi registrado (Console do navegador)
- Limpe o cache do navegador
- Recarregue a página online para atualizar o cache

### Dados não estão sendo salvos
- Verifique se o IndexedDB está habilitado
- Verifique o espaço disponível no dispositivo
- Tente limpar dados do navegador e recarregar

### PWA não instala
- Certifique-se de usar HTTPS
- Verifique se o `manifest.json` está válido
- Tente em outro navegador

---

## 📞 Suporte e Feedback

Para reportar bugs, sugerir melhorias ou tirar dúvidas:

1. **GitHub Issues**: Abra uma issue no repositório
2. **Email**: Envie um email para suporte
3. **Chat**: Entre em contato via chat de suporte

---

## 📄 Licença

Este projeto é fornecido como está para uso interno da clínica NorteImagem.

---

## 🎯 Roadmap Futuro

- [ ] Integração com banco de dados na nuvem
- [ ] Sincronização entre múltiplos dispositivos
- [ ] Autenticação de usuários
- [ ] Relatórios avançados com gráficos
- [ ] Integração com sistemas de pagamento
- [ ] App nativo iOS/Android
- [ ] Agendamento de consultas
- [ ] Notificações push

---

## ✨ Versão

**v1.0** - Lançamento Inicial (22 de Abril de 2026)

---

**Desenvolvido com ❤️ para NorteImagem — Radiologia Odontológica**
