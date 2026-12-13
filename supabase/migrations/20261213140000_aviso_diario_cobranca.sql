-- Aviso diário de cobranças no celular (Web Push). Aplicada em 13/12/2026.
-- Aparelhos que recebem o aviso, com o horário escolhido (hora de Brasília).
create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  hour smallint not null default 10 check (hour between 0 and 23),
  user_id uuid default auth.uid(),
  last_day date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "avisos (membros)" on public.push_subs;
create policy "avisos (membros)" on public.push_subs for all to authenticated
  using (public.is_member()) with check (public.is_member());
revoke all on public.push_subs from anon;
revoke truncate, references, trigger on public.push_subs from authenticated;

-- Quantas cobranças vencem até hoje e o total, com as mesmas regras do card "Cobrar hoje" do app:
-- vendas fiado não pagas (agrupadas por cliente) + pedidos fiado não entregues e não pagos
-- (agrupados pelo telefone ou nome).
create or replace function public.cob_hoje() returns jsonb
language sql stable security definer set search_path = public as $$
with lim as (
  select (extract(epoch from ((date_trunc('day', now() at time zone 'America/Sao_Paulo') + interval '1 day') at time zone 'America/Sao_Paulo')) * 1000)::numeric as amanha
), pr as (
  select coalesce(nullif(data->>'pix','')::numeric, 15) as base, coalesce(data->'flavors','[]'::jsonb) as fls from docs where id = 'pricing'
), d as (
  select id, data,
    case jsonb_typeof(data->'paid') when 'boolean' then (data->'paid')::text::boolean
      when 'number' then (data->>'paid')::numeric <> 0 when 'string' then data->>'paid' <> '' else false end as pago,
    case when jsonb_typeof(data->'due') = 'number' then (data->>'due')::numeric
      when data->>'due' ~ '^\d+(\.\d+)?$' then (data->>'due')::numeric end as due,
    case when data->>'qty' ~ '^-?\d+(\.\d+)?$' then (data->>'qty')::numeric else 0 end as qty
  from docs where data->>'type' in ('sale','order')
), preco as (
  select d.id, coalesce(nullif((select (f->>'pix') from pr, jsonb_array_elements(pr.fls) f where f->>'id' = d.data->>'fl' limit 1),'')::numeric,
     (select nullif(pr.fls->0->>'pix','')::numeric from pr where not exists (select 1 from jsonb_array_elements(pr.fls) f where f->>'id' = d.data->>'fl')),
     (select base from pr)) as unit
  from d
), itens as (
  select 'v:' || (d.data->>'clientId') as k,
    case when d.data->>'total' is not null and d.data->>'total' <> '' and d.data->>'total' ~ '^-?\d+(\.\d+)?$'
           and ((d.data->>'total')::numeric <> 0 or coalesce(d.data->>'free','') in ('true'))
         then (d.data->>'total')::numeric else d.qty * coalesce(nullif(p.unit,0),(select base from pr)) end as v
  from d join preco p on p.id = d.id, lim
  where d.data->>'type' = 'sale' and not d.pago and d.data->>'method' = 'fiado' and d.due is not null and d.due <> 0 and d.due < lim.amanha
    and exists (select 1 from docs c where c.id = d.data->>'clientId' and coalesce(c.data->>'type','') not in ('sale','order','archive','expense'))
  union all
  select 'p:' || coalesce(nullif(right(regexp_replace(coalesce(d.data->>'phone',''), '\D', '', 'g'), 9), ''), lower(trim(coalesce(d.data->>'name','')))) as k,
    d.qty * coalesce(nullif(p.unit,0),(select base from pr)) as v
  from d join preco p on p.id = d.id, lim
  where d.data->>'type' = 'order' and coalesce(d.data->>'status','') <> 'done' and d.data->>'method' = 'fiado' and not d.pago
    and d.due is not null and d.due <> 0 and d.due < lim.amanha
)
select jsonb_build_object('n', count(distinct k), 'v', coalesce(sum(v),0)) from itens;
$$;

-- Chaves VAPID e segredo do agendamento (guardados no cofre: vapid_public, vapid_private, cobranca_cron).
create or replace function public.push_cfg() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets where name in ('vapid_public','vapid_private','cobranca_cron');
$$;

revoke all on function public.cob_hoje() from public, anon, authenticated;
revoke all on function public.push_cfg() from public, anon, authenticated;
grant execute on function public.cob_hoje() to service_role;
grant execute on function public.push_cfg() to service_role;

-- Agendamento (feito à parte, fora da migração, porque usa o segredo do cofre):
-- select cron.schedule('aviso-cobranca', '*/20 * * * *', $$
--   select net.http_post(url := 'https://hlcsygpvfvshiispezgb.supabase.co/functions/v1/cobranca-aviso',
--     headers := jsonb_build_object('Content-Type','application/json','x-cron',
--       (select decrypted_secret from vault.decrypted_secrets where name='cobranca_cron')),
--     body := '{}'::jsonb, timeout_milliseconds := 20000) $$);
