-- =====================================================================================
-- PetLife · esquema de base de datos para Supabase (Postgres 15 o más nuevo)
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo completo → Run. Después corre semilla.sql.
-- Reglas que este esquema hace cumplir en el servidor (no en el navegador):
--   · Cada cliente solo ve y cambia SUS filas (Row Level Security con auth.uid()).
--   · Los precios y el total de un pedido los calcula la función crear_pedido con la tabla products y los ajustes;
--     lo que mande el navegador como precio se ignora. Los planes se cobran POR CAJA: el precio sale del costo
--     (alimento a precio de revendedor + envío + consumibles de los días que dura) con margen y comisión, y la caja
--     sale cuando se le acaba el bulto. Cobro y entrega van al mismo ritmo (frecuencia_dias).
--   · Sin pasarela de pago conectada, todo pedido nace "pendiente_pago" con modo_pago "desarrollo".
--     Ninguna función de este archivo marca un pedido como pagado.
--   · Los avisos por correo empiezan apagados y piden fecha de consentimiento para encenderse.
--   · La analítica (esquema "analitica") no está expuesta a la API pública.
-- =====================================================================================

-- ---------- Ajustes del negocio ----------
create table if not exists public.ajustes (
  clave text primary key,
  valor numeric not null,
  nota  text
);

-- ---------- Clientes (1 a 1 con auth.users) ----------
create table if not exists public.customers (
  id          uuid primary key references auth.users (id) on delete cascade,
  nombre      text check (char_length(nombre) <= 80),
  telefono    text check (telefono ~ '^[0-9 ]{10,14}$'),
  calle       text check (char_length(calle) <= 120),
  colonia     text check (char_length(colonia) <= 80),
  cp          text check (cp ~ '^83[0-9]{3}$'),            -- solo Hermosillo por ahora
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- ---------- Mascotas (solo perros) ----------
create table if not exists public.pets (
  id              uuid primary key default gen_random_uuid(),
  customer_id     uuid not null default auth.uid() references public.customers (id) on delete cascade,
  nombre          text not null check (char_length(nombre) between 1 and 20),
  especie         text not null default 'perro' check (especie = 'perro'),
  raza            text check (char_length(raza) <= 40),
  tam             text check (tam in ('pequeno', 'mediano')),
  nacimiento      date,
  peso_kg         numeric(4,1) check (peso_kg between 0.5 and 60),
  actividad       text check (actividad in ('baja', 'media', 'alta')),
  sensibilidades  text[] not null default '{}',
  preferencia     text check (preferencia in ('pollo', 'cordero')),
  restricciones   text[] not null default '{}',
  alimento_actual text check (char_length(alimento_actual) <= 60),
  foto_url        text,                                      -- para Supabase Storage; hoy la foto se queda en el navegador
  notas           text check (char_length(notas) <= 140),
  creado          timestamptz not null default now(),
  actualizado     timestamptz not null default now()
);
create index if not exists pets_customer on public.pets (customer_id);
-- 2.1 (dic 2026): sexo y objetivo, opcionales. No cambian la porción. Se puede correr sobre una base existente.
alter table public.pets add column if not exists sexo text check (sexo in ('macho', 'hembra'));
alter table public.pets add column if not exists objetivo text check (objetivo in ('mantener', 'crecer', 'bajar', 'otra'));
-- Historial de cambios del perfil (lo escribe el cliente; lo protege la misma política RLS de su fila). Máximo 20 entradas.
alter table public.pets add column if not exists cambios jsonb not null default '[]'
  check (jsonb_typeof(cambios) = 'array' and jsonb_array_length(cambios) <= 20);

-- ---------- Catálogo (se llena con semilla.sql, a partir de datos.js) ----------
create table if not exists public.products (
  id           text primary key,
  categoria    text not null check (categoria in ('alimento', 'premios', 'higiene', 'juguetes', 'paseo')),
  marca        text not null,
  nombre       text not null,
  presentacion text,
  kg           numeric(6,2),
  precio       numeric(10,2) not null check (precio > 0),     -- precio de tienda publicado, con IVA
  grupo        text not null default 'suelto' check (grupo in ('alimento', 'consumible', 'kit', 'suelto')),
  costo        numeric(10,2),                                 -- precio de revendedor, si se conoce
  costo_estimado boolean not null default false,              -- true: costo calculado con el descuento de revendedor (ajustes)
  por_mes      numeric(4,1),                                  -- consumibles: piezas al mes
  hasta_meses  int,                                           -- alimento de cachorro: hasta qué edad
  etapa        text check (etapa in ('cachorro', 'adulto')),
  fuente       text not null,                                 -- tienda donde se consultó
  url          text,
  consultado   text,                                          -- fecha de consulta del precio
  activo       boolean not null default true
);
create table if not exists public.plans (
  id     text primary key,
  nombre text not null,
  linea  text,
  activo boolean not null default true
);

-- ---------- Pedidos ----------
create sequence if not exists public.pedido_seq;
create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  numero      text not null unique default 'PL-' || lpad(nextval('public.pedido_seq')::text, 5, '0'),
  customer_id uuid not null references public.customers (id) on delete restrict,
  estado      text not null default 'pendiente_pago'
              check (estado in ('pendiente_pago', 'pagado', 'preparando', 'enviado', 'entregado', 'cancelado')),
  modo_pago   text not null default 'desarrollo' check (modo_pago in ('desarrollo', 'produccion')),
  metodo      text check (metodo in ('Tarjeta', 'OXXO', 'Transferencia')),   -- preferencia; nunca datos de tarjeta
  subtotal    numeric(10,2) not null default 0,
  envio       numeric(10,2) not null default 0,
  total       numeric(10,2) not null default 0,
  entrega     jsonb not null,
  creado      timestamptz not null default now()
);
create index if not exists orders_customer on public.orders (customer_id, creado desc);

