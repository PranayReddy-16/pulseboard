import nodemailer from 'nodemailer';
import { env, isTest } from '../config/env';
import { logger } from '../config/logger';
import { EmailJobData, getEmailQueue } from '../jobs/queues';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          }
        : undefined,
    });
  }
  return transporter;
}

export async function sendMailNow(data: EmailJobData): Promise<void> {
  if (isTest) return;

  const mailer = getTransporter();
  if (!mailer) {
    logger.info(
      { to: data.to, subject: data.subject },
      `[Email Preview] ${data.text}`
    );
    return;
  }

  try {
    await mailer.sendMail({
      from: env.SMTP_FROM,
      to: data.to,
      subject: data.subject,
      text: data.text,
      html: data.html,
    });
  } catch (err) {
    logger.warn(
      { err: err instanceof Error ? err.message : String(err), to: data.to },
      'SMTP send failed; logged email preview instead'
    );
  }
}

export async function enqueueEmail(data: EmailJobData): Promise<void> {
  const queue = getEmailQueue();
  if (queue) {
    await queue.add('send-email', data);
    return;
  }
  // Fire and forget when Redis/BullMQ is not running
  void sendMailNow(data);
}
