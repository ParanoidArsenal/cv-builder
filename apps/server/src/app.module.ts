import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { CvModule } from './cv/cv.module';
import { PhotoModule } from './photo/photo.module';
import { PdfModule } from './pdf/pdf.module';

@Module({ imports: [PrismaModule, CvModule, PhotoModule, PdfModule] })
export class AppModule {}
