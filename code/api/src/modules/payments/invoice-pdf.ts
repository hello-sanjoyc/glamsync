import type { Invoice, InvoiceItem } from '../../db/schema/invoices.js';
import type { Business } from '../../db/schema/businesses.js';
import type { Client } from '../../db/schema/clients.js';

interface RenderInput {
  invoice: Invoice;
  items: InvoiceItem[];
  business: Business | undefined;
  client: Client | undefined;
}

function fmt(minor: number, currency: string): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(minor / 100);
}

function fmtDate(d: Date | string | null): string {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function esc(s: string | null | undefined): string {
  if (!s) return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderInvoiceHtml({ invoice, items, business, client }: RenderInput): string {
  const currency = invoice.currency || 'INR';
  const bizAddress = [business?.address, business?.city, business?.state, business?.postalCode]
    .filter(Boolean).join(', ');
  const clientAddress = [client?.addressLine1, client?.city, client?.state, client?.postalCode]
    .filter(Boolean).join(', ');

  const itemRows = items.map((item) => `
    <tr>
      <td>${esc(item.description)}</td>
      <td class="center">${item.quantity}</td>
      <td class="right">${fmt(item.unitPriceMinor, currency)}</td>
      <td class="right">${fmt(item.totalMinor, currency)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${esc(invoice.invoiceNumber)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #2d1f27; background: #fff; padding: 48px; font-size: 14px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .brand { font-size: 26px; font-weight: 700; color: #9b1c5a; letter-spacing: -0.5px; }
    .invoice-label { font-size: 13px; font-weight: 600; color: #9b1c5a; letter-spacing: .1em; text-transform: uppercase; }
    .invoice-number { font-size: 22px; font-weight: 700; margin-top: 4px; }
    .meta-row { display: flex; gap: 40px; margin-bottom: 36px; }
    .meta-block p:first-child { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; color: #a07090; margin-bottom: 4px; }
    .meta-block p { color: #2d1f27; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 36px; }
    .party { border: 1px solid #f1e8eb; border-radius: 12px; padding: 20px; }
    .party-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; color: #a07090; margin-bottom: 10px; }
    .party-name { font-size: 16px; font-weight: 700; margin-bottom: 6px; }
    .party p { color: #7a5068; font-size: 13px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    thead tr { border-bottom: 2px solid #f1e8eb; }
    th { padding: 10px 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: #a07090; text-align: left; }
    td { padding: 12px; border-bottom: 1px solid #f8f1f4; font-size: 14px; }
    .center { text-align: center; }
    .right { text-align: right; }
    .summary { margin-left: auto; width: 300px; }
    .summary-row { display: flex; justify-content: space-between; padding: 7px 0; font-size: 14px; border-bottom: 1px solid #f8f1f4; }
    .summary-row.total { border-top: 2px solid #9b1c5a; border-bottom: none; padding-top: 12px; margin-top: 4px; font-size: 16px; font-weight: 700; color: #9b1c5a; }
    .summary-label { color: #7a5068; }
    .footer { margin-top: 48px; border-top: 1px solid #f1e8eb; padding-top: 20px; font-size: 12px; color: #a07090; text-align: center; }
    @media print {
      body { padding: 24px; }
      @page { margin: 16mm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${esc(business?.name ?? 'GlamSync')}</div>
      ${business?.email ? `<p style="color:#7a5068;font-size:13px;margin-top:4px">${esc(business.email)}</p>` : ''}
      ${business?.phone ? `<p style="color:#7a5068;font-size:13px">${esc(business.phone)}</p>` : ''}
      ${bizAddress ? `<p style="color:#7a5068;font-size:13px">${esc(bizAddress)}</p>` : ''}
    </div>
    <div style="text-align:right">
      <div class="invoice-label">Invoice</div>
      <div class="invoice-number">#${esc(invoice.invoiceNumber)}</div>
    </div>
  </div>

  <div class="meta-row">
    <div class="meta-block">
      <p>Issue Date</p>
      <p>${fmtDate(invoice.issuedAt)}</p>
    </div>
    <div class="meta-block">
      <p>Due Date</p>
      <p>${fmtDate(invoice.dueAt)}</p>
    </div>
    <div class="meta-block">
      <p>Status</p>
      <p style="font-weight:600;text-transform:capitalize">${esc(invoice.status.replace(/_/g, ' '))}</p>
    </div>
  </div>

  <div class="parties">
    <div class="party">
      <div class="party-label">Bill To</div>
      <div class="party-name">${esc(client?.fullName ?? '—')}</div>
      ${client?.email ? `<p>${esc(client.email)}</p>` : ''}
      ${client?.normalizedPhone ? `<p>${esc(client.normalizedPhone)}</p>` : ''}
      ${clientAddress ? `<p>${esc(clientAddress)}</p>` : ''}
    </div>
    <div class="party">
      <div class="party-label">From</div>
      <div class="party-name">${esc(business?.name ?? '—')}</div>
      ${business?.email ? `<p>${esc(business.email)}</p>` : ''}
      ${business?.phone ? `<p>${esc(business.phone)}</p>` : ''}
      ${bizAddress ? `<p>${esc(bizAddress)}</p>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th class="center">Qty</th>
        <th class="right">Rate</th>
        <th class="right">Total</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  <div class="summary">
    <div class="summary-row">
      <span class="summary-label">Subtotal</span>
      <span>${fmt(invoice.subtotalMinor, currency)}</span>
    </div>
    ${invoice.discountMinor > 0 ? `
    <div class="summary-row">
      <span class="summary-label">Discount</span>
      <span>-${fmt(invoice.discountMinor, currency)}</span>
    </div>` : ''}
    <div class="summary-row total">
      <span>Total Payable</span>
      <span>${fmt(invoice.totalMinor, currency)}</span>
    </div>
  </div>

  <div class="footer">
    Thank you for your business. For queries, contact ${esc(business?.email ?? business?.name ?? 'us')}.
  </div>

  <script>window.onload = () => window.print();</script>
</body>
</html>`;
}
