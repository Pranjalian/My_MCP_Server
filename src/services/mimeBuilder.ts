import { randomBytes } from 'node:crypto';
import { DraftEmailParams } from '../models/gmail.models.js';

export class MimeBuilder {
  static buildMimeMessage(params: DraftEmailParams): string {
    const lines: string[] = [];

    lines.push('From: me');
    lines.push(`To: ${params.to.join(', ')}`);

    if (params.cc && params.cc.length > 0) {
      lines.push(`Cc: ${params.cc.join(', ')}`);
    }

    if (params.bcc && params.bcc.length > 0) {
      lines.push(`Bcc: ${params.bcc.join(', ')}`);
    }

    const subject = Buffer.from(params.subject).toString('utf-8');
    lines.push(`Subject: =?utf-8?B?${Buffer.from(subject).toString('base64')}?=`);

    const contentType = params.isHtml ? 'text/html; charset="UTF-8"' : 'text/plain; charset="UTF-8"';

    if (!params.attachments || params.attachments.length === 0) {
      lines.push(`Content-Type: ${contentType}`);
      lines.push('MIME-Version: 1.0');
      lines.push(''); // Empty line separates headers from body
      lines.push(params.body);
      return lines.join('\r\n');
    }

    const boundary = `mcp_${randomBytes(16).toString('hex')}`;
    lines.push('MIME-Version: 1.0');
    lines.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
    lines.push('');

    // Body part
    lines.push(`--${boundary}`);
    lines.push(`Content-Type: ${contentType}`);
    lines.push('Content-Transfer-Encoding: base64');
    lines.push('');
    lines.push(MimeBuilder.wrapBase64(Buffer.from(params.body, 'utf-8').toString('base64')));

    // Attachment parts
    for (const att of params.attachments) {
      const encodedName = `=?utf-8?B?${Buffer.from(att.filename, 'utf-8').toString('base64')}?=`;
      lines.push(`--${boundary}`);
      lines.push(`Content-Type: ${att.mimeType}; name="${encodedName}"`);
      lines.push(`Content-Disposition: attachment; filename="${encodedName}"`);
      lines.push('Content-Transfer-Encoding: base64');
      lines.push('');
      lines.push(MimeBuilder.wrapBase64(att.contentBase64));
    }

    lines.push(`--${boundary}--`);
    lines.push('');
    return lines.join('\r\n');
  }

  private static wrapBase64(b64: string): string {
    return (b64.match(/.{1,76}/g) ?? []).join('\r\n');
  }


  static encodeForGmailApi(mimeMessage: string): string {
    return Buffer.from(mimeMessage)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
}
