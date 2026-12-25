'use strict';
const nodemailer = require('nodemailer');

function createMailer(cfg) {
  let transport = null;
  const get = () => {
    if (!transport) {
      transport = nodemailer.createTransport({
        host: 'smtp.gmail.com', port: 465, secure: true,
        auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
      });
    }
    return transport;
  };
  return {
    async sendResetCode(to, code, minutes) {
      if (!cfg.smtpUser || !cfg.smtpPass) throw new Error('SMTP not configured');
      await get().sendMail({
        from: cfg.mailFrom,
        to,
        subject: 'Your password reset code',
        text: `Your password reset code is ${code}\nIt is valid for ${minutes} minutes. If you did not ask for it, ignore this email.`,
        html: `<p>Your password reset code is</p><p style="font-size:28px;letter-spacing:6px"><b>${code}</b></p><p>Valid for ${minutes} minutes. If you did not ask for it, ignore this email.</p>`,
      });
    },
  };
}

module.exports = { createMailer };
