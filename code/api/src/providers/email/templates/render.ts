function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface RenderedTemplate {
  subject: string;
  html: string;
  text: string;
}

export type TemplateRenderer = (variables: Record<string, unknown>) => RenderedTemplate;

function wrapHtml(bodyHtml: string, unsubscribeUrl?: string): string {
  const footer = unsubscribeUrl
    ? `<p style="font-size:12px;color:#888;margin-top:24px;">
         <a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe from marketing emails</a>
       </p>`
    : '';
  return `<!doctype html><html><body style="font-family:sans-serif;color:#1a1a1a;">${bodyHtml}${footer}</body></html>`;
}

const templates: Record<string, TemplateRenderer> = {
  welcome: (v) => ({
    subject: `Welcome to GlamSync, ${escapeHtml(v.fullName)}!`,
    html: wrapHtml(`<p>Hi ${escapeHtml(v.fullName)},</p><p>Welcome to GlamSync. Your account is ready.</p>`),
    text: `Hi ${v.fullName}, welcome to GlamSync. Your account is ready.`,
  }),
  verify_email: (v) => ({
    subject: 'Verify your email address',
    html: wrapHtml(
      `<p>Hi ${escapeHtml(v.fullName)},</p><p>Please verify your email by visiting: ${escapeHtml(v.verificationUrl)}</p>`,
    ),
    text: `Hi ${v.fullName}, please verify your email: ${v.verificationUrl}`,
  }),
  forgot_password: (v) => ({
    subject: 'Reset your password',
    html: wrapHtml(`<p>Hi ${escapeHtml(v.fullName)},</p><p>Reset your password: ${escapeHtml(v.resetUrl)}</p>`),
    text: `Hi ${v.fullName}, reset your password: ${v.resetUrl}`,
  }),
  business_welcome: (v) => ({
    subject: `Welcome to GlamSync — ${escapeHtml(v.businessName)} is live! 🎉`,
    html: wrapHtml(`
<div style="max-width:560px;margin:0 auto;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#2a1a22;">

  <!-- Header -->
  <div style="background:linear-gradient(135deg,#9b1c5a 0%,#6b1f72 100%);border-radius:16px 16px 0 0;padding:36px 32px 32px;">
    <div style="display:inline-block;background:rgba(255,255,255,0.15);border-radius:12px;padding:10px 16px;margin-bottom:16px;">
      <span style="font-size:22px;font-weight:800;color:#fff;letter-spacing:-0.5px;">GlamSync</span>
    </div>
    <h1 style="margin:0 0 6px;font-size:26px;font-weight:800;color:#fff;line-height:1.2;">
      You're all set, ${escapeHtml(v.ownerName)}! ✨
    </h1>
    <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.8);">
      Your studio workspace is ready.
    </p>
  </div>

  <!-- Body -->
  <div style="background:#fff;border:1px solid #f0e0ea;border-top:none;border-radius:0 0 16px 16px;padding:36px 32px;">

    <p style="margin:0 0 20px;font-size:15px;color:#2a1a22;line-height:1.6;">
      Congratulations on setting up <strong>${escapeHtml(v.businessName)}</strong> on GlamSync.
      Your professional workspace is live and ready for your first booking.
    </p>

    <!-- Business card -->
    <div style="background:#fdf5f9;border:1px solid #f0dde9;border-radius:12px;padding:24px;margin-bottom:28px;">
      <p style="margin:0 0 14px;font-size:11px;font-weight:700;color:#9b1c5a;text-transform:uppercase;letter-spacing:0.8px;">Your Business</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
        <tr>
          <td style="padding:5px 0;color:#7a5068;width:40%;">Business name</td>
          <td style="padding:5px 0;font-weight:700;color:#2a1a22;">${escapeHtml(v.businessName)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Owner</td>
          <td style="padding:5px 0;color:#2a1a22;">${escapeHtml(v.ownerName)}</td>
        </tr>
        ${v.businessCity ? `<tr>
          <td style="padding:5px 0;color:#7a5068;">Location</td>
          <td style="padding:5px 0;color:#2a1a22;">${escapeHtml(v.businessCity as string)}</td>
        </tr>` : ''}
      </table>
    </div>

    <!-- What's next -->
    <p style="margin:0 0 14px;font-size:11px;font-weight:700;color:#9b1c5a;text-transform:uppercase;letter-spacing:0.8px;">What's next</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
      ${[
        ['💅', 'Add your services & packages', 'Set up your menu of services with pricing and duration.'],
        ['📅', 'Configure booking preferences', 'Set your working hours and availability windows.'],
        ['👥', 'Add your first client', 'Import your client list or add clients as you go.'],
        ['💳', 'Set up payment settings', 'Configure currency, tax, and payment preferences.'],
      ].map(([icon, title, desc]) => `
      <tr>
        <td style="padding:8px 12px 8px 0;vertical-align:top;width:36px;">
          <div style="width:36px;height:36px;background:#fdf5f9;border-radius:8px;text-align:center;line-height:36px;font-size:18px;">${icon}</div>
        </td>
        <td style="padding:8px 0;vertical-align:top;">
          <p style="margin:0 0 2px;font-size:13px;font-weight:700;color:#2a1a22;">${title}</p>
          <p style="margin:0;font-size:12px;color:#7a5068;line-height:1.5;">${desc}</p>
        </td>
      </tr>`).join('')}
    </table>

    <!-- CTA -->
    <p style="text-align:center;margin:0 0 28px;">
      <a href="https://app.glamsync.app/dashboard"
         style="display:inline-block;padding:14px 36px;background:linear-gradient(135deg,#9b1c5a,#6b1f72);color:#fff;text-decoration:none;border-radius:10px;font-size:15px;font-weight:700;letter-spacing:-0.2px;">
        Go to your Dashboard →
      </a>
    </p>

    <p style="margin:0;font-size:13px;color:#7a5068;line-height:1.7;border-top:1px solid #f5eaf0;padding-top:20px;">
      If you have any questions or need help getting started, reply to this email — we're here for you.
      <br><br>
      Warm regards,<br>
      <strong style="color:#2a1a22;">The GlamSync Team</strong>
    </p>
  </div>

  <!-- Footer -->
  <p style="margin:20px 0 0;text-align:center;font-size:11px;color:#b08fa0;">
    Powered by <a href="https://glamsync.app" style="color:#b08fa0;text-decoration:underline;">GlamSync</a>
    &middot; https://glamsync.app
  </p>
</div>`),
    text: `Welcome to GlamSync, ${v.ownerName}!\n\n${v.businessName} is now live on GlamSync.\n\nWhat to do next:\n- Add your services & packages\n- Configure your working hours\n- Add your first client\n- Set up payment settings\n\nGo to your dashboard: https://app.glamsync.app/dashboard\n\nWarm regards,\nThe GlamSync Team`,
  }),
  booking_confirmation: (v) => ({
    subject: `Booking confirmed — ${escapeHtml(v.businessName)}`,
    html: wrapHtml(`
<div style="max-width:560px;margin:0 auto;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#2a1a22;">
  <div style="background:#9b1c5a;border-radius:12px 12px 0 0;padding:28px 32px;">
    <h1 style="margin:0;font-size:22px;font-weight:700;color:#fff;letter-spacing:-0.3px;">${escapeHtml(v.businessName)}</h1>
    ${v.businessAddress ? `<p style="margin:6px 0 0;font-size:12px;color:#fff;">${escapeHtml(v.businessAddress as string)}</p>` : ''}
    ${(v.businessPhone || v.businessEmail) ? `<p style="margin:3px 0 0;font-size:12px;color:#fff;">${[v.businessPhone, v.businessEmail].filter(Boolean).map((s) => escapeHtml(s as string).replace('@', '&#64;')).join(' &nbsp;·&nbsp; ')}</p>` : ''}
  </div>
  <div style="background:#fff;border:1px solid #f0e0ea;border-top:none;border-radius:0 0 12px 12px;padding:32px;">
    <p style="margin:0 0 6px;font-size:15px;color:#2a1a22;">Hi <strong>${escapeHtml(v.clientName)}</strong>,</p>
    <p style="margin:0 0 24px;font-size:14px;color:#7a5068;line-height:1.6;">
      Great news! Your appointment has been confirmed. We look forward to seeing you.
    </p>
    <div style="background:#fdf5f9;border:1px solid #f0dde9;border-radius:10px;padding:24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Date &amp; Time</td>
          <td style="padding:5px 0;text-align:right;font-weight:700;color:#2a1a22;">${escapeHtml(v.startAtLocal as string)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Status</td>
          <td style="padding:5px 0;text-align:right;"><span style="display:inline-block;background:#dcfce7;color:#15803d;font-size:12px;font-weight:600;padding:2px 10px;border-radius:20px;">Confirmed</span></td>
        </tr>
      </table>
    </div>
    ${v.appointmentUrl ? `<p style="text-align:center;margin:0 0 24px;"><a href="${escapeHtml(v.appointmentUrl as string)}" style="display:inline-block;padding:12px 28px;background:#9b1c5a;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">View Appointment</a></p>` : ''}
    <p style="margin:0;font-size:13px;color:#7a5068;line-height:1.6;">
      If you need to reschedule or have any questions, please contact us.
    </p>
  </div>
  <p style="margin:20px 0 0;text-align:center;font-size:11px;color:#b08fa0;">
    This is a computer-generated confirmation.<br>
    Powered by <a href="https://glamsync.app" style="color:#b08fa0;text-decoration:underline;">GlamSync</a> &middot; https://glamsync.app
  </p>
</div>`),
    text: `Hi ${v.clientName},\n\nYour appointment at ${v.businessName} is confirmed.\n\nDate & Time: ${v.startAtLocal}${v.appointmentUrl ? `\n\nView appointment: ${v.appointmentUrl}` : ''}\n\nPowered by GlamSync`,
  }),
  booking_reminder: (v) => ({
    subject: `Reminder: upcoming appointment at ${escapeHtml(v.businessName)}`,
    html: wrapHtml(`
<div style="max-width:560px;margin:0 auto;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#2a1a22;">
  <div style="background:#9b1c5a;border-radius:12px 12px 0 0;padding:28px 32px;">
    <h1 style="margin:0;font-size:22px;font-weight:700;color:#fff;letter-spacing:-0.3px;">${escapeHtml(v.businessName)}</h1>
    ${v.businessAddress ? `<p style="margin:6px 0 0;font-size:12px;color:#fff;">${escapeHtml(v.businessAddress as string)}</p>` : ''}
    ${(v.businessPhone || v.businessEmail) ? `<p style="margin:3px 0 0;font-size:12px;color:#fff;">${[v.businessPhone, v.businessEmail].filter(Boolean).map((s) => escapeHtml(s as string).replace('@', '&#64;')).join(' &nbsp;·&nbsp; ')}</p>` : ''}
  </div>
  <div style="background:#fff;border:1px solid #f0e0ea;border-top:none;border-radius:0 0 12px 12px;padding:32px;">
    <p style="margin:0 0 6px;font-size:15px;color:#2a1a22;">Hi <strong>${escapeHtml(v.clientName)}</strong>,</p>
    <p style="margin:0 0 24px;font-size:14px;color:#7a5068;line-height:1.6;">
      This is a friendly reminder about your upcoming appointment. We can't wait to see you!
    </p>
    <div style="background:#fdf5f9;border:1px solid #f0dde9;border-radius:10px;padding:24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Date &amp; Time</td>
          <td style="padding:5px 0;text-align:right;font-weight:700;color:#2a1a22;">${escapeHtml(v.startAtLocal as string)}</td>
        </tr>
      </table>
    </div>
    ${v.appointmentUrl ? `<p style="text-align:center;margin:0 0 24px;"><a href="${escapeHtml(v.appointmentUrl as string)}" style="display:inline-block;padding:12px 28px;background:#9b1c5a;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">View Appointment</a></p>` : ''}
    <p style="margin:0;font-size:13px;color:#7a5068;line-height:1.6;">
      If you need to reschedule or have any questions, please contact us.
    </p>
  </div>
  <p style="margin:20px 0 0;text-align:center;font-size:11px;color:#b08fa0;">
    This is a computer-generated reminder.<br>
    Powered by <a href="https://glamsync.app" style="color:#b08fa0;text-decoration:underline;">GlamSync</a> &middot; https://glamsync.app
  </p>
</div>`),
    text: `Hi ${v.clientName},\n\nReminder: your appointment at ${v.businessName} is on ${v.startAtLocal}.${v.appointmentUrl ? `\n\nView appointment: ${v.appointmentUrl}` : ''}\n\nPowered by GlamSync`,
  }),
  booking_cancellation: (v) => ({
    subject: `Appointment cancelled — ${escapeHtml(v.businessName)}`,
    html: wrapHtml(`
<div style="max-width:560px;margin:0 auto;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#2a1a22;">
  <div style="background:#9b1c5a;border-radius:12px 12px 0 0;padding:28px 32px;">
    <h1 style="margin:0;font-size:22px;font-weight:700;color:#fff;letter-spacing:-0.3px;">${escapeHtml(v.businessName)}</h1>
    ${v.businessAddress ? `<p style="margin:6px 0 0;font-size:12px;color:#fff;">${escapeHtml(v.businessAddress as string)}</p>` : ''}
    ${(v.businessPhone || v.businessEmail) ? `<p style="margin:3px 0 0;font-size:12px;color:#fff;">${[v.businessPhone, v.businessEmail].filter(Boolean).map((s) => escapeHtml(s as string).replace('@', '&#64;')).join(' &nbsp;·&nbsp; ')}</p>` : ''}
  </div>
  <div style="background:#fff;border:1px solid #f0e0ea;border-top:none;border-radius:0 0 12px 12px;padding:32px;">
    <p style="margin:0 0 6px;font-size:15px;color:#2a1a22;">Hi <strong>${escapeHtml(v.clientName)}</strong>,</p>
    <p style="margin:0 0 24px;font-size:14px;color:#7a5068;line-height:1.6;">
      We're sorry to inform you that your appointment has been cancelled. Please contact us to rebook.
    </p>
    <div style="background:#fdf5f9;border:1px solid #f0dde9;border-radius:10px;padding:24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Date &amp; Time</td>
          <td style="padding:5px 0;text-align:right;font-weight:700;color:#2a1a22;">${escapeHtml(v.startAtLocal as string)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Status</td>
          <td style="padding:5px 0;text-align:right;"><span style="display:inline-block;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;padding:2px 10px;border-radius:20px;">Cancelled</span></td>
        </tr>
      </table>
    </div>
    <p style="margin:0;font-size:13px;color:#7a5068;line-height:1.6;">
      If you have any questions about this cancellation, please don't hesitate to reach out.
    </p>
  </div>
  <p style="margin:20px 0 0;text-align:center;font-size:11px;color:#b08fa0;">
    This is a computer-generated notification.<br>
    Powered by <a href="https://glamsync.app" style="color:#b08fa0;text-decoration:underline;">GlamSync</a> &middot; https://glamsync.app
  </p>
</div>`),
    text: `Hi ${v.clientName},\n\nYour appointment at ${v.businessName} on ${v.startAtLocal} has been cancelled.\n\nIf you have any questions, please contact us.\n\nPowered by GlamSync`,
  }),
  booking_reschedule: (v) => ({
    subject: `Appointment rescheduled — ${escapeHtml(v.businessName)}`,
    html: wrapHtml(`
<div style="max-width:560px;margin:0 auto;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#2a1a22;">
  <div style="background:#9b1c5a;border-radius:12px 12px 0 0;padding:28px 32px;">
    <h1 style="margin:0;font-size:22px;font-weight:700;color:#fff;letter-spacing:-0.3px;">${escapeHtml(v.businessName)}</h1>
    ${v.businessAddress ? `<p style="margin:6px 0 0;font-size:12px;color:#fff;">${escapeHtml(v.businessAddress as string)}</p>` : ''}
    ${(v.businessPhone || v.businessEmail) ? `<p style="margin:3px 0 0;font-size:12px;color:#fff;">${[v.businessPhone, v.businessEmail].filter(Boolean).map((s) => escapeHtml(s as string).replace('@', '&#64;')).join(' &nbsp;·&nbsp; ')}</p>` : ''}
  </div>
  <div style="background:#fff;border:1px solid #f0e0ea;border-top:none;border-radius:0 0 12px 12px;padding:32px;">
    <p style="margin:0 0 6px;font-size:15px;color:#2a1a22;">Hi <strong>${escapeHtml(v.clientName)}</strong>,</p>
    <p style="margin:0 0 24px;font-size:14px;color:#7a5068;line-height:1.6;">
      Your appointment has been rescheduled. Here are the updated details.
    </p>
    <div style="background:#fdf5f9;border:1px solid #f0dde9;border-radius:10px;padding:24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
        <tr>
          <td style="padding:5px 0;color:#7a5068;">New Date &amp; Time</td>
          <td style="padding:5px 0;text-align:right;font-weight:700;color:#9b1c5a;">${escapeHtml(v.startAtLocal as string)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Status</td>
          <td style="padding:5px 0;text-align:right;"><span style="display:inline-block;background:#fef9c3;color:#854d0e;font-size:12px;font-weight:600;padding:2px 10px;border-radius:20px;">Rescheduled</span></td>
        </tr>
      </table>
    </div>
    ${v.appointmentUrl ? `<p style="text-align:center;margin:0 0 24px;"><a href="${escapeHtml(v.appointmentUrl as string)}" style="display:inline-block;padding:12px 28px;background:#9b1c5a;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">View Appointment</a></p>` : ''}
    <p style="margin:0;font-size:13px;color:#7a5068;line-height:1.6;">
      If this change doesn't work for you, please contact us and we'll be happy to help.
    </p>
  </div>
  <p style="margin:20px 0 0;text-align:center;font-size:11px;color:#b08fa0;">
    This is a computer-generated notification.<br>
    Powered by <a href="https://glamsync.app" style="color:#b08fa0;text-decoration:underline;">GlamSync</a> &middot; https://glamsync.app
  </p>
</div>`),
    text: `Hi ${v.clientName},\n\nYour appointment at ${v.businessName} has been rescheduled to ${v.startAtLocal}.${v.appointmentUrl ? `\n\nView appointment: ${v.appointmentUrl}` : ''}\n\nPowered by GlamSync`,
  }),
  payment_receipt: (v) => ({
    subject: `Payment received — ${escapeHtml(v.mrNumber as string)} | ${escapeHtml(v.businessName)}`,
    html: wrapHtml(`
<div style="max-width:560px;margin:0 auto;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#2a1a22;">
  <!-- Header -->
  <div style="background:#9b1c5a;border-radius:12px 12px 0 0;padding:28px 32px;">
    <h1 style="margin:0;font-size:22px;font-weight:700;color:#fff;letter-spacing:-0.3px;">${escapeHtml(v.businessName)}</h1>
    ${v.businessAddress ? `<p style="margin:6px 0 0;font-size:12px;color:#fff;">${escapeHtml(v.businessAddress as string)}</p>` : ''}
    ${(v.businessPhone || v.businessEmail) ? `<p style="margin:3px 0 0;font-size:12px;color:#fff;">${[v.businessPhone, v.businessEmail].filter(Boolean).map((s) => escapeHtml(s as string).replace('@', '&#64;')).join(' &nbsp;·&nbsp; ')}</p>` : ''}
  </div>

  <!-- Body -->
  <div style="background:#fff;border:1px solid #f0e0ea;border-top:none;border-radius:0 0 12px 12px;padding:32px;">
    <p style="margin:0 0 6px;font-size:15px;color:#2a1a22;">Hi <strong>${escapeHtml(v.clientName)}</strong>,</p>
    <p style="margin:0 0 24px;font-size:14px;color:#7a5068;line-height:1.6;">
      Thank you! We have received your payment. Your Money Receipt is below.
    </p>

    <!-- Receipt card -->
    <div style="background:#fdf5f9;border:1px solid #f0dde9;border-radius:10px;padding:24px;margin-bottom:24px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Money Receipt No.</td>
          <td style="padding:5px 0;text-align:right;font-weight:700;color:#9b1c5a;font-family:monospace;">${escapeHtml(v.mrNumber as string)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Date</td>
          <td style="padding:5px 0;text-align:right;color:#2a1a22;">${escapeHtml(v.paymentDate as string)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Payment Method</td>
          <td style="padding:5px 0;text-align:right;color:#2a1a22;">${escapeHtml(v.paymentMethod as string)}</td>
        </tr>
        ${v.referenceNumber ? `
        <tr>
          <td style="padding:5px 0;color:#7a5068;">Reference No.</td>
          <td style="padding:5px 0;text-align:right;font-family:monospace;color:#2a1a22;">${escapeHtml(v.referenceNumber as string)}</td>
        </tr>` : ''}
        <tr><td colspan="2"><hr style="border:none;border-top:1px solid #f0dde9;margin:10px 0;"></td></tr>
        <tr>
          <td style="padding:6px 0;font-size:16px;font-weight:700;color:#2a1a22;">Amount Paid</td>
          <td style="padding:6px 0;text-align:right;font-size:18px;font-weight:700;color:#9b1c5a;">${escapeHtml(v.amountDisplay)}</td>
        </tr>
      </table>
    </div>

    <!-- Balance row if applicable -->
    ${v.balanceDisplay ? `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#fff8fb;border:1px solid #f5dde9;border-radius:8px;margin-bottom:24px;font-size:13px;">
      <tr>
        <td style="padding:14px 18px;color:#7a5068;">Remaining Balance</td>
        <td style="padding:14px 18px;text-align:right;"><strong style="color:#c0184a;">${escapeHtml(v.balanceDisplay as string)}</strong></td>
      </tr>
    </table>` : ''}

    <p style="margin:0;font-size:13px;color:#7a5068;line-height:1.6;">
      If you have any questions about this receipt, please contact us and quote your receipt number above.
    </p>
  </div>

  <!-- Footer -->
  <p style="margin:20px 0 0;text-align:center;font-size:11px;color:#b08fa0;">
    This is a computer-generated receipt.<br>
    Powered by <a href="https://glamsync.app" style="color:#b08fa0;text-decoration:underline;">GlamSync</a> &middot; https://glamsync.app
  </p>
</div>`),
    text: `Hi ${v.clientName},\n\nThank you for your payment.\n\nMoney Receipt: ${v.mrNumber}\nDate: ${v.paymentDate}\nMethod: ${v.paymentMethod}${v.referenceNumber ? `\nReference: ${v.referenceNumber}` : ''}\nAmount Paid: ${v.amountDisplay}\n\nPowered by GlamSync`,
  }),
  invoice: (v) => ({
    subject: `Invoice ${escapeHtml(v.invoiceNumber)} — ${escapeHtml(v.businessName)}`,
    html: wrapHtml(
      `<p>Hi ${escapeHtml(v.clientName)},</p><p>Your invoice ${escapeHtml(v.invoiceNumber)} for ${escapeHtml(v.amountDisplay)} is attached/available.</p>`,
    ),
    text: `Hi ${v.clientName}, your invoice ${v.invoiceNumber} for ${v.amountDisplay} is ready.`,
  }),
  campaign_promotion: (v) => ({
    subject: escapeHtml(v.subject as string),
    html: wrapHtml(`<div>${v.bodyHtml}</div>`, v.unsubscribeUrl as string | undefined),
    text: String(v.bodyText ?? ''),
  }),
  subscription_expiry: (v) => ({
    subject: `Your GlamSync subscription is expiring`,
    html: wrapHtml(`<p>Hi ${escapeHtml(v.ownerName)},</p><p>Your subscription expires on ${escapeHtml(v.expiryDate)}.</p>`),
    text: `Hi ${v.ownerName}, your subscription expires on ${v.expiryDate}.`,
  }),
  subscription_renewed: (v) => ({
    subject: `Your GlamSync subscription has been renewed`,
    html: wrapHtml(`<p>Hi ${escapeHtml(v.ownerName)},</p><p>Your subscription has been renewed until ${escapeHtml(v.nextRenewalDate)}.</p>`),
    text: `Hi ${v.ownerName}, your subscription has been renewed until ${v.nextRenewalDate}.`,
  }),
};

export function renderEmailTemplate(templateCode: string, variables: Record<string, unknown>): RenderedTemplate {
  const renderer = templates[templateCode];
  if (!renderer) {
    throw new Error(`Unknown email template: ${templateCode}`);
  }
  return renderer(variables);
}
