import { IsString, MaxLength, MinLength } from 'class-validator';

export class RefreshTokenDto {
  @IsString({ message: 'refreshToken must be a string.' })
  @MinLength(20, { message: 'refreshToken is malformed.' })
  @MaxLength(200, { message: 'refreshToken is malformed.' })
  refreshToken: string;
}
