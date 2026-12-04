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

## Padrão obrigatório de instalação PWA (03/12/2026)
- Usar `install-app.js` para abrir a janela “Seu cardápio a um toque.” com abas iPhone/iPad e Android, seleção automática por dispositivo, fechar, copiar link e instalação nativa quando disponível.
- Inserir o script ao final da página com `data-store`, `data-accent` e `data-trigger` (seletor do botão existente). Sem botão existente, o script cria um após o cabeçalho. Adaptar a cor de destaque e nome do estabelecimento, preservar o restante.
- Manter manifest, ícones, HTTPS e service worker próprios de cada domínio. Não substituir service worker de pedidos/notificações. Incluir aviso de internet necessária. No GitHub Pages usar links relativos ao subdiretório do cardápio.
- Validar o gesto de instalação no Safari/iPhone e Chrome/Android; nunca prometer instalação nativa em navegador interno ou sem os requisitos PWA.
- Referência original: `web/install-app.js`, `web/install-app.css` e layout de instalação do Batata Club.

## Cadastro do cliente — padrão obrigatório (03/12/2026)
- Janela Meu cadastro conforme Lu Silva Sushi, com nome, WhatsApp obrigatório (DDD + número), cidade, rua, número/S/N, bairro, complemento opcional e referência quando necessária.
- Salvar localmente por estabelecimento, sem login, preencher os próximos pedidos automaticamente, permitir edição e exclusão. Não compartilhar cadastros entre negócios.
- Validar WhatsApp no cadastro e na finalização de delivery (normalizar número brasileiro com DDD, 10 ou 11 dígitos, opcional prefixo 55). Bloquear envio de delivery sem contato válido. Incluir contato no pedido e mensagem ao restaurante; preservar dados de pedidos antigos sem telefone.
- No painel protegido, mostrar botão Falar com cliente no WhatsApp em cada pedido com telefone válido (wa.me/55...), abrir em nova aba sem enviar automaticamente. Não exibir dados pessoais no cardápio público ou em endpoints não autenticados.

## Pedidos no local — padrão obrigatório (04/12/2026)
- Quando houver consumo no estabelecimento, exigir número da mesa válido (inteiro positivo), e nome do cliente; dispensar cadastro, WhatsApp e endereço para consumo na mesa. Não reutilizar automaticamente mesa de pedido anterior.
- Ocultar endereço de entrega, taxa, seleção de pagamento e troco. Exibir botão Enviar pedido diretamente; registrar pagamento como pendente/a definir no local, sem considerar pago. Validar mesa e modalidade também no servidor quando houver API.
- Identificar mesa no painel, comanda e mensagem enviada; preservar o checkout de delivery e distinguir retirada de consumo no local quando oferecidos separadamente.

- Exceção para mesa: somente nome e número da mesa obrigatórios, sem abrir cadastro nem exigir WhatsApp. Não armazenar a mesa no cadastro. O servidor deve aceitar pedidos locais sem telefone. Delivery continua exigindo cadastro e contato.

## PIX — padrão oficial (04/12/2026)
Ao selecionar PIX no delivery, abrir diretamente a chave oficial do estabelecimento. Após copiar (ou orientar cópia manual), mostrar Enviar pedido na própria janela; não voltar à tela de pagamento. Reutilizar o envio existente e impedir duplicatas. Se o destino for WhatsApp, abrir a conversa com a mensagem pronta para o cliente confirmar o envio. Se o destino for painel, registrar diretamente na API e mostrar confirmação somente após sucesso. Copiar a chave não confirma pagamento. Sem chave oficial cadastrada, não inventar; manter pagamento a combinar e solicitar configuração. Pedidos na mesa permanecem sem pagamento antecipado.
