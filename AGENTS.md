# Regras do projeto Batida de Açaí

- Responder sempre em português.
- Mudanças vão para o GitHub; **publicar na Vercel só quando o dono autorizar**.
- Antes de cada publicação: cópia de segurança da tabela `public.docs` e conferência depois (nada some, nada muda sem querer).
- Não mexer no repositório `produ-o-dryko-companion` (é de outro projeto).

## Acesso
- O app só mostra dados para quem está em `public.members` (função `public.is_member()`, e-mail em minúsculas). Membros são adicionados só pelo banco, nunca pelo app.
- Login por usuário (ex.: `jeimes.santos`), que vira o e-mail `usuario@batida-acai.app`; a senha recebe o complemento fixo `#batida`.
