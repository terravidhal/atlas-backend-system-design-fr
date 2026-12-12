import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class RegisterDto {
  @Transform(trim)
  @IsEmail({}, { message: 'email must be a valid email address.' })
  @MaxLength(320, { message: 'email must be at most 320 characters.' })
  email: string;

  // At least 12 characters: long enough to make offline guessing expensive,
  // short enough to stay usable. The upper bound also bounds the Argon2 input.
  @IsString({ message: 'password must be a string.' })
  @MinLength(12, { message: 'password must be at least 12 characters.' })
  @MaxLength(128, { message: 'password must be at most 128 characters.' })
  password: string;
}
