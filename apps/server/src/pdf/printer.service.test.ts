import { describe, it, expect } from 'vitest';
import { PrinterService } from './printer.service';

describe('PrinterService', () => {
  it('launches headless chrome and prints a non-empty PDF', async () => {
    const svc = new PrinterService();
    const browser = await (svc as any).getBrowser();
    const page = await browser.newPage();
    await page.setContent('<h1 style="background:#eee">hello</h1>');
    const buf = Buffer.from(await page.pdf({ format: 'A4', printBackground: true }));
    await page.close();
    await svc.onModuleDestroy();
    expect(buf.length).toBeGreaterThan(1000);
  }, 60000);
});
