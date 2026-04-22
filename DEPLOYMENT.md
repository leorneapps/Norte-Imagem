# 🚀 Guia de Implantação — NorteImagem PWA

Este documento fornece instruções passo a passo para implantar a aplicação NorteImagem em diferentes plataformas.

---

## 📦 GitHub Pages (Recomendado)

GitHub Pages oferece hospedagem gratuita com HTTPS automático, ideal para PWAs.

### Pré-requisitos

- Conta no GitHub
- Git instalado no seu computador
- Arquivos do projeto NorteImagem

### Passo 1: Criar Repositório no GitHub

1. Acesse [github.com](https://github.com) e faça login
2. Clique em **"+"** → **"New repository"**
3. Nome do repositório: `norte-imagem` (ou outro nome de sua escolha)
4. Descrição: "Sistema PWA de Controle Financeiro para Clínica de Radiologia"
5. Selecione **"Private"** (recomendado para dados sensíveis)
6. Clique em **"Create repository"**

### Passo 2: Clonar e Adicionar Arquivos

```bash
# Clone o repositório vazio
git clone https://github.com/seu-usuario/norte-imagem.git
cd norte-imagem

# Copie todos os arquivos do projeto para esta pasta
# (index.html, styles.css, app.js, sw.js, manifest.json, logo-topo.png, README.md)

# Adicione todos os arquivos
git add .

# Faça o commit
git commit -m "Inicial: NorteImagem PWA v1.0"

# Envie para o GitHub
git push -u origin main
```

### Passo 3: Ativar GitHub Pages

1. Acesse o repositório no GitHub
2. Vá para **Settings** (Configurações)
3. Clique em **"Pages"** no menu lateral esquerdo
4. Em **"Source"**, selecione:
   - Branch: `main`
   - Pasta: `/ (root)`
5. Clique em **"Save"**

### Passo 4: Acessar a Aplicação

Aguarde 1-2 minutos para o deploy ser concluído. Sua aplicação estará disponível em:

```
https://seu-usuario.github.io/norte-imagem/
```

### Passo 5: Instalar como PWA

1. Abra a URL no navegador
2. Clique no ícone de instalação (geralmente no canto superior direito)
3. Selecione **"Instalar"**
4. A aplicação será instalada como um app nativo

---

## 🖥️ Servidor Próprio (Linux/Ubuntu)

Para hospedar em um servidor dedicado com controle total.

### Pré-requisitos

- Servidor Linux com acesso SSH
- Nginx ou Apache instalado
- Certificado SSL (Let's Encrypt é gratuito)
- Domínio próprio (opcional)

### Passo 1: Conectar ao Servidor

```bash
ssh usuario@seu-servidor.com
```

### Passo 2: Criar Diretório do Projeto

```bash
# Crie um diretório para a aplicação
sudo mkdir -p /var/www/norte-imagem
cd /var/www/norte-imagem

# Defina permissões
sudo chown -R $USER:$USER /var/www/norte-imagem
```

### Passo 3: Fazer Upload dos Arquivos

```bash
# Usando SCP (do seu computador)
scp -r ~/norte-imagem/* usuario@seu-servidor.com:/var/www/norte-imagem/

# Ou usando Git
git clone https://github.com/seu-usuario/norte-imagem.git
cp -r norte-imagem/* /var/www/norte-imagem/
```

### Passo 4: Configurar Nginx

Crie um arquivo de configuração:

```bash
sudo nano /etc/nginx/sites-available/norte-imagem
```

Adicione o seguinte conteúdo:

```nginx
server {
    listen 80;
    listen [::]:80;
    
    server_name seu-dominio.com www.seu-dominio.com;
    
    root /var/www/norte-imagem;
    index index.html;
    
    # Redirecionar HTTP para HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    
    server_name seu-dominio.com www.seu-dominio.com;
    
    root /var/www/norte-imagem;
    index index.html;
    
    # Certificados SSL (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/seu-dominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/seu-dominio.com/privkey.pem;
    
    # Configurações SSL
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    
    # Headers de segurança
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Suporte a PWA
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Service Worker
    location /sw.js {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires "0";
    }
    
    # Manifest
    location /manifest.json {
        add_header Content-Type "application/manifest+json";
        add_header Cache-Control "no-cache, no-store, must-revalidate";
    }
    
    # Redirecionar rotas não encontradas para index.html (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Passo 5: Ativar o Site

```bash
# Criar link simbólico
sudo ln -s /etc/nginx/sites-available/norte-imagem /etc/nginx/sites-enabled/

# Testar configuração
sudo nginx -t

# Reiniciar Nginx
sudo systemctl restart nginx
```

### Passo 6: Configurar SSL com Let's Encrypt

```bash
# Instalar Certbot
sudo apt-get install certbot python3-certbot-nginx

# Obter certificado
sudo certbot certonly --nginx -d seu-dominio.com -d www.seu-dominio.com

# Renovação automática (já configurada por padrão)
sudo systemctl enable certbot.timer
```

### Passo 7: Acessar a Aplicação

Sua aplicação estará disponível em:

```
https://seu-dominio.com
```

---

## 🐳 Docker (Avançado)

Para implantação containerizada e escalável.

### Dockerfile

```dockerfile
FROM nginx:alpine

# Copiar arquivos do projeto
COPY norte-imagem/ /usr/share/nginx/html/

# Copiar configuração Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expor porta 80
EXPOSE 80

# Comando padrão
CMD ["nginx", "-g", "daemon off;"]
```

### nginx.conf

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Construir e Executar

```bash
# Construir imagem
docker build -t norte-imagem:latest .

# Executar container
docker run -d -p 80:80 --name norte-imagem norte-imagem:latest

# Acessar em http://localhost
```

---

## ✅ Checklist Pós-Implantação

Após implantar, verifique:

- [ ] Aplicação carrega sem erros
- [ ] Todos os botões funcionam corretamente
- [ ] Dados são salvos localmente
- [ ] PWA pode ser instalada (ícone de instalação visível)
- [ ] Funciona offline após instalação
- [ ] Service Worker está ativo (DevTools → Application → Service Workers)
- [ ] Certificado SSL é válido (sem avisos de segurança)
- [ ] Logo da empresa aparece corretamente
- [ ] Paleta de cores está correta (preto, laranja, branco)
- [ ] Relatórios funcionam corretamente

---

## 🔐 Segurança em Produção

### Headers Essenciais

Certifique-se de que seu servidor envia:

```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'self'
```

### Certificado SSL

- Use HTTPS em produção (obrigatório para PWA)
- Renove certificados automaticamente
- Use certificados de autoridades confiáveis

### Backup

- Faça backup regular dos arquivos
- Mantenha histórico de versões no Git
- Documente todas as customizações

---

## 🆘 Troubleshooting

### PWA não instala
- Verifique se está usando HTTPS
- Valide o `manifest.json` (DevTools → Application)
- Limpe cache do navegador

### Service Worker não funciona
- Verifique se está registrado (DevTools → Application → Service Workers)
- Verifique erros no console
- Recarregue a página offline

### Dados não sincronizam
- Verifique se IndexedDB está habilitado
- Verifique espaço disponível no dispositivo
- Tente exportar/importar dados

---

## 📞 Suporte

Para dúvidas sobre implantação, consulte:

- [Documentação GitHub Pages](https://docs.github.com/en/pages)
- [Documentação Nginx](https://nginx.org/en/docs/)
- [Documentação PWA](https://web.dev/progressive-web-apps/)
- [Let's Encrypt](https://letsencrypt.org/docs/)

---

**Última atualização**: 22 de Abril de 2026
