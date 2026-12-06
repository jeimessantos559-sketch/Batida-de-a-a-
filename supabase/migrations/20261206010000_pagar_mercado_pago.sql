-- Pagar pela conta Mercado Pago na página de pedidos (Checkout Pro).
-- O pedido só entra no app (tabela docs) quando o Mercado Pago aprova o pagamento.
-- Enquanto isso ele fica guardado em mp_checkouts, que só o servidor (service_role) enxerga.

create table if not exists public.mp_checkouts (
  ref uuid primary key default gen_random_uuid(),
  ord jsonb not null,
  valor numeric not null,
  garrafas int not null,
  pref_id text,
  payment_id text,
  status text,
  order_ids jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
alter table public.mp_checkouts enable row level security;
revoke all on public.mp_checkouts from anon, authenticated;
grant all on public.mp_checkouts to service_role;

-- Confere o pedido e calcula o valor, sem gravar nada (usada pelo Pix, cartão e Mercado Pago).
create or replace function public.order_quote(p_name text, p_phone text, p_items jsonb, p_delivery date, p_method text, p_addr text default '', p_note text default '')
returns jsonb
language plpgsql
stable security definer
set search_path to 'public'
as $function$
declare
  v_pricing jsonb; v_flavors jsonb; v_item jsonb; v_total int := 0; v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_phone text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g'); v_name text := btrim(coalesce(p_name,''));
  v_qty int; v_fl text; v_f jsonb; v_price numeric; v_valor numeric := 0; v_items jsonb := '[]'::jsonb;
  v_key text := case when p_method in ('cartao','mercadopago') then 'card' else 'pix' end;
begin
  if length(v_name) < 2 or length(v_name) > 60 then raise exception 'Digite seu nome'; end if;
  if length(v_phone) < 10 or length(v_phone) > 13 then raise exception 'Digite um WhatsApp válido com DDD'; end if;
  if p_method is null or p_method not in ('pix','cartao','mercadopago') then raise exception 'Forma de pagamento inválida'; end if;
  if p_delivery is null or p_delivery < v_today or p_delivery > v_today + 30 then raise exception 'Escolha uma data de entrega entre hoje e os próximos 30 dias'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 10 then raise exception 'Escolha pelo menos 1 sabor'; end if;
  if length(coalesce(p_addr,'')) > 200 or length(coalesce(p_note,'')) > 300 then raise exception 'Texto muito longo'; end if;
  if (select count(*) from public.docs where kind='order' and data->>'source'='link' and created_at > now() - interval '10 minutes') >= 30 then raise exception 'Muitos pedidos agora, tente de novo em alguns minutos'; end if;
  select data into v_pricing from public.docs where id='pricing';
  v_flavors := v_pricing->'flavors';
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_fl := v_item->>'fl'; v_qty := coalesce((v_item->>'qty')::int, 0);
    if v_qty < 1 or v_qty > 20 then raise exception 'Quantidade inválida'; end if;
    v_f := null;
    select f into v_f from jsonb_array_elements(v_flavors) f where f->>'id' = v_fl and coalesce((f->>'off')::boolean,false)=false limit 1;
    if v_f is null then raise exception 'Sabor indisponível'; end if;
    v_price := coalesce(nullif(nullif(v_f->>v_key,''),'0')::numeric, (v_pricing->>v_key)::numeric, 15);
    v_valor := v_valor + v_qty * v_price;
    v_total := v_total + v_qty;
    v_items := v_items || jsonb_build_object('fl', v_fl, 'qty', v_qty);
  end loop;
  if v_total > 50 then raise exception 'Para mais de 50 garrafas, fale direto pelo WhatsApp'; end if;
  return jsonb_build_object('garrafas', v_total, 'valor', v_valor, 'ord', jsonb_build_object(
    'name', v_name, 'phone', v_phone, 'items', v_items,
    'delivery', (extract(epoch from (p_delivery::timestamp at time zone 'America/Sao_Paulo'))*1000)::bigint,
    'addr', btrim(coalesce(p_addr,'')), 'note', btrim(coalesce(p_note,''))));
end $function$;

-- Pedido pelo link com Pix ou cartão: mesmas regras de antes, agora conferidas pela order_quote.
create or replace function public.place_order(p_name text, p_phone text, p_items jsonb, p_delivery date, p_method text, p_addr text default '', p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_q jsonb; v_o jsonb; v_item jsonb; v_id text; v_ids jsonb := '[]'::jsonb; v_n int := 0;
  v_now bigint := (extract(epoch from now())*1000)::bigint;
begin
  if p_method is null or p_method not in ('pix','cartao') then raise exception 'Forma de pagamento inválida'; end if;
  v_q := public.order_quote(p_name, p_phone, p_items, p_delivery, p_method, p_addr, p_note);
  v_o := v_q->'ord';
  for v_item in select * from jsonb_array_elements(v_o->'items') loop
    v_id := substr(md5(random()::text || clock_timestamp()::text), 1, 18);
    insert into public.docs (id, kind, data, created_by) values (v_id, 'order',
      jsonb_build_object('type','order','name',v_o->>'name','phone',v_o->>'phone','qty',(v_item->>'qty')::int,'fl',v_item->>'fl','method',p_method,
        'paid',false,'paidAt',null,'due',null,'delivery',(v_o->>'delivery')::bigint,'addr',v_o->>'addr','note',v_o->>'note',
        'status','todo','createdAt',v_now,'source','link'), null);
    v_ids := v_ids || to_jsonb(v_id);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'pedidos', v_n, 'garrafas', (v_q->>'garrafas')::int, 'ids', v_ids, 'valor', (v_q->>'valor')::numeric);
end $function$;

-- Guarda o pedido que vai ser pago no Mercado Pago (ainda não aparece no app).
create or replace function public.mp_checkout_new(p_name text, p_phone text, p_items jsonb, p_delivery date, p_addr text default '', p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_q jsonb; v_ref uuid;
begin
  if (select count(*) from public.mp_checkouts where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Muitos pedidos agora, tente de novo em alguns minutos';
  end if;
  v_q := public.order_quote(p_name, p_phone, p_items, p_delivery, 'mercadopago', p_addr, p_note);
  delete from public.mp_checkouts where created_at < now() - interval '60 days' and order_ids is null;
  insert into public.mp_checkouts (ord, valor, garrafas)
    values (v_q->'ord', (v_q->>'valor')::numeric, (v_q->>'garrafas')::int)
    returning ref into v_ref;
  return jsonb_build_object('ref', v_ref, 'valor', (v_q->>'valor')::numeric, 'garrafas', (v_q->>'garrafas')::int);
end $function$;

-- Pagamento conferido no Mercado Pago (pelo servidor). Aprovado: cria o pedido já pago, uma única vez.
create or replace function public.mp_confirm(p_ref uuid, p_pay jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c public.mp_checkouts; v_item jsonb; v_id text; v_ids jsonb := '[]'::jsonb;
  v_now bigint := (extract(epoch from now())*1000)::bigint;
  v_st text := coalesce(p_pay->>'status', ''); v_pid text := nullif(p_pay->>'id', '');
  v_tipo text := coalesce(p_pay->>'payment_type_id', '');
  v_amt numeric := coalesce(nullif(p_pay->>'transaction_amount', '')::numeric, 0);
  v_info jsonb;
begin
  select * into c from public.mp_checkouts where ref = p_ref for update;
  if not found then return jsonb_build_object('ok', false, 'status', 'desconhecido'); end if;
  v_info := jsonb_build_object('garrafas', c.garrafas, 'valor', c.valor, 'itens', c.ord->'items', 'entrega', c.ord->'delivery');

  -- pedido já criado: só registra devolução ou cancelamento do mesmo pagamento
  if c.order_ids is not null then
    if v_st in ('refunded','charged_back','cancelled') and v_pid is not distinct from c.payment_id then
      update public.docs set data = data || jsonb_build_object('mpStatus', v_st)
        where id in (select jsonb_array_elements_text(c.order_ids));
      update public.mp_checkouts set status = v_st, updated_at = now() where ref = p_ref;
      return v_info || jsonb_build_object('ok', true, 'status', v_st);
    end if;
    return v_info || jsonb_build_object('ok', true, 'status', coalesce(c.status, 'approved'));
  end if;

  if v_st <> 'approved' then
    update public.mp_checkouts set payment_id = coalesce(v_pid, payment_id), status = nullif(v_st, ''), updated_at = now() where ref = p_ref;
    return v_info || jsonb_build_object('ok', true, 'status', coalesce(nullif(v_st, ''), 'aberto'));
  end if;

  if v_amt + 0.01 < c.valor then
    update public.mp_checkouts set payment_id = v_pid, status = 'valor_divergente', updated_at = now() where ref = p_ref;
    return v_info || jsonb_build_object('ok', false, 'status', 'valor_divergente');
  end if;

  for v_item in select * from jsonb_array_elements(c.ord->'items') loop
    v_id := substr(md5(random()::text || clock_timestamp()::text), 1, 18);
    insert into public.docs (id, kind, data, created_by) values (v_id, 'order',
      jsonb_build_object('type','order','name',c.ord->>'name','phone',c.ord->>'phone','qty',(v_item->>'qty')::int,'fl',v_item->>'fl',
        'method','cartao','paid',true,'paidAt',v_now,'paidMethod','cartao','due',null,'delivery',(c.ord->>'delivery')::bigint,
        'addr',c.ord->>'addr','note',c.ord->>'note','status','todo','createdAt',v_now,'source','link',
        'mpVia','checkout','mpId',v_pid,'mpStatus','approved','mpTipo',v_tipo), null);
    v_ids := v_ids || to_jsonb(v_id);
  end loop;
  update public.mp_checkouts set payment_id = v_pid, status = 'approved', order_ids = v_ids, updated_at = now() where ref = p_ref;
  return v_info || jsonb_build_object('ok', true, 'status', 'approved', 'novo', true);
end $function$;

revoke execute on function public.order_quote(text, text, jsonb, date, text, text, text) from public, anon, authenticated;
revoke execute on function public.mp_checkout_new(text, text, jsonb, date, text, text) from public, anon, authenticated;
revoke execute on function public.mp_confirm(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.order_quote(text, text, jsonb, date, text, text, text) to service_role;
grant execute on function public.mp_checkout_new(text, text, jsonb, date, text, text) to service_role;
grant execute on function public.mp_confirm(uuid, jsonb) to service_role;
