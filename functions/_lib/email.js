// Emails a new store request to the owner through Resend. Needs the RESEND_API_KEY secret.
// Resend only sends from givebackdecals.com once that domain shows as verified in the Resend account.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendRequestEmail(env, to, r) {
  if (!env.RESEND_API_KEY || !to) return false;
  const rows = [['Name', r.name], ['Group', r.group_name], ['Email', r.email], ['Phone', r.phone], ['Notes', r.notes]].filter(([, v]) => v);
  const body = {
    from: env.MAIL_FROM || 'Give Back Decals website <requests@givebackdecals.com>',
    to: [to],
    subject: `Store request: ${(r.group_name || r.name).replace(/\s+/g, ' ')}`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: `<h2>New store request</h2><table cellpadding="6">${rows.map(([k, v]) => `<tr><td valign="top"><b>${k}</b></td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table><p>Every request is also saved in your admin page.</p>`,
  };
  if (r.email) body.reply_to = r.email;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) console.error('Resend error', res.status, await res.text());
  return res.ok;
}
