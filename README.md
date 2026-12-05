# Batida de Açaí

App de vendas, pedidos, estoque (mochila, casa e produção) e cobranças da Batida de Açaí.

- **Código:** este repositório (GitHub). A tela principal do app fica em `public/batida.html`; a página de pedidos dos clientes em `public/pedir.html` (rota `/pedir`).
- **Banco e login:** Supabase próprio (projeto `batida-de-acai`, região São Paulo). Só os usuários cadastrados em `members` acessam os dados; o público só usa as funções `public_menu` e `place_order` da página de pedidos.
- **Hospedagem:** Vercel (projeto `batida-de-acai`). Publicar somente com autorização do dono.
- **Cópia de segurança:** todo dia às 3h (horário de Brasília) o banco guarda uma cópia completa em `docs_history` (mantém 45 dias).
