import { Injectable, OnModuleDestroy } from '@nestjs/common';
import puppeteer, { Browser } from 'puppeteer';

@Injectable()
export class PrinterService implements OnModuleDestroy {
  private browser?: Browser;
  private async getBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-gpu'],
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome',
      });
    }
    return this.browser;
  }
  async renderCvPdf(id: string): Promise<Buffer> {
    const base = process.env.WEB_PRINT_BASE ?? 'http://localhost:5173';
    const browser = await this.getBrowser();
    const page = await browser.newPage();
    try {
      await page.goto(`${base}/print/${id}`, { waitUntil: 'networkidle0', timeout: 30000 });
      await page.evaluateHandle('document.fonts.ready');
      // Page size + margins come from the @page rule in print.css (preferCSSPageSize),
      // so margins are honored consistently and not overridden to 0.
      return Buffer.from(await page.pdf({ printBackground: true, preferCSSPageSize: true }));
    } finally {
      await page.close();
    }
  }
  async onModuleDestroy() {
    await this.browser?.close();
  }
}
