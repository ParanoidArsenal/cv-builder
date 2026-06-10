import { Module } from '@nestjs/common';
import { PhotoController } from './photo.controller';
import { CvModule } from '../cv/cv.module';

@Module({ imports: [CvModule], controllers: [PhotoController] })
export class PhotoModule {}