create table if not exists public.order_items (
  id              bigint generated always as identity primary key,
  order_id        uuid not null references public.orders (id) on delete cascade,
  concepto        text not null default 'producto' check (concepto in ('producto', 'caja', 'kit')),
  product_id      text references public.products (id),
  plan_id         text references public.plans (id),
  nombre          text not null,
  cantidad        int not null check (cantidad between 1 and 20),
  precio_unitario numeric(10,2) not null check (precio_unitario >= 0),
  check ((concepto = 'producto') = (product_id is not null)),
  check ((concepto = 'producto') = (plan_id is null))
);
create index if not exists order_items_order on public.order_items (order_id);

-- ---------- Suscripciones ----------
create table if not exists public.subscriptions (
  id                 uuid primary key default gen_random_uuid(),
  customer_id        uuid not null references public.customers (id) on delete cascade,
  pet_id             uuid references public.pets (id) on delete set null,
  plan_id            text not null references public.plans (id),
  order_id           uuid references public.orders (id),
  estado             text not null default 'pendiente_pago' check (estado in ('pendiente_pago', 'activa', 'pausada', 'cancelada')),
  estado_antes_pausa text check (estado_antes_pausa in ('pendiente_pago', 'activa')),
  pago_confirmado    boolean not null default false,          -- solo lo cambia la integración con la pasarela (pendiente)
  frecuencia_dias    int check (frecuencia_dias between 14 and 120),   -- cada cuánto sale la caja y se cobra
  precio_caja        numeric(10,2) check (precio_caja > 0),
  perro              jsonb not null default '{}',                        -- peso, meses, actividad y tamaño con que se cotizó
  proxima_entrega    date,
  proximo_cobro      date,                                               -- el mismo día que la entrega
  plan_desde         date,
  cancelada          timestamptz,
  creado             timestamptz not null default now()
);
create unique index if not exists una_suscripcion_viva on public.subscriptions (customer_id) where estado <> 'cancelada';

