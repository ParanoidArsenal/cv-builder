import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CvService } from './cv.service';
import { CreateCvSchema, UpdateCvSchema } from './cv.dto';
@Controller('cvs')
export class CvController {
  constructor(private svc: CvService) {}
  @Get() list() { return this.svc.list(); }
  @Post() create(@Body() body: unknown) { return this.svc.create(CreateCvSchema.parse(body)); }
  @Get(':id') get(@Param('id') id: string) { return this.svc.findOneOrThrow(id); }
  @Patch(':id') update(@Param('id') id: string, @Body() body: unknown) { return this.svc.update(id, UpdateCvSchema.parse(body)); }
  @Delete(':id') remove(@Param('id') id: string) { return this.svc.remove(id); }
  @Post(':id/duplicate') duplicate(@Param('id') id: string, @Query('language') language?: 'en'|'ru') { return this.svc.duplicate(id, language); }
}
