import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class LoginDto {
  @Transform(trim)
  @IsEmail({}, { message: 'email must be a valid email address.' })
  @MaxLength(320, { message: 'email must be at most 320 characters.' })
  email: string;

  @IsString({ message: 'password must be a string.' })
  @MinLength(1, { message: 'password must not be empty.' })
  @MaxLength(128, { message: 'password must be at most 128 characters.' })
  password: string;
}
