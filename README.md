# Batata Club Delivery

Código-fonte do cardápio e painel de pedidos, sincronizado com o ChatGPT Sites (versão 28, commit `f0f7302`).

## Desenvolvimento

Use Node.js 24 ou superior:

```sh
npm run build
npm test
```

O build gera `dist/server/index.js` e `worker/store.json`. A aplicação publicada usa Cloudflare Workers e D1; as migrações ficam em `drizzle/`. Configure os recursos e segredos separadamente na hospedagem. O banco de pedidos em produção e as credenciais não fazem parte deste repositório.

Site público: https://batata-club-cardapio.chalkypanda27.chatgpt.site/

Este repositório é uma cópia do código-fonte. Publicações futuras no ChatGPT Sites devem ser sincronizadas separadamente.
