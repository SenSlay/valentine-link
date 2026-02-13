import nodemailer from "nodemailer";

const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM;

const isEnabled = Boolean(smtpHost && smtpPort && smtpUser && smtpPass && smtpFrom);

const transporter =
  isEnabled && smtpPort
    ? nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      })
    : null;

export async function sendResponseNotification(params: {
  to: string;
  senderName: string;
  inviteUrl: string;
  respondedAt: Date;
}) {
  if (!transporter || !smtpFrom) {
    return;
  }

  await transporter.sendMail({
    from: smtpFrom,
    to: params.to,
    subject: "Your valentine invite got a YES 💘",
    html: `<div style="font-family: Arial, sans-serif; line-height:1.5; color:#222">
      <h2 style="color:#b91c1c; margin-bottom:8px;">Someone said yes to your valentine invite 💘</h2>
      <p><strong>${params.senderName}</strong>, your invite was accepted on ${params.respondedAt.toUTCString()}.</p>
      <p>Open your link: <a href="${params.inviteUrl}">${params.inviteUrl}</a></p>
    </div>`,
  });
}
