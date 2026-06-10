import { describe, it, expect, beforeEach } from 'vitest';
import { CvService } from './cv.service';
import { blankCvData } from '@cv/types';

function fakePrisma() {
  const rows = new Map<string, any>(); let n = 0;
  return { _rows: rows, cv: {
    create: async ({ data }: any) => { const id = 'id'+(++n); const row={ id, createdAt:new Date(), updatedAt:new Date(), ...data }; rows.set(id,row); return row; },
    findMany: async () => [...rows.values()],
    findUnique: async ({ where }: any) => rows.get(where.id) ?? null,
    update: async ({ where, data }: any) => { const r={...rows.get(where.id),...data,updatedAt:new Date()}; rows.set(where.id,r); return r; },
    delete: async ({ where }: any) => { rows.delete(where.id); },
  }};
}

describe('CvService', () => {
  let svc: CvService; let prisma: any;
  beforeEach(() => { prisma = fakePrisma(); svc = new CvService(prisma); });

  it('creates and reads a CV (parsing data JSON)', async () => {
    const created = await svc.create({ title:'T', language:'en', data: blankCvData() });
    const got = await svc.findOne(created.id);
    expect(got!.title).toBe('T');
    expect(got!.data.profile).toBeDefined();
  });

  it('updates data', async () => {
    const c = await svc.create({ title:'T', language:'en', data: blankCvData() });
    const d = blankCvData(); d.profile.name = 'Arsenii';
    const up = await svc.update(c.id, { data: d });
    expect(up.data.profile.name).toBe('Arsenii');
  });

  it('throws NotFound for missing id', async () => {
    await expect(svc.findOneOrThrow('nope')).rejects.toThrow();
  });

  it('duplicates a CV and can switch language', async () => {
    const c = await svc.create({ title:'CV', language:'en', data: blankCvData() });
    const dup = await svc.duplicate(c.id, 'ru');
    expect(dup.id).not.toBe(c.id);
    expect(dup.language).toBe('ru');
    expect(dup.title).toContain('copy');
  });
});
