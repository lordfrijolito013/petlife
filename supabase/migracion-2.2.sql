-- =====================================================================================
-- PetLife · migración 2.2 (diciembre de 2026)
-- La suscripción sigue a su mascota. Al cambiar el peso, la edad, la actividad o el tamaño, el SERVIDOR recalcula la caja
-- y la deja como propuesta: se aplica solo si la persona la acepta (decisión del equipo). Cambios de esta versión:
--   · subscriptions: pet_id se llena, más porcion_g, alimento_id, propuesta y actualizado
--   · subscription_changes: historial de cambios de la suscripción, solo lectura para el cliente
--   · pets: el cliente ya no inserta ni edita la tabla directo; usa guardar_mascota (así ningún cambio se salta el recálculo)
--   · cotizar_caja: peso máximo (ajustes.peso_max) y consumibles cobrados por pieza entregada, redondeada (decisión del equipo)
--   · funciones: meses_de, perro_de, recotizar_suscripcion (interna), guardar_mascota, responder_propuesta;
--     crear_pedido y cambiar_suscripcion actualizadas
-- Correr DESPUÉS de esquema.sql y semilla.sql (la semilla trae ajustes.peso_max). Se puede correr más de una vez.
-- Ninguna función usa service_role: todas validan auth.uid() y corren con security definer.
-- =====================================================================================

-- ---------- 1. Suscripción: su mascota, lo que confirmó el servidor y la cotización por aceptar ----------
alter table public.subscriptions add column if not exists porcion_g   int check (porcion_g between 25 and 2000);
alter table public.subscriptions add column if not exists alimento_id text references public.products (id);
alter table public.subscriptions add column if not exists propuesta   jsonb;   -- {f, perro, precio, dias, g, alimento, contenido}; null si no hay
alter table public.subscriptions add column if not exists actualizado timestamptz not null default now();
create index if not exists subscriptions_pet on public.subscriptions (pet_id);

-- ---------- 2. Historial de la suscripción: por qué y cuándo cambió su caja ----------
create table if not exists public.subscription_changes (
  id              bigint generated always as identity primary key,
  subscription_id uuid not null references public.subscriptions (id) on delete cascade,
  customer_id     uuid not null references public.customers (id) on delete cascade,
  motivo          text not null check (motivo in ('propuesta', 'aceptada', 'rechazada', 'plan')),
  antes           jsonb not null default '{}',
  despues         jsonb not null default '{}',
  creado          timestamptz not null default now()
);
create index if not exists subscription_changes_sub on public.subscription_changes (subscription_id, creado desc);
alter table public.subscription_changes enable row level security;
revoke all on public.subscription_changes from anon, authenticated;
grant select on public.subscription_changes to authenticated;
drop policy if exists "cambios propios" on public.subscription_changes;
create policy "cambios propios" on public.subscription_changes for select to authenticated using (customer_id = (select auth.uid()));

-- ---------- 3. Mascotas: leer y borrar las suyas sigue igual; crear y editar, solo con guardar_mascota ----------
revoke insert, update on public.pets from authenticated;

-- ---------- 4. Reglas compartidas con nucleo.js ----------
-- Edad en meses, por mes calendario, con la fecha de Hermosillo (nucleo.js usa la fecha local del navegador)
create or replace function public.meses_de(p_nacimiento date) returns int
language sql stable set search_path = public, pg_temp as $$
  select case when p_nacimiento is null then null else
    ((extract(year from h) - extract(year from p_nacimiento)) * 12 + extract(month from h) - extract(month from p_nacimiento))::int end
  from (select (now() at time zone 'America/Hermosillo')::date as h) x
$$;
-- Lo que necesita cotizar_caja, a partir de la mascota guardada (como perroDe en nucleo.js)
create or replace function public.perro_de(p public.pets) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object('nombre', p.nombre, 'peso', p.peso_kg, 'meses', meses_de(p.nacimiento),
    'actividad', coalesce(p.actividad, 'media'), 'tam', coalesce(p.tam, 'mediano'))
