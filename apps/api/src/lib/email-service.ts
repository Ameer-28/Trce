import { env } from '../env.js';
import { logger } from './logger.js';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailSendResult {
  success: boolean;
  messageId: string;
}

export interface EmailProvider {
  send(options: SendEmailOptions): Promise<EmailSendResult>;
}

export class ConsoleEmailProvider implements EmailProvider {
  async send(options: SendEmailOptions): Promise<EmailSendResult> {
    const messageId = `msg_console_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    logger.info(`[EMAIL NOTIFICATION] Kepada: ${options.to} | Subjek: ${options.subject}`, {
      notification: true,
      to: options.to,
      subject: options.subject,
      messageId,
    });
    return { success: true, messageId };
  }
}

export class ResendEmailProvider implements EmailProvider {
  constructor(private readonly apiKey: string, private readonly fromAddress: string) {}

  async send(options: SendEmailOptions): Promise<EmailSendResult> {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.fromAddress,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        logger.warn('Gagal mengirim email via Resend API, fallback ke logging', {
          status: res.status,
          error: errorText,
        });
        return { success: false, messageId: 'error_resend_api' };
      }

      const json = (await res.json()) as { id?: string };
      return { success: true, messageId: json.id || 'resend_ok' };
    } catch (err) {
      logger.warn('Exception saat memanggil provider email', {
        error: err instanceof Error ? err.message : String(err),
      });
      return { success: false, messageId: 'error_exception' };
    }
  }
}

export class EmailService {
  private provider: EmailProvider;

  constructor(provider?: EmailProvider) {
    if (provider) {
      this.provider = provider;
    } else if (env.RESEND_API_KEY) {
      this.provider = new ResendEmailProvider(env.RESEND_API_KEY, env.EMAIL_FROM);
    } else {
      this.provider = new ConsoleEmailProvider();
    }
  }

  setProvider(provider: EmailProvider): void {
    this.provider = provider;
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    return this.provider.send(options);
  }

  /**
   * Mengirim tanda terima serah terima drop-off di titik kumpul (T-208).
   */
  async sendDropOffReceipt(params: {
    toEmail: string;
    publicCode: string;
    garmentName: string;
    dropPointName: string;
    routeTitle: string;
  }): Promise<EmailSendResult> {
    const subject = `[Trce] Tanda Terima Setoran Pakaian ${params.publicCode} di ${params.dropPointName}`;
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e5e5; border-radius: 8px;">
        <h2 style="color: #0f766e; margin-bottom: 8px;">Tanda Terima Penyerahan Pakaian</h2>
        <p>Pakaian Anda telah berhasil diterima dan diverifikasi di titik kumpul sirkular Trce.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Kode Pakaian:</td><td style="padding: 8px; border-bottom: 1px solid #eee; font-family: monospace;">${params.publicCode}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Nama Pakaian:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${params.garmentName}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Titik Kumpul:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${params.dropPointName}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Rute Sirkular:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${params.routeTitle}</td></tr>
        </table>
        <p style="font-size: 12px; color: #666;">Riwayat rantai kustodi telah dicatat secara append-only di sistem Trce.</p>
      </div>
    `;

    return this.sendEmail({
      to: params.toEmail,
      subject,
      html,
      text: `Pakaian ${params.garmentName} (${params.publicCode}) telah diterima di ${params.dropPointName} untuk rute ${params.routeTitle}.`,
    });
  }

  /**
   * Mengirim kode token serah terima 6-digit (T-208).
   */
  async sendHandoverToken(params: {
    toEmail: string;
    publicCode: string;
    token: string;
    expiresAt: string;
    dropPointName: string;
  }): Promise<EmailSendResult> {
    const subject = `[Trce] Kode Serah-Terima Pakaian: ${params.token}`;
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e5e5; border-radius: 8px;">
        <h2 style="color: #0f766e;">Kode Serah-Terima Pakaian</h2>
        <p>Gunakan kode 6-digit berikut saat menyerahkan pakaian Anda di <strong>${params.dropPointName}</strong>:</p>
        <div style="background-color: #f0fdf4; border: 2px dashed #0f766e; padding: 16px; text-align: center; border-radius: 8px; margin: 16px 0;">
          <span style="font-size: 32px; font-weight: bold; font-family: monospace; letter-spacing: 6px; color: #0f766e;">${params.token}</span>
        </div>
        <p style="font-size: 13px; color: #666;">Kode ini berlaku hingga <strong>${new Date(params.expiresAt).toLocaleString('id-ID')}</strong> (24 jam).</p>
      </div>
    `;

    return this.sendEmail({
      to: params.toEmail,
      subject,
      html,
      text: `Kode serah terima untuk pakaian ${params.publicCode} di ${params.dropPointName} adalah ${params.token}. Berlaku hingga ${params.expiresAt}.`,
    });
  }
}

export const emailService = new EmailService();
