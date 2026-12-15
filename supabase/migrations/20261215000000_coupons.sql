-- RF-015: Coupons table for gym membership discounts
create table if not exists coupons (
  id           uuid        primary key default gen_random_uuid(),
  organization_id uuid     references organizations(id) on delete cascade not null,
  code         text        not null,
  discount_type text       not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric   not null check (discount_value > 0),
  max_uses     integer,
  uses_count   integer     not null default 0,
  expires_at   timestamptz,
  is_active    boolean     not null default true,
  created_at   timestamptz not null default now(),
  unique (organization_id, code)
);

alter table coupons enable row level security;

-- Only authenticated staff/owners of the org can read coupons
create policy "coupons_read_staff" on coupons
  for select using (
    exists (
      select 1 from organizations
      where organizations.id = coupons.organization_id
        and organizations.owner_id = auth.uid()
    )
    or exists (
      select 1 from center_roles
      where center_roles.organization_id = coupons.organization_id
        and center_roles.user_id = auth.uid()
        and center_roles.role in ('head_coach', 'admin', 'coach')
    )
  );

-- Only owners/head_coaches can write coupons (via authenticated client)
create policy "coupons_write_admin" on coupons
  for all using (
    exists (
      select 1 from organizations
      where organizations.id = coupons.organization_id
        and organizations.owner_id = auth.uid()
    )
    or exists (
      select 1 from center_roles
      where center_roles.organization_id = coupons.organization_id
        and center_roles.user_id = auth.uid()
        and center_roles.role in ('head_coach', 'admin')
    )
  );
