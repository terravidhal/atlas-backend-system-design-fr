import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateWorkspaceDto {
  @Transform(trim)
  @IsString({ message: 'name must be a string.' })
  @Length(1, 200, { message: 'name must be between 1 and 200 characters.' })
  name: string;
}
