# Click Forge — base de sistemas comerciais

Ramificação de desenvolvimento independente. Não publicar esta branch como um novo cliente sem personalização. A branch main permanece exclusiva do Batata Club.

## Estrutura de produto
- Núcleo: autenticação, permissões, painel, clientes, notificações e relatórios.
- Alimentação (Click Food): catálogo, carrinho, pedidos, entregas, impressão e fechamento.
- Agendamentos: profissionais, serviços, disponibilidade e agenda (módulo a desenvolver).
- Comércio e serviços: estoque, vendas, ordens de serviço e orçamentos (módulos a desenvolver).

## Processo obrigatório para cada cliente
1. Criar repositório privado independente, a partir da base, com histórico revisado ou snapshot limpo.
2. Remover dados, logotipo, cardápio, fotos, e-mail e contatos do Batata Club. Revisar web/original.html, web/admin.html, build.mjs, código do servidor, manifestos e configurações do worker. O build atual aplica uma taxa fixa de R$ 5,00 do Batata Club; parametrizar antes de reutilizar.
3. Usar banco D1 ou equivalente exclusivo, migrations novas, segredos, sessões e chaves de push próprios. Nunca compartilhar banco, senha, tokens, PIX ou credenciais entre clientes.
4. Configurar nome, domínio, tema, horários, moeda, entrega, contato e módulos de forma independente. Não vincular o novo sistema ao ambiente de produção do Batata Club.
5. Executar npm run build e npm test (Node.js 24+), revisar artefatos e testar autenticação, pedido, impressão, alertas, relatórios e acesso móvel em ambiente separado.
6. Publicar em hospedagem independente e validar o domínio. Alterações futuras devem partir do repositório do respectivo cliente.

## Estado atual
Esta branch preserva o código original como referência técnica; ainda não é um template anonimizado nem um produto multiempresa pronto. Os módulos de agenda, estoque e ordens de serviço não estão implementados. Não houve migração ou implantação neste passo.