$$;

-- Precio por caja (la misma regla que cotizar() en nucleo.js). p_perro: {"peso":12.4,"meses":8,"actividad":"alta","tam":"mediano"}
create or replace function public.cotizar_caja(p_plan text, p_perro jsonb)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_peso numeric := coalesce((p_perro->>'peso')::numeric, 10);
  v_meses int := (p_perro->>'meses')::int;
  v_g int; v_dias int; v_alim public.products; v_costo numeric; v_cons numeric := 0; v_kit numeric := null; v_items jsonb := '[]';
  v_factor numeric := (1 + ajuste('margen')) / (1 - ajuste('comision'));
begin
  if not exists (select 1 from public.plans where id = p_plan and activo) then raise exception 'plan_desconocido'; end if;
  if v_peso not between 0.5 and coalesce(ajuste('peso_max'), 60) then raise exception 'peso_invalido'; end if;
  select * into v_alim from public.products where grupo = 'alimento' and activo
    and etapa = case when v_meses is not null and v_meses >= (select max(hasta_meses) from public.products where etapa = 'cachorro') then 'adulto' else 'cachorro' end
    order by id limit 1;
  if not found then raise exception 'falta_alimento'; end if;
  v_g := porcion_g(v_peso, v_meses, p_perro->>'actividad');
  v_dias := least(ajuste('frecuencia_max'), greatest(ajuste('frecuencia_min'), floor(v_alim.kg * 1000 / v_g)))::int;
  v_costo := coalesce(v_alim.costo, v_alim.precio * (1 - ajuste('descuento_revendedor'))) + ajuste('envio_caja');
  if p_plan = 'compania' then
    -- Piezas que se entregan, redondeadas (mínimo 1). Costo de cada pieza: su parte de consumibles_mes según su precio de tienda
    select coalesce(sum(c.n * c.precio * ajuste('consumibles_mes') / b.base), 0),
           coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nombre', c.marca || ' ' || c.nombre, 'cantidad', c.n) order by c.id), '[]')
      into v_cons, v_items
      from (select id, marca, nombre, precio, greatest(1, round(por_mes * v_dias / 30.0))::int as n from public.products where grupo = 'consumible' and activo) c,
           (select sum(precio * por_mes) as base from public.products where grupo = 'consumible' and activo) b;
    select round(sum(precio) * (1 - ajuste('descuento_kit')) * v_factor) into v_kit from public.products where grupo = 'kit' and activo;
  end if;
  return jsonb_build_object('g', v_g, 'dias', v_dias, 'alimento', v_alim.id, 'precio', round((v_costo + v_cons) * v_factor), 'kit', v_kit,
    'consumibles', v_items,
    'contenido', jsonb_build_array(v_alim.marca || ' ' || v_alim.nombre)
      || coalesce((select jsonb_agg((x->>'nombre') || ' × ' || (x->>'cantidad')) from jsonb_array_elements(v_items) x), '[]'));
end $$;
grant execute on function public.cotizar_caja(text, jsonb) to anon, authenticated;

