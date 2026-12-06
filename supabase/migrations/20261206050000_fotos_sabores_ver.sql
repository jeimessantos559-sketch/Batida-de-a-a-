-- Fotos dos sabores (Receitas > Sabores > Escolher foto).
-- O envio da foto precisa que o membro também possa "ver" o arquivo que acabou de enviar;
-- sem esta regra o Supabase recusa o envio ("new row violates row-level security policy").
-- Quem não é membro continua sem poder enviar, trocar ou apagar fotos.
create policy "sabores ver (membros)" on storage.objects
  for select to authenticated
  using (bucket_id = 'sabores' and public.is_member());
