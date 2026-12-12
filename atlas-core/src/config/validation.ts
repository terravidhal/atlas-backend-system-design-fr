import { ValidationPipe } from '@nestjs/common';

// Used by the application and by the e2e tests. Keeping it in one place avoids
// a test accepting input that the application rejects, or the reverse.
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    // `whitelist` removes properties not declared in the DTO.
    // `forbidNonWhitelisted` turns that removal into a 400: a typo in the
    // request body must not pass silently.
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
}