-- ---------- Avisos: preferencias con consentimiento y cola de envío ----------
create table if not exists public.notification_preferences (
  customer_id         uuid primary key default auth.uid() references public.customers (id) on delete cascade,
  aviso_cobro         boolean not null default false,
  alimento_por_acabar boolean not null default false,
  novedades           boolean not null default false,
  canal               text not null default 'correo' check (canal in ('correo')),
  consentimiento      timestamptz,
  actualizado         timestamptz not null default now(),
  check (consentimiento is not null or not (aviso_cobro or alimento_por_acabar or novedades))
);
-- Cola: lo que habría que enviar. Un proceso de servidor (pendiente: proveedor de correo) la lee y marca "enviada".
create table if not exists public.notifications (
  id          bigint generated always as identity primary key,
  customer_id uuid not null references public.customers (id) on delete cascade,
  tipo        text not null check (tipo in ('pedido_registrado', 'aviso_cobro', 'alimento_por_acabar', 'suscripcion_cambiada', 'novedades')),
  programada  timestamptz not null,
  estado      text not null default 'pendiente' check (estado in ('pendiente', 'enviada', 'omitida', 'fallida')),
  datos       jsonb not null default '{}',
  creado      timestamptz not null default now()
);

-- ---------- Eventos de analítica (anónimos: sin nombre, correo ni teléfono) ----------
create table if not exists public.events (
  id     bigint generated always as identity primary key,
  nombre text not null check (nombre ~ '^[a-z_]{3,40}$'),
  props  jsonb not null default '{}' check (pg_column_size(props) <= 2048),
  sesion text check (char_length(sesion) <= 20),
  creado timestamptz not null default now()
);
create index if not exists events_nombre on public.events (nombre, creado);

-- =====================================================================================
-- Seguridad: RLS en todas las tablas. Sin política = sin acceso.
-- =====================================================================================
alter table public.ajustes                  enable row level security;
alter table public.customers                enable row level security;
alter table public.pets                     enable row level security;
alter table public.products                 enable row level security;
alter table public.plans                    enable row level security;
alter table public.orders                   enable row level security;
alter table public.order_items              enable row level security;
alter table public.subscriptions            enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notifications            enable row level security;
alter table public.events                   enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- Catálogo: lectura pública
grant select on public.products, public.plans to anon, authenticated;
create policy "catalogo visible" on public.products for select to anon, authenticated using (activo);
create policy "planes visibles"  on public.plans    for select to anon, authenticated using (activo);

-- Cliente: solo su fila
grant select, insert, update on public.customers to authenticated;
create policy "cliente lee su fila"      on public.customers for select to authenticated using (id = (select auth.uid()));
create policy "cliente crea su fila"     on public.customers for insert to authenticated with check (id = (select auth.uid()));
create policy "cliente cambia su fila"   on public.customers for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Mascotas: solo las suyas
grant select, insert, update, delete on public.pets to authenticated;
create policy "mascotas propias" on public.pets for all to authenticated
  using (customer_id = (select auth.uid())) with check (customer_id = (select auth.uid()));

-- Pedidos y suscripciones: el cliente solo lee; se crean y cambian con las funciones de abajo
grant select on public.orders, public.order_items, public.subscriptions, public.notifications to authenticated;
create policy "pedidos propios"       on public.orders        for select to authenticated using (customer_id = (select auth.uid()));
create policy "partidas propias"      on public.order_items   for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.customer_id = (select auth.uid())));
create policy "suscripciones propias" on public.subscriptions for select to authenticated using (customer_id = (select auth.uid()));
create policy "avisos propios"        on public.notifications for select to authenticated using (customer_id = (select auth.uid()));

-- Preferencias de avisos: el cliente las lee y cambia
grant select, insert, update on public.notification_preferences to authenticated;
create policy "preferencias propias" on public.notification_preferences for all to authenticated
  using (customer_id = (select auth.uid())) with check (customer_id = (select auth.uid()));

-- Eventos: cualquiera puede registrar uno; nadie los lee desde la API
grant insert on public.events to anon, authenticated;
create policy "registrar evento" on public.events for insert to anon, authenticated with check (true);

