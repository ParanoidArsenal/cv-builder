import { Module } from '@nestjs/common';
import { PrinterService } from './printer.service';
import { PdfController } from './pdf.controller';

@Module({ providers: [PrinterService], controllers: [PdfController] })
export class PdfModule {}
