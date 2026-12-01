import { describe, it, expect } from 'vitest';
import { MimeBuilder } from '../../../src/services/mimeBuilder.js';
import { EmailValidator } from '../../../src/validation/emailValidator.js';

const base = { to: ['a@example.com'], subject: 'Hi', body: 'Hello' };
const sarif = Buffer.from('{"version":"2.1.0","runs":[]}').toString('base64');
const att = { filename: 'results.sarif', mimeType: 'application/sarif+json', contentBase64: sarif };

describe('MimeBuilder', () => {
  it('builds single-part message without attachments (unchanged)', () => {
    const m = MimeBuilder.buildMimeMessage(base);
    expect(m).toContain('Content-Type: text/plain; charset="UTF-8"');
    expect(m).not.toContain('multipart');
    expect(m.endsWith('\r\nHello')).toBe(true);
  });

  it('treats empty attachments array as no attachments', () => {
    expect(MimeBuilder.buildMimeMessage({ ...base, attachments: [] })).not.toContain('multipart');
  });

  it('builds multipart/mixed with body and attachment', () => {
    const m = MimeBuilder.buildMimeMessage({ ...base, attachments: [att] });
    const boundary = /boundary="([^"]+)"/.exec(m)![1];
    expect(m).toContain('multipart/mixed');
    expect(m).toContain(sarif);
    expect(m).toContain('Content-Disposition: attachment');
    expect(m.trim().endsWith(`--${boundary}--`)).toBe(true);
    expect(m.split(`--${boundary}\r\n`).length - 1).toBe(2);
    const body = Buffer.from('Hello').toString('base64');
    expect(m).toContain(body);
  });
});

describe('attachment validation', () => {
  const errs = (a: unknown) => EmailValidator.validateSendInput({ ...base, attachments: a });

  it('accepts a valid attachment', () => expect(errs([att])).toHaveLength(0));
  it('accepts input without attachments', () => expect(EmailValidator.validateSendInput(base)).toHaveLength(0));
  it('rejects path separators in filename', () => expect(errs([{ ...att, filename: '../x.sarif' }]).length).toBeGreaterThan(0));
  it('rejects CRLF in filename', () => expect(errs([{ ...att, filename: 'a\r\nBcc: x' }]).length).toBeGreaterThan(0));
  it('rejects bad MIME type', () => expect(errs([{ ...att, mimeType: 'json' }]).length).toBeGreaterThan(0));
  it('rejects invalid base64', () => expect(errs([{ ...att, contentBase64: 'not base64!' }]).length).toBeGreaterThan(0));
  it('rejects too many attachments', () => expect(errs(Array(11).fill(att)).length).toBeGreaterThan(0));
  it('rejects oversized total', () => {
    const big = Buffer.alloc(8 * 1024 * 1024).toString('base64');
    expect(errs([{ ...att, contentBase64: big }, { ...att, contentBase64: big }]).length).toBeGreaterThan(0);
  });
});
