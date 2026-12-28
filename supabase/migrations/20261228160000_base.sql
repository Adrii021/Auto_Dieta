create type public.base_unit as enum ('g','ml');
create type public.food_source as enum ('manual','open_food_facts');

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- Objetivos con histórico: vale el último effective_from <= día consultado
create table public.nutrition_targets (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  effective_from date not null,
  kcal numeric(7,2) not null check (kcal > 0 and kcal <= 10000),
  protein_g numeric(6,2) not null check (protein_g >= 0),
  carbs_g numeric(6,2) not null check (carbs_g >= 0),
  fat_g numeric(6,2) not null check (fat_g >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, effective_from)
);

-- Comidas del día: las define cada usuario (nombre, orden y hora orientativa)
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 30),
  position integer not null default 0,
  usual_time time,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index meals_user_name on public.meals (user_id, lower(trim(name)))
  where archived_at is null;

-- Biblioteca personal. Nutrientes SIEMPRE por 100 g o 100 ml
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  barcode text check (barcode ~ '^([0-9]{8}|[0-9]{13,14})$'),
  name text not null check (char_length(trim(name)) between 1 and 120),
  brand text check (char_length(brand) <= 80),
  base_unit public.base_unit not null default 'g',
  kcal_100 numeric(7,2) not null check (kcal_100 between 0 and 1000),
  protein_100 numeric(6,2) not null check (protein_100 between 0 and 150),
  carbs_100 numeric(6,2) not null check (carbs_100 between 0 and 150),
  fat_100 numeric(6,2) not null check (fat_100 between 0 and 150),
  sugars_100 numeric(6,2) check (sugars_100 >= 0),
  saturated_100 numeric(6,2) check (saturated_100 >= 0),
  fiber_100 numeric(6,2) check (fiber_100 >= 0),
  salt_100 numeric(6,2) check (salt_100 >= 0),
  serving_label text check (char_length(serving_label) <= 40),
  serving_amount numeric(8,2) check (serving_amount > 0),
  source public.food_source not null default 'manual',
  is_favorite boolean not null default false,
  last_amount numeric(8,2),
  last_used_at timestamptz,
  use_count integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index foods_user_barcode on public.foods (user_id, barcode)
  where barcode is not null and archived_at is null;
create index foods_user_recent on public.foods (user_id, last_used_at desc nulls last);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  servings numeric(6,2) not null default 1 check (servings > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.recipe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipe_id uuid not null,
  food_id uuid not null,
  amount numeric(8,2) not null check (amount > 0),
  position integer not null default 0,
  foreign key (recipe_id, user_id) references public.recipes (id, user_id) on delete cascade,
  foreign key (food_id, user_id) references public.foods (id, user_id)
);
create index recipe_items_recipe on public.recipe_items (recipe_id, user_id);
create index recipe_items_food on public.recipe_items (food_id, user_id);

-- Diario: guarda una FOTO de los valores; editar un alimento no altera el pasado
create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date date not null,
  meal_id uuid not null,
  food_id uuid,
  recipe_id uuid,
  name text not null,
  amount numeric(8,2) not null check (amount > 0),
  unit text not null check (unit in ('g','ml','racion')),
  kcal numeric(9,2) not null check (kcal >= 0),
  protein_g numeric(8,2) not null check (protein_g >= 0),
  carbs_g numeric(8,2) not null check (carbs_g >= 0),
  fat_g numeric(8,2) not null check (fat_g >= 0),
  sugars_g numeric(8,2),
  saturated_g numeric(8,2),
  fiber_g numeric(8,2),
  salt_g numeric(8,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(food_id, recipe_id) <= 1),
  foreign key (meal_id, user_id) references public.meals (id, user_id),
  foreign key (food_id, user_id) references public.foods (id, user_id)
    on delete set null (food_id),
  foreign key (recipe_id, user_id) references public.recipes (id, user_id)
    on delete set null (recipe_id)
);
create index diary_user_date on public.diary_entries (user_id, entry_date);
create index diary_meal on public.diary_entries (meal_id, user_id);
create index diary_food on public.diary_entries (food_id, user_id);
create index diary_recipe on public.diary_entries (recipe_id, user_id);

create function public.register_food_use() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.food_id is not null then
    update public.foods
       set last_amount = new.amount, last_used_at = now(), use_count = use_count + 1
     where id = new.food_id and user_id = new.user_id;
  end if;
  return new;
end $$;
create trigger diary_register_use after insert on public.diary_entries
  for each row execute function public.register_food_use();

create trigger touch before update on public.nutrition_targets for each row execute function public.touch_updated_at();
create trigger touch before update on public.meals for each row execute function public.touch_updated_at();
create trigger touch before update on public.foods for each row execute function public.touch_updated_at();
create trigger touch before update on public.recipes for each row execute function public.touch_updated_at();
create trigger touch before update on public.diary_entries for each row execute function public.touch_updated_at();

-- Seguridad: cada usuario solo ve y toca lo suyo
do $$
declare t text;
begin
  foreach t in array array['nutrition_targets','meals','foods','recipes','recipe_items','diary_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy own_rows on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Guarda receta e ingredientes en una sola transacción. p_items: [{"food_id":"…","amount":120}]
create function public.save_recipe(p_id uuid, p_name text, p_servings numeric, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'recipe_without_items';
  end if;
  if p_id is null then
    insert into public.recipes (name, servings) values (p_name, p_servings) returning id into v_id;
  else
    update public.recipes set name = p_name, servings = p_servings where id = p_id returning id into v_id;
    if v_id is null then raise exception 'recipe_not_found'; end if;
    delete from public.recipe_items where recipe_id = v_id;
  end if;
  insert into public.recipe_items (recipe_id, food_id, amount, position)
  select v_id, (i.value->>'food_id')::uuid, (i.value->>'amount')::numeric, i.ordinality::int
    from jsonb_array_elements(p_items) with ordinality as i;
  return v_id;
end $$;

-- Borrado de cuenta: solo puede borrar la propia
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.save_recipe(uuid, text, numeric, jsonb) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.save_recipe(uuid, text, numeric, jsonb) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
