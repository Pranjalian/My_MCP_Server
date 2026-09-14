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
    lines.push(`Content-Type: ${contentType}`);
    lines.push('MIME-Version: 1.0');
    lines.push(''); // Empty line separates headers from body
    lines.push(params.body);
    
    return lines.join('\r\n');
  }

  static encodeForGmailApi(mimeMessage: string): string {
    return Buffer.from(mimeMessage)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
}
