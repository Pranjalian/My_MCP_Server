import { DraftEmailParams, SendEmailParams, DraftEmailSchema, SendEmailSchema } from '../models/gmail.models.js';
import { ValidationError } from '../errors/errors.js';

export class EmailValidator {
  static validateDraftInput(input: unknown): ValidationError[] {
    const result = DraftEmailSchema.safeParse(input);
    if (!result.success) {
      return result.error.issues.map((err: any) => new ValidationError(`${err.path.join('.')}: ${err.message}`));
    }
    return [];
  }

  static validateSendInput(input: unknown): ValidationError[] {
    const result = SendEmailSchema.safeParse(input);
    if (!result.success) {
      return result.error.issues.map((err: any) => new ValidationError(`${err.path.join('.')}: ${err.message}`));
    }
    return [];
  }
}