-- =====================================================================================
-- Al registrarse alguien (enlace por correo), se crea su fila de cliente y sus avisos, todos apagados
-- =====================================================================================
create or replace function public.nuevo_cliente() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.customers (id) values (new.id) on conflict (id) do nothing;
  insert into public.notification_preferences (customer_id) values (new.id) on conflict (customer_id) do nothing;
  return new;
end $$;
drop trigger if exists al_registrarse on auth.users;
create trigger al_registrarse after insert on auth.users for each row execute function public.nuevo_cliente();

-- =====================================================================================
-- Porción estimada y precio por caja (la misma regla que nucleo.js; es una estimación, no una indicación veterinaria)
-- =====================================================================================
create or replace function public.porcion_g(p_peso numeric, p_meses int, p_actividad text) returns int
language sql immutable set search_path = public, pg_temp as $$
  select greatest(25, round(214 * power(greatest(p_peso, 0.5) / 12.4, 0.75)
    * (case p_actividad when 'baja' then 0.85 when 'alta' then 1 else 0.93 end)
    * (case when p_meses is not null and p_meses < 4 then 1.3 else 1 end) / 5) * 5)::int
$$;

create or replace function public.ajuste(p_clave text) returns numeric
language sql stable security definer set search_path = public, pg_temp as $$
  select valor from public.ajustes where clave = p_clave
$$;

-- p_perro: {"peso":12.4,"meses":8,"actividad":"alta","tam":"mediano"}
create or replace function public.cotizar_caja(p_plan text, p_perro jsonb)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_peso numeric := coalesce((p_perro->>'peso')::numeric, 10);
  v_meses int := (p_perro->>'meses')::int;
  v_g int; v_dias int; v_alim public.products; v_costo numeric; v_cons numeric := 0; v_kit numeric := null;
  v_factor numeric := (1 + ajuste('margen')) / (1 - ajuste('comision'));
begin
  if not exists (select 1 from public.plans where id = p_plan and activo) then raise exception 'plan_desconocido'; end if;
  if v_peso not between 0.5 and 60 then raise exception 'peso_invalido'; end if;
  select * into v_alim from public.products where grupo = 'alimento' and activo
    and etapa = case when v_meses is not null and v_meses >= (select max(hasta_meses) from public.products where etapa = 'cachorro') then 'adulto' else 'cachorro' end
    order by id limit 1;
  if not found then raise exception 'falta_alimento'; end if;
  v_g := porcion_g(v_peso, v_meses, p_perro->>'actividad');
  v_dias := least(ajuste('frecuencia_max'), greatest(ajuste('frecuencia_min'), floor(v_alim.kg * 1000 / v_g)))::int;
  v_costo := coalesce(v_alim.costo, v_alim.precio * (1 - ajuste('descuento_revendedor'))) + ajuste('envio_caja');
  if p_plan = 'compania' then
    v_cons := ajuste('consumibles_mes') * v_dias / 30;
    select round(sum(precio) * (1 - ajuste('descuento_kit')) * v_factor) into v_kit from public.products where grupo = 'kit' and activo;
  end if;
  return jsonb_build_object('g', v_g, 'dias', v_dias, 'alimento', v_alim.id,
    'precio', round((v_costo + v_cons) * v_factor), 'kit', v_kit);
end $$;
grant execute on function public.cotizar_caja(text, jsonb) to anon, authenticated;
revoke all on function public.ajuste(text) from public, anon, authenticated;

