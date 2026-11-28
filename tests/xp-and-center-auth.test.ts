import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockAdminRpc = vi.fn();
const mockAdminFrom = vi.fn();
const mockGetUser = vi.fn();

vi.mock('@/utils/supabase/admin', () => ({
  createAdminClient: () => ({
    rpc: mockAdminRpc,
    from: mockAdminFrom,
  }),
}));

vi.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: mockGetUser,
    },
  }),
}));

import { getCenterLevel, requireCenterStaff, resolveOrganizationId } from '@/lib/center-auth';
import { awardXp } from '@/lib/xp';

const ORG_ID = 'd1f010aa-628c-4296-bfb1-71c5de4105a1';
const SEDE_ID = 'a2b010aa-628c-4296-bfb1-71c5de4105a2';

describe('xp — sistema de experiencia en servidor con fallback resiliente', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('usa la RPC increment_xp cuando responde sin error', async () => {
    mockAdminRpc.mockResolvedValueOnce({ error: null });

    await awardXp('user-1', 50);

    expect(mockAdminRpc).toHaveBeenCalledWith('increment_xp', {
      amount: 50,
      profile_id: 'user-1',
    });
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it('cae automáticamente a UPDATE directo si la RPC falla (p.ej. PGRST203)', async () => {
    mockAdminRpc.mockResolvedValueOnce({ error: { code: 'PGRST203', message: 'Ambiguous function' } });

    const updateEq = vi.fn().mockResolvedValue({ error: null });
    const updateFn = vi.fn().mockReturnValue({ eq: updateEq });
    const maybeSingle = vi.fn().mockResolvedValue({ data: { xp_points: 120 } });

    mockAdminFrom.mockImplementation((table: string) => {
      expect(table).toBe('profiles');
      return {
        select: () => ({ eq: () => ({ maybeSingle }) }),
        update: updateFn,
      };
    });

    await awardXp('user-1', 30);

    expect(updateFn).toHaveBeenCalledWith({ xp_points: 150 });
    expect(updateEq).toHaveBeenCalledWith('id', 'user-1');
  });

  it('ignora llamadas vacías o con cantidad 0', async () => {
    await awardXp('', 100);
    await awardXp('user-1', 0);
    expect(mockAdminRpc).not.toHaveBeenCalled();
  });
});

describe('center-auth — jerarquía de permisos de staff y resolución de sedes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rechaza IDs que no sean UUID válidos sin tocar la base de datos', async () => {
    expect(await resolveOrganizationId('no-es-uuid')).toBeNull();
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it('resuelve el organization_id cuando recibe el ID de una sede secundaria', async () => {
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'organizations') {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: null }) }),
          }),
        };
      }
      if (table === 'centers') {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: { organization_id: ORG_ID } }) }),
          }),
        };
      }
      throw new Error(`Unexpected table ${table}`);
    });

    expect(await resolveOrganizationId(SEDE_ID)).toBe(ORG_ID);
  });

  it('aplica la jerarquía owner > admin > head_coach > coach en requireCenterStaff', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'coach-user', email: 'coach@box.com' } } });

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'organizations') {
        return {
          select: (cols: string) => ({
            eq: () => ({
              maybeSingle: async () =>
                cols === 'id'
                  ? { data: { id: ORG_ID } }
                  : { data: { owner_id: 'owner-user', head_coach_id: null } },
            }),
          }),
        };
      }
      if (table === 'center_roles') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { role: 'coach' } }),
              }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table ${table}`);
    });

    // Un coach puede ejecutar acciones de nivel 'coach'
    const allowedCoach = await requireCenterStaff(ORG_ID, 'coach');
    expect('user' in allowedCoach && allowedCoach.level).toBe('coach');

    // Pero NO puede ejecutar acciones reservadas a 'owner' (como cambiar el plan en Stripe)
    const deniedOwner = await requireCenterStaff(ORG_ID, 'owner');
    expect(deniedOwner).toEqual({ error: 'No tienes permisos en este centro' });

    // Mientras que el owner_id directo en organizations siempre obtiene 'owner'
    expect(await getCenterLevel(ORG_ID, 'owner-user')).toBe('owner');
  });
});