-- ---------- 5. Recálculo (interno: solo lo llaman las funciones de abajo) ----------
-- Cotiza con los datos actuales de su mascota. Si algo cambia, lo deja como propuesta; la suscripción vigente no cambia.
create or replace function public.recotizar_suscripcion(p_sub uuid) returns public.subscriptions
language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.subscriptions; p public.pets; v_perro jsonb; v_cot jsonb; v_prop jsonb := null;
begin
  select * into s from public.subscriptions where id = p_sub for update;
  if not found or s.estado = 'cancelada' or s.pet_id is null then return s; end if;
  select * into p from public.pets where id = s.pet_id;
  if not found then return s; end if;
  v_perro := perro_de(p);
  v_cot := cotizar_caja(s.plan_id, v_perro);
  if not ((v_cot->>'precio')::numeric = s.precio_caja and (v_cot->>'dias')::int = s.frecuencia_dias
          and (s.porcion_g is null or (v_cot->>'g')::int = s.porcion_g)) then
    v_prop := jsonb_build_object('f', to_jsonb(now()) #>> '{}', 'perro', v_perro, 'precio', (v_cot->>'precio')::numeric, 'dias', (v_cot->>'dias')::int,
      'g', (v_cot->>'g')::int, 'alimento', v_cot->>'alimento', 'contenido', v_cot->'contenido');
  end if;
  -- Misma propuesta que ya había (mismos números): no se repite ni se registra otra vez
  if v_prop is not null and s.propuesta is not null and (s.propuesta - 'f') = (v_prop - 'f') then return s; end if;
  update public.subscriptions set propuesta = v_prop, perro = jsonb_set(perro, '{nombre}', to_jsonb(p.nombre)), actualizado = now()
    where id = s.id returning * into s;
  if v_prop is not null then
    insert into public.subscription_changes (subscription_id, customer_id, motivo, antes, despues)
    values (s.id, s.customer_id, 'propuesta', jsonb_build_object('precio', s.precio_caja, 'dias', s.frecuencia_dias, 'g', s.porcion_g, 'perro', s.perro), v_prop);
  end if;
  return s;
end $$;
revoke all on function public.recotizar_suscripcion(uuid) from public, anon, authenticated;

