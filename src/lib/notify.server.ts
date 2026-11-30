import nodemailer from "nodemailer";

type TestimonyNotice = {
  to: string;
  authorName: string;
  excerpt: string;
  reviewUrl: string;
};

function smtpSettings() {
  const host = process.env["SMTP_HOST"]?.trim();
  const user = process.env["SMTP_USER"]?.trim();
  const pass = process.env["SMTP_PASS"]?.trim();
  if (!host || !user || !pass) return null;
  const port = Number(process.env["SMTP_PORT"]?.trim() || "587");
  const secure = process.env["SMTP_SECURE"]?.trim() === "true" || port === 465;
  const from = process.env["SMTP_FROM"]?.trim() || user;
  return { host, port, secure, user, pass, from };
}

export function emailDeliveryReady() {
  return smtpSettings() !== null;
}

export async function notifyTestimony(notice: TestimonyNotice) {
  const settings = smtpSettings();
  if (!settings) return { sent: false as const };

  const transport = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: { user: settings.user, pass: settings.pass },
  });

  try {
    await transport.sendMail({
      from: settings.from,
      to: notice.to,
      subject: "A testimonial is waiting for review",
      text: [
        `${notice.authorName} shared a testimonial for the website.`,
        "",
        `"${notice.excerpt}"`,
        "",
        "Open this page to add it to the website, or leave it off:",
        notice.reviewUrl,
      ].join("\n"),
    });
    return { sent: true as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Email could not be sent.";
    console.error("Testimonial email failed:", message);
    return { sent: false as const };
  }
}
