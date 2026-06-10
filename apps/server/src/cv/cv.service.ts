import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CvData, Language } from '@cv/types';
import { CreateCvDto, UpdateCvDto } from './cv.dto';

function serialize(row: any) { return { ...row, data: JSON.parse(row.data) as CvData }; }

@Injectable()
export class CvService {
  constructor(private prisma: PrismaService) {}
  async list() {
    return this.prisma.cv.findMany({
      select: { id: true, title: true, language: true, photoPath: true, updatedAt: true },
    });
  }
  async create(dto: CreateCvDto) {
    const row = await this.prisma.cv.create({ data: { title:dto.title, language:dto.language, photoPath:dto.photoPath ?? null, data: JSON.stringify(dto.data) } });
    return serialize(row);
  }
  async findOne(id: string) { const r = await this.prisma.cv.findUnique({ where:{ id } }); return r ? serialize(r) : null; }
  async findOneOrThrow(id: string) { const r = await this.findOne(id); if (!r) throw new NotFoundException('CV not found'); return r; }
  async update(id: string, dto: UpdateCvDto) {
    await this.findOneOrThrow(id);
    const payload: Record<string, unknown> = {};
    if (dto.title !== undefined) payload.title = dto.title;
    if (dto.language !== undefined) payload.language = dto.language;
    if (dto.photoPath !== undefined) payload.photoPath = dto.photoPath;
    if (dto.data !== undefined) payload.data = JSON.stringify(dto.data);
    const row = await this.prisma.cv.update({ where: { id }, data: payload });
    return serialize(row);
  }
  async remove(id: string) { await this.findOneOrThrow(id); await this.prisma.cv.delete({ where:{ id } }); }
  async duplicate(id: string, language?: Language) {
    const src = await this.findOneOrThrow(id);
    return this.create({ title: `${src.title} (copy)`, language: language ?? (src.language as Language), data: src.data, photoPath: src.photoPath });
  }
}
