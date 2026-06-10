import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { CvModule } from './cv/cv.module';
@Module({ imports: [PrismaModule, CvModule] })
export class AppModule {}
