import { AppendContentSchema, CreateDocumentSchema } from '../models/docs.models.js';
import { ValidationError } from '../errors/errors.js';

export class DocumentValidator {
  static validateAppendContentInput(input: unknown): ValidationError[] {
    const result = AppendContentSchema.safeParse(input);
    if (!result.success) {
      return result.error.issues.map((err: any) => new ValidationError(`${err.path.join('.')}: ${err.message}`));
    }
    return [];
  }

  static validateCreateDocumentInput(input: unknown): ValidationError[] {
    const result = CreateDocumentSchema.safeParse(input);
    if (!result.success) {
      return result.error.issues.map((err: any) => new ValidationError(`${err.path.join('.')}: ${err.message}`));
    }
    return [];
  }
}
