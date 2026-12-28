import { describe, expect, it } from 'vitest';
import { safeNextPath } from '@/lib/safe-next';

describe('safeNextPath (RF-079)', () => {
    it('conserva rutas internas con su consulta', () => {
        expect(safeNextPath('/dashboard/post/abc')).toBe('/dashboard/post/abc');
        expect(safeNextPath('/dashboard?tab=wod#top')).toBe('/dashboard?tab=wod#top');
    });

    it('rechaza destinos externos o ambiguos', () => {
        const malos = [
            'https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com',
            '/..//evil.com', 'javascript:alert(1)', '@evil.com', 'center', '', null, undefined,
        ];
        for (const raw of malos) expect(safeNextPath(raw), String(raw)).toBeNull();
    });
});