-- ---------- 6. guardar_mascota: crear o editar una mascota y recotizar su suscripción, en una sola transacción ----------
-- p_datos: {"nombre","raza","tam","nacimiento":"2026-06-01","peso_kg","actividad","sensibilidades":[],"preferencia","restricciones":[],
--           "alimento_actual","notas","sexo","objetivo","cambios":[]}
-- p_version: el "actualizado" que leyó el navegador; si otra sesión la cambió después, se rechaza (conflicto) y no se guarda nada
create or replace function public.guardar_mascota(p_id uuid, p_datos jsonb, p_version timestamptz default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid(); p public.pets; v_antes public.pets; s public.subscriptions; v_sub uuid;
  v_peso numeric; v_nac date; v_hoy date := (now() at time zone 'America/Hermosillo')::date;
begin
  if v_uid is null then raise exception 'sin_sesion' using errcode = '28000'; end if;
  if jsonb_typeof(p_datos) is distinct from 'object' then raise exception 'datos_invalidos'; end if;
  begin
    v_peso := nullif(p_datos->>'peso_kg', '')::numeric;
    v_nac := nullif(p_datos->>'nacimiento', '')::date;
  exception when others then raise exception 'datos_invalidos';
  end;
  if v_peso is not null and v_peso not between 0.5 and coalesce(ajuste('peso_max'), 60) then raise exception 'peso_invalido'; end if;
  if v_nac is not null and (v_nac > v_hoy or v_nac < v_hoy - interval '20 years') then raise exception 'datos_invalidos'; end if;
  begin
    if p_id is null then
      insert into public.pets (customer_id, nombre, raza, tam, nacimiento, peso_kg, actividad, sensibilidades, preferencia, restricciones,
        alimento_actual, notas, sexo, objetivo, cambios)
      values (v_uid, p_datos->>'nombre', p_datos->>'raza', p_datos->>'tam', v_nac, v_peso, p_datos->>'actividad',
        coalesce(array(select jsonb_array_elements_text(p_datos->'sensibilidades')), '{}'), p_datos->>'preferencia',
        coalesce(array(select jsonb_array_elements_text(p_datos->'restricciones')), '{}'), p_datos->>'alimento_actual', p_datos->>'notas',
        p_datos->>'sexo', p_datos->>'objetivo', coalesce(p_datos->'cambios', '[]'))
      returning * into p;
    else
      select * into v_antes from public.pets where id = p_id and customer_id = v_uid for update;
      if not found then raise exception 'mascota_no_encontrada'; end if;
      if p_version is not null and v_antes.actualizado <> p_version then raise exception 'conflicto' using errcode = '40001'; end if;
      update public.pets set nombre = p_datos->>'nombre', raza = p_datos->>'raza', tam = p_datos->>'tam', nacimiento = v_nac, peso_kg = v_peso,
        actividad = p_datos->>'actividad', sensibilidades = coalesce(array(select jsonb_array_elements_text(p_datos->'sensibilidades')), '{}'),
        preferencia = p_datos->>'preferencia', restricciones = coalesce(array(select jsonb_array_elements_text(p_datos->'restricciones')), '{}'),
        alimento_actual = p_datos->>'alimento_actual', notas = p_datos->>'notas', sexo = p_datos->>'sexo', objetivo = p_datos->>'objetivo',
        cambios = coalesce(p_datos->'cambios', '[]'), actualizado = clock_timestamp()
      where id = p_id returning * into p;
    end if;
  exception
    when check_violation or not_null_violation or invalid_text_representation or string_data_right_truncation then raise exception 'datos_invalidos';
  end;
  -- Su suscripción viva: si cambió algo que mueve la porción o el alimento, se recotiza (queda como propuesta)
  select id into v_sub from public.subscriptions where pet_id = p.id and customer_id = v_uid and estado <> 'cancelada';
  if v_sub is not null then
    if v_antes.id is null or v_antes.peso_kg is distinct from p.peso_kg or v_antes.nacimiento is distinct from p.nacimiento
       or v_antes.actividad is distinct from p.actividad or v_antes.tam is distinct from p.tam or v_antes.nombre is distinct from p.nombre then
      s := recotizar_suscripcion(v_sub);
    else
      select * into s from public.subscriptions where id = v_sub;
    end if;
  end if;
  return jsonb_build_object('mascota', to_jsonb(p), 'suscripcion', case when s.id is null then null else to_jsonb(s) end);
end $$;
revoke all on function public.guardar_mascota(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.guardar_mascota(uuid, jsonb, timestamptz) to authenticated;

-- ---------- 7. responder_propuesta: aceptar (aplica desde la siguiente caja) o mantener la actual ----------
-- p_propuesta: la marca "f" de la propuesta que vio la persona. Si ya hay otra, se rechaza: nadie acepta números que no vio.
-- Si los precios del catálogo cambiaron desde la propuesta, no se aplica: se actualiza la propuesta y se devuelve vencida = true.
create or replace function public.responder_propuesta(p_id uuid, p_aceptar boolean, p_propuesta text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.subscriptions; v_antes jsonb; v_cot jsonb; v_cambio jsonb := null; v_nueva jsonb;
begin
  if auth.uid() is null then raise exception 'sin_sesion' using errcode = '28000'; end if;
  select * into s from public.subscriptions where id = p_id and customer_id = auth.uid() for update;
  if not found then raise exception 'suscripcion_no_encontrada'; end if;
  if s.estado = 'cancelada' then raise exception 'suscripcion_cancelada'; end if;
  if s.propuesta is null then raise exception 'sin_propuesta'; end if;
  if s.propuesta->>'f' is distinct from p_propuesta then raise exception 'propuesta_vencida'; end if;
  v_antes := jsonb_build_object('precio', s.precio_caja, 'dias', s.frecuencia_dias, 'g', s.porcion_g, 'perro', s.perro);
  if p_aceptar then
    v_cot := cotizar_caja(s.plan_id, s.propuesta->'perro');
    if (v_cot->>'precio')::numeric <> (s.propuesta->>'precio')::numeric or (v_cot->>'dias')::int <> (s.propuesta->>'dias')::int then
      v_nueva := s.propuesta || jsonb_build_object('f', to_jsonb(clock_timestamp()) #>> '{}', 'precio', (v_cot->>'precio')::numeric, 'dias', (v_cot->>'dias')::int,
        'g', (v_cot->>'g')::int, 'contenido', v_cot->'contenido');
      update public.subscriptions set propuesta = v_nueva, actualizado = now() where id = s.id returning * into s;
      return jsonb_build_object('suscripcion', to_jsonb(s), 'cambio', null, 'vencida', true);
    end if;
    update public.subscriptions set precio_caja = (s.propuesta->>'precio')::numeric, frecuencia_dias = (s.propuesta->>'dias')::int,
      porcion_g = (s.propuesta->>'g')::int, alimento_id = s.propuesta->>'alimento', perro = s.propuesta->'perro',
      plan_desde = coalesce(s.proximo_cobro, current_date), propuesta = null, actualizado = now()
    where id = s.id returning * into s;
    v_cambio := jsonb_build_object('antes', v_antes, 'despues', jsonb_build_object('precio', s.precio_caja, 'dias', s.frecuencia_dias, 'g', s.porcion_g, 'perro', s.perro));
    insert into public.subscription_changes (subscription_id, customer_id, motivo, antes, despues) values (s.id, s.customer_id, 'aceptada', v_antes, v_cambio->'despues');
  else
    insert into public.subscription_changes (subscription_id, customer_id, motivo, antes, despues) values (s.id, s.customer_id, 'rechazada', v_antes, s.propuesta);
    update public.subscriptions set propuesta = null, actualizado = now() where id = s.id returning * into s;
  end if;
  insert into public.notifications (customer_id, tipo, programada, datos)
  values (s.customer_id, 'suscripcion_cambiada', now(), jsonb_build_object('accion', case when p_aceptar then 'cotizacion_aceptada' else 'cotizacion_rechazada' end,
    'precio', s.precio_caja, 'dias', s.frecuencia_dias));
  return jsonb_build_object('suscripcion', to_jsonb(s), 'cambio', v_cambio, 'vencida', false);
end $$;
revoke all on function public.responder_propuesta(uuid, boolean, text) from public, anon;
grant execute on function public.responder_propuesta(uuid, boolean, text) to authenticated;

-- ---------- 8. crear_pedido: si el plan trae pet_id, cotiza con la mascota guardada y liga la suscripción ----------
create or replace function public.crear_pedido(p_items jsonb, p_entrega jsonb, p_metodo text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb; v_cant int; v_prod public.products; v_plan public.plans; v_cot jsonb; v_perro jsonb; v_pet public.pets; v_pet_id uuid;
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
      v_pet_id := nullif(v_item->'perro'->>'pet_id', '')::uuid;
      if v_pet_id is not null then   -- los datos del perro salen de la base, no del navegador
        select * into v_pet from public.pets where id = v_pet_id and customer_id = v_uid;
        if not found then raise exception 'mascota_no_encontrada'; end if;
        v_perro := perro_de(v_pet);
      else                           -- sin mascota guardada (perro de ejemplo o del asistente): los datos del carrito, validados por cotizar_caja
        v_perro := jsonb_build_object('nombre', left(coalesce(v_item->'perro'->>'nombre', ''), 20), 'peso', (v_item->'perro'->>'peso')::numeric,
          'meses', (v_item->'perro'->>'meses')::int, 'actividad', v_item->'perro'->>'actividad', 'tam', v_item->'perro'->>'tam');
      end if;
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

  if v_productos > 0 and v_plan_id is null then
    select valor into v_envio from public.ajustes where clave = 'envio_suelto';
    if v_envio is null then raise exception 'falta_ajuste_envio'; end if;
  end if;
  update public.orders set subtotal = v_productos + v_planes, envio = v_envio, total = v_productos + v_planes + v_envio
  where id = v_order.id returning * into v_order;

  if v_plan_id is not null then
    insert into public.subscriptions (customer_id, pet_id, plan_id, order_id, frecuencia_dias, precio_caja, porcion_g, alimento_id, perro, plan_desde)
    values (v_uid, v_pet_id, v_plan_id, v_order.id, (v_cot->>'dias')::int, (v_cot->>'precio')::numeric, (v_cot->>'g')::int, v_cot->>'alimento', v_perro, current_date)
    returning id into v_sus;
  end if;

  insert into public.notifications (customer_id, tipo, programada, datos)
  values (v_uid, 'pedido_registrado', now(), jsonb_build_object('numero', v_order.numero, 'total', v_order.total, 'estado', v_order.estado));

  return jsonb_build_object('id', v_order.id, 'numero', v_order.numero, 'total', v_order.total, 'envio', v_order.envio,
    'estado', v_order.estado, 'suscripcion_id', v_sus, 'precio_caja', v_cot->>'precio', 'frecuencia_dias', v_cot->>'dias');
end $$;
revoke all on function public.crear_pedido(jsonb, jsonb, text) from public, anon;
grant execute on function public.crear_pedido(jsonb, jsonb, text) to authenticated;

-- ---------- 9. cambiar_suscripcion: igual que antes; además guarda porción y alimento, y mueve la propuesta pendiente al plan nuevo ----------
create or replace function public.cambiar_suscripcion(p_id uuid, p_accion text, p_plan text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.subscriptions; v_cot jsonb; v_prop jsonb; v_antes jsonb;
begin
  select * into s from public.subscriptions where id = p_id and customer_id = auth.uid() for update;
  if not found then raise exception 'suscripcion_no_encontrada'; end if;
  if s.estado = 'cancelada' then raise exception 'suscripcion_cancelada'; end if;
  if p_accion = 'pausar' then
    if s.estado not in ('activa', 'pendiente_pago') then raise exception 'no_se_puede_pausar'; end if;
    update public.subscriptions set estado = 'pausada', estado_antes_pausa = s.estado,
      proxima_entrega = s.proxima_entrega + coalesce(s.frecuencia_dias, 30), proximo_cobro = s.proximo_cobro + coalesce(s.frecuencia_dias, 30), actualizado = now()
    where id = p_id returning * into s;
  elsif p_accion = 'reanudar' then
    if s.estado <> 'pausada' then raise exception 'no_esta_pausada'; end if;
    update public.subscriptions set estado = coalesce(s.estado_antes_pausa, 'activa'), estado_antes_pausa = null, actualizado = now() where id = p_id returning * into s;
  elsif p_accion = 'cancelar' then
    update public.subscriptions set estado = 'cancelada', cancelada = now(), propuesta = null, actualizado = now() where id = p_id returning * into s;
  elsif p_accion = 'cambiar' then
    -- Cambiar de plan es una decisión de la persona: se cotiza con los datos ya aceptados de su perro (perro)
    v_antes := jsonb_build_object('plan', s.plan_id, 'precio', s.precio_caja, 'dias', s.frecuencia_dias);
    v_cot := cotizar_caja(p_plan, s.perro);
    if s.propuesta is not null then
      v_prop := cotizar_caja(p_plan, s.propuesta->'perro');
      v_prop := s.propuesta || jsonb_build_object('f', to_jsonb(clock_timestamp()) #>> '{}', 'precio', (v_prop->>'precio')::numeric,
        'dias', (v_prop->>'dias')::int, 'g', (v_prop->>'g')::int, 'contenido', v_prop->'contenido');
    end if;
    update public.subscriptions set plan_id = p_plan, precio_caja = (v_cot->>'precio')::numeric, frecuencia_dias = (v_cot->>'dias')::int,
      porcion_g = (v_cot->>'g')::int, alimento_id = v_cot->>'alimento', propuesta = v_prop,
      plan_desde = coalesce(s.proximo_cobro, current_date), actualizado = now() where id = p_id returning * into s;
    insert into public.subscription_changes (subscription_id, customer_id, motivo, antes, despues)
    values (s.id, s.customer_id, 'plan', v_antes, jsonb_build_object('plan', s.plan_id, 'precio', s.precio_caja, 'dias', s.frecuencia_dias));
  else
    raise exception 'accion_invalida';
  end if;
  insert into public.notifications (customer_id, tipo, programada, datos)
  select s.customer_id, 'suscripcion_cambiada', now(), jsonb_build_object('accion', p_accion, 'estado', s.estado, 'plan', s.plan_id);
  return to_jsonb(s);
end $$;
revoke all on function public.cambiar_suscripcion(uuid, text, text) from public, anon;
grant execute on function public.cambiar_suscripcion(uuid, text, text) to authenticated;
