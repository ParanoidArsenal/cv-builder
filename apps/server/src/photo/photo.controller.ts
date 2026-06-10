import { Controller, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { CvService } from '../cv/cv.service';

@Controller('cvs')
export class PhotoController {
  constructor(private svc: CvService) {}

  @Post(':id/photo')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (_req, file, cb) => cb(null, `${Date.now()}${extname(file.originalname) || '.jpg'}`),
    }),
  }))
  async upload(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    const photoPath = `/uploads/${file.filename}`;
    await this.svc.update(id, { photoPath });
    return { photoPath };
  }
}
