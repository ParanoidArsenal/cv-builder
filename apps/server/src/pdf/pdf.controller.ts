import { Controller, Get, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import { PrinterService } from './printer.service';

@Controller('cvs')
export class PdfController {
  constructor(private printer: PrinterService) {}

  @Get(':id/pdf')
  async pdf(@Param('id') id: string, @Res() res: Response) {
    const buf = await this.printer.renderCvPdf(id);
    res
      .set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="cv-${id}.pdf"` })
      .send(buf);
  }
}
