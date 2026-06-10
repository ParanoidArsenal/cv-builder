import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CvData } from '@cv/types';
import { CreateCvDto, UpdateCvDto } from './cv.dto';

function serialize(row: any) { return { ...row, data: JSON.parse(row.data) as CvData }; }

@Injectable()
export class CvService {
  constructor(private prisma: PrismaService) {}
  async list() {
    const rows = await this.prisma.cv.findMany();
    return rows.map((r: any) => ({ id:r.id, title:r.title, language:r.language, photoPath:r.photoPath, updatedAt:r.updatedAt }));
  }
  async create(dto: CreateCvDto) {
    const row = await this.prisma.cv.create({ data: { title:dto.title, language:dto.language, photoPath:dto.photoPath ?? null, data: JSON.stringify(dto.data) } });
    return serialize(row);
  }
  async findOne(id: string) { const r = await this.prisma.cv.findUnique({ where:{ id } }); return r ? serialize(r) : null; }
  async findOneOrThrow(id: string) { const r = await this.findOne(id); if (!r) throw new NotFoundException('CV not found'); return r; }
  async update(id: string, dto: UpdateCvDto) {
    await this.findOneOrThrow(id);
    const data: any = { ...dto }; if (dto.data) data.data = JSON.stringify(dto.data);
    const row = await this.prisma.cv.update({ where:{ id }, data });
    return serialize(row);
  }
  async remove(id: string) { await this.findOneOrThrow(id); await this.prisma.cv.delete({ where:{ id } }); }
}
