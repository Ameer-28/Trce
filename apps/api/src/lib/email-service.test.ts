import { describe, expect, it, vi } from 'vitest';
import {
  ConsoleEmailProvider,
  EmailService,
  ResendEmailProvider,
} from './email-service.js';

describe('EmailService & Notification Providers (T-208)', () => {
  it('ConsoleEmailProvider sends email and logs preview', async () => {
    const provider = new ConsoleEmailProvider();
    const res = await provider.send({
      to: 'ayu@trce.demo',
      subject: 'Uji Coba Notifikasi',
      html: '<p>Halo</p>',
    });

    expect(res.success).toBe(true);
    expect(res.messageId).toContain('msg_console_');
  });

  it('ResendEmailProvider dispatches payload to Resend API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 're_123456789' }),
    } as Response);

    const provider = new ResendEmailProvider('re_test_key', 'noreply@trce.id');
    const res = await provider.send({
      to: 'collector@trce.demo',
      subject: 'Pemberitahuan',
      html: '<p>Isi email</p>',
    });

    expect(fetchSpy).toHaveBeenCalled();
    expect(res.success).toBe(true);
    expect(res.messageId).toBe('re_123456789');

    fetchSpy.mockRestore();
  });

  it('EmailService sends drop-off receipt email', async () => {
    const service = new EmailService(new ConsoleEmailProvider());
    const res = await service.sendDropOffReceipt({
      toEmail: 'ayu@trce.demo',
      publicCode: 'TR-2K9M4P7V',
      garmentName: 'Kaus Katun Hitam',
      dropPointName: 'Bank Sampah Berkah Hijau',
      routeTitle: 'Daur Ulang Serat Selulosa',
    });

    expect(res.success).toBe(true);
  });

  it('EmailService sends handover token email', async () => {
    const service = new EmailService(new ConsoleEmailProvider());
    const res = await service.sendHandoverToken({
      toEmail: 'ayu@trce.demo',
      publicCode: 'TR-2K9M4P7V',
      token: '742918',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      dropPointName: 'Bank Sampah Berkah Hijau',
    });

    expect(res.success).toBe(true);
  });
});