-- =====================================================================================
-- crear_pedido: precios del servidor, pedido "pendiente_pago", suscripción si hay plan
-- p_items: [{"tipo":"producto","id":"kong","cantidad":2}, {"tipo":"plan","id":"esencial","perro":{"peso":12.4,"meses":8,"actividad":"alta","tam":"mediano","nombre":"Max"}}]
-- p_entrega: {"nombre","correo","telefono","calle","colonia","cp"}
-- =====================================================================================
create or replace function public.crear_pedido(p_items jsonb, p_entrega jsonb, p_metodo text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb; v_cant int; v_prod public.products; v_plan public.plans; v_cot jsonb; v_perro jsonb;
  v_productos numeric := 0; v_planes numeric := 0; v_envio numeric := 0;
  v_plan_id text; v_order public.orders; v_sus uuid;
begin
  if v_uid is null then raise exception 'sin_sesion' using errcode = '28000'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then raise exception 'carrito_invalido'; end if;
  if coalesce(p_entrega->>'cp', '') !~ '^83[0-9]{3}$' then raise exception 'cp_fuera_de_zona'; end if;
  if coalesce(p_metodo, '') not in ('Tarjeta', 'OXXO', 'Transferencia') then raise exception 'metodo_invalido'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) e where e->>'tipo' = 'plan')
     and exists (select 1 from public.subscriptions where customer_id = v_uid and estado <> 'cancelada') then raise exception 'ya_tiene_suscripcion'; end if;

  insert into public.customers (id, nombre, telefono, calle, colonia, cp)
  values (v_uid, left(p_entrega->>'nombre', 80), p_entrega->>'telefono', left(p_entrega->>'calle', 120), left(p_entrega->>'colonia', 80), p_entrega->>'cp')
  on conflict (id) do update set nombre = excluded.nombre, telefono = excluded.telefono, calle = excluded.calle,
    colonia = excluded.colonia, cp = excluded.cp, actualizado = now();

  insert into public.orders (customer_id, metodo, entrega)
  values (v_uid, p_metodo, jsonb_build_object('nombre', left(p_entrega->>'nombre', 80), 'telefono', p_entrega->>'telefono',
    'calle', left(p_entrega->>'calle', 120), 'colonia', left(p_entrega->>'colonia', 80), 'cp', p_entrega->>'cp', 'ciudad', 'Hermosillo'))
  returning * into v_order;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_cant := coalesce((v_item->>'cantidad')::int, 1);
    if v_cant not between 1 and 20 then raise exception 'cantidad_invalida'; end if;
    if v_item->>'tipo' = 'plan' then
      if v_plan_id is not null then raise exception 'un_plan_por_pedido'; end if;
      select * into v_plan from public.plans where id = v_item->>'id' and activo;
      if not found then raise exception 'plan_desconocido'; end if;
      v_perro := jsonb_build_object('nombre', left(coalesce(v_item->'perro'->>'nombre', ''), 20), 'peso', (v_item->'perro'->>'peso')::numeric,
        'meses', (v_item->'perro'->>'meses')::int, 'actividad', v_item->'perro'->>'actividad', 'tam', v_item->'perro'->>'tam');
      v_cot := cotizar_caja(v_plan.id, v_perro);
      v_plan_id := v_plan.id; v_planes := (v_cot->>'precio')::numeric + coalesce((v_cot->>'kit')::numeric, 0);
      insert into public.order_items (order_id, concepto, plan_id, nombre, cantidad, precio_unitario)
      values (v_order.id, 'caja', v_plan.id, 'Plan ' || v_plan.nombre || ', primera caja', 1, (v_cot->>'precio')::numeric);
      if v_cot->>'kit' is not null then
        insert into public.order_items (order_id, concepto, plan_id, nombre, cantidad, precio_unitario)
        values (v_order.id, 'kit', v_plan.id, 'Kit de bienvenida, una sola vez', 1, (v_cot->>'kit')::numeric);
      end if;
    else
      select * into v_prod from public.products where id = v_item->>'id' and activo;
      if not found then raise exception 'producto_desconocido'; end if;
      v_productos := v_productos + v_prod.precio * v_cant;
      insert into public.order_items (order_id, product_id, nombre, cantidad, precio_unitario) values (v_order.id, v_prod.id, v_prod.marca || ' ' || v_prod.nombre, v_cant, v_prod.precio);
    end if;
  end loop;

  -- Envío: incluido con plan; si es compra suelta, la tarifa de ajustes
  if v_productos > 0 and v_plan_id is null then
    select valor into v_envio from public.ajustes where clave = 'envio_suelto';
    if v_envio is null then raise exception 'falta_ajuste_envio'; end if;
  end if;   -- con plan, el envío ya va dentro del precio de la caja
  update public.orders set subtotal = v_productos + v_planes, envio = v_envio, total = v_productos + v_planes + v_envio
  where id = v_order.id returning * into v_order;

  if v_plan_id is not null then
    insert into public.subscriptions (customer_id, plan_id, order_id, frecuencia_dias, precio_caja, perro, plan_desde)
    values (v_uid, v_plan_id, v_order.id, (v_cot->>'dias')::int, (v_cot->>'precio')::numeric, v_perro, current_date) returning id into v_sus;
  end if;

  -- Confirmación del pedido: correo transaccional (se envía cuando exista el proveedor de correo)
  insert into public.notifications (customer_id, tipo, programada, datos)
  values (v_uid, 'pedido_registrado', now(), jsonb_build_object('numero', v_order.numero, 'total', v_order.total, 'estado', v_order.estado));

  return jsonb_build_object('id', v_order.id, 'numero', v_order.numero, 'total', v_order.total, 'envio', v_order.envio,
    'estado', v_order.estado, 'suscripcion_id', v_sus, 'precio_caja', v_cot->>'precio', 'frecuencia_dias', v_cot->>'dias');
