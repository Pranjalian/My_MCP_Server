import { AppendContentSchema } from '../models/docs.models.js';
import { ValidationError } from '../errors/errors.js';

export class DocumentValidator {
  static validateAppendContentInput(input: unknown): ValidationError[] {
    const result = AppendContentSchema.safeParse(input);
    if (!result.success) {
      return result.error.issues.map((err: any) => new ValidationError(`${err.path.join('.')}: ${err.message}`));
    }
    return [];
  }
}
