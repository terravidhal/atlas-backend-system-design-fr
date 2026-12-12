import type { ProblemError } from './problem.js';

export interface ApplicationErrorOptions {
  title?: string;
  type?: string;
  errors?: ProblemError[];
}

export class ApplicationError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly options: ApplicationErrorOptions = {},
  ) {
    super(message);
    this.name = 'ApplicationError';
  }
}

export function erreurDeChamp(
  status: number,
  code: string,
  message: string,
  pointer: string,
  detail = message,
): ApplicationError {
  return new ApplicationError(status, code, message, {
    errors: [{ detail, pointer }],
  });
}
