# Click Food — modelo de cardápio digital

O modelo visual e funcional completo do Batata Club está preservado nesta ramificação, junto ao painel. Não copie os dados de operação para outro cliente.

## Arquivos de referência
- `web/original.html`: interface responsiva, categorias, produtos, carrinho, checkout e identidade visual.
- `build.mjs`: montagem final do cardápio e integração com painel e API.
- `web/admin.html`, `web/panel.js`, `web/panel.css`: painel de pedidos, impressão, notificações e resumo.
- `web/manifest.webmanifest`, `web/sw.js`, `web/install-app.js`, `web/install-app.css`: instalação PWA.
- `worker/api.mjs`, `worker/domain.mjs`, `drizzle/`: API, regras e banco de dados.

## Novo cliente
Use `store.example.json` como ponto de partida para o cadastro de marca, paleta, contato, horários, cidades, taxas, pagamentos e produtos. O arquivo está vazio de dados reais e com pedidos desabilitados. Ele é um exemplo de configuração, ainda não conectado automaticamente ao build original. Antes de publicar, adapte o build, remova as fotos e dados da loja original e configure infraestrutura e credenciais próprias.

Preservar como padrão: categorias navegáveis, fotos ampliáveis, carrinho com total, endereço e forma de pagamento, disponibilidade por horário, instalação no celular e gestão de pedidos integrada. Personalizar layout, imagens e dados para cada estabelecimento. Assinatura Click Food discreta no topo com identidade aprovada da Click Forge.

## Segurança
Não publicar a branch de referência diretamente. Criar projeto e banco exclusivos. Revisar autenticação, preços, entregas, notificações e impressão em ambiente separado antes de liberar pedidos.