end $$;
revoke all on function public.crear_pedido(jsonb, jsonb, text) from public, anon;
grant execute on function public.crear_pedido(jsonb, jsonb, text) to authenticated;

-- =====================================================================================
-- cambiar_suscripcion: pausar un mes, reanudar, cancelar de inmediato o cambiar de plan (desde el siguiente cobro)
-- =====================================================================================
create or replace function public.cambiar_suscripcion(p_id uuid, p_accion text, p_plan text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.subscriptions; v_cot jsonb;
begin
  select * into s from public.subscriptions where id = p_id and customer_id = auth.uid() for update;
  if not found then raise exception 'suscripcion_no_encontrada'; end if;
  if s.estado = 'cancelada' then raise exception 'suscripcion_cancelada'; end if;
  if p_accion = 'pausar' then
    if s.estado not in ('activa', 'pendiente_pago') then raise exception 'no_se_puede_pausar'; end if;
    update public.subscriptions set estado = 'pausada', estado_antes_pausa = s.estado,   -- pausar recorre una caja completa
      proxima_entrega = s.proxima_entrega + coalesce(s.frecuencia_dias, 30), proximo_cobro = s.proximo_cobro + coalesce(s.frecuencia_dias, 30)
    where id = p_id returning * into s;
  elsif p_accion = 'reanudar' then
    if s.estado <> 'pausada' then raise exception 'no_esta_pausada'; end if;
    update public.subscriptions set estado = coalesce(s.estado_antes_pausa, 'activa'), estado_antes_pausa = null where id = p_id returning * into s;
  elsif p_accion = 'cancelar' then
    update public.subscriptions set estado = 'cancelada', cancelada = now() where id = p_id returning * into s;
  elsif p_accion = 'cambiar' then
    v_cot := cotizar_caja(p_plan, s.perro);   -- el precio y la frecuencia se recalculan para su perro
    update public.subscriptions set plan_id = p_plan, precio_caja = (v_cot->>'precio')::numeric, frecuencia_dias = (v_cot->>'dias')::int,
      plan_desde = coalesce(s.proximo_cobro, current_date) where id = p_id returning * into s;
  else
    raise exception 'accion_invalida';
  end if;
  insert into public.notifications (customer_id, tipo, programada, datos)
  select s.customer_id, 'suscripcion_cambiada', now(), jsonb_build_object('accion', p_accion, 'estado', s.estado, 'plan', s.plan_id);
  return to_jsonb(s);
end $$;
revoke all on function public.cambiar_suscripcion(uuid, text, text) from public, anon;
grant execute on function public.cambiar_suscripcion(uuid, text, text) to authenticated;

-- =====================================================================================
-- Analítica y CRM: esquema aparte, NO expuesto en la API (en Supabase, Settings → API → Exposed schemas: solo "public").
-- Se consulta desde el SQL Editor. En modo de desarrollo los pedidos son "pendiente_pago": no son ventas cobradas.
-- =====================================================================================
create schema if not exists analitica;
revoke all on schema analitica from public, anon, authenticated;

-- Conversión: sesiones que registraron un pedido / sesiones con actividad
create or replace view analitica.conversion as
select count(distinct sesion) as sesiones,
       count(distinct sesion) filter (where nombre = 'pedido_registrado') as sesiones_con_pedido,
       round(100.0 * count(distinct sesion) filter (where nombre = 'pedido_registrado') / nullif(count(distinct sesion), 0), 1) as conversion_pct
from public.events;

-- Abandono del pedido: empezaron a finalizar pedido y no lo registraron
create or replace view analitica.abandono_pedido as
with s as (select sesion, bool_or(nombre = 'checkout_iniciado') as inicio, bool_or(nombre = 'pedido_registrado') as termino from public.events group by sesion)
select count(*) filter (where inicio) as iniciaron, count(*) filter (where inicio and not termino) as abandonaron,
       round(100.0 * count(*) filter (where inicio and not termino) / nullif(count(*) filter (where inicio), 0), 1) as abandono_pct
from s;

-- Ticket promedio (pedidos no cancelados; separado por modo de pago para no mezclar pruebas con ventas)
create or replace view analitica.ticket_promedio as
select modo_pago, estado, count(*) as pedidos, round(avg(total), 2) as ticket_promedio, sum(total) as suma
from public.orders where estado <> 'cancelado' group by modo_pago, estado;

-- Recompra: clientes con 2 o más pedidos entre clientes con al menos 1
create or replace view analitica.recompra as
with c as (select customer_id, count(*) as n from public.orders where estado <> 'cancelado' group by customer_id)
select count(*) as clientes_con_pedido, count(*) filter (where n >= 2) as recompraron,
       round(100.0 * count(*) filter (where n >= 2) / nullif(count(*), 0), 1) as recompra_pct
from c;

-- Retención de suscripciones por mes de alta: cuántas siguen vivas
create or replace view analitica.retencion_suscripciones as
select date_trunc('month', creado)::date as cohorte, count(*) as altas,
       count(*) filter (where estado <> 'cancelada') as vivas,
       count(*) filter (where estado <> 'cancelada' or cancelada >= creado + interval '30 days') as vivas_30_dias,
       round(100.0 * count(*) filter (where estado <> 'cancelada') / nullif(count(*), 0), 1) as retencion_pct
from public.subscriptions group by 1 order by 1;

-- Segmentos de CRM. "acepta_novedades" decide si se le puede escribir algo que no sea de su pedido o su cobro.
create or replace view analitica.segmentos_crm as
select c.id as customer_id,
       case when s.estado = 'activa' then 'suscriptor_activo'
            when s.estado = 'pendiente_pago' then 'suscripcion_pendiente_pago'
            when s.estado = 'pausada' then 'suscriptor_pausado'
            when exists (select 1 from public.subscriptions x where x.customer_id = c.id and x.estado = 'cancelada') then 'cancelo'
            when coalesce(o.n, 0) >= 2 then 'recurrente'
            when coalesce(o.n, 0) = 1 then 'nuevo'
            else 'sin_pedido' end as segmento,
       coalesce(o.n, 0) as pedidos, o.ultimo as ultimo_pedido,
       coalesce(p.novedades, false) as acepta_novedades
from public.customers c
left join (select customer_id, count(*) as n, max(creado) as ultimo from public.orders where estado <> 'cancelado' group by customer_id) o on o.customer_id = c.id
left join public.subscriptions s on s.customer_id = c.id and s.estado <> 'cancelada'
left join public.notification_preferences p on p.customer_id = c.id;
revoke all on all tables in schema analitica from public, anon, authenticated;
