import { IsEmail, MaxLength } from 'class-validator';

export class AddWorkspaceMemberDto {
  @IsEmail({}, { message: 'email must be a valid email address.' })
  @MaxLength(320, { message: 'email must be at most 320 characters.' })
  email: string;
}
