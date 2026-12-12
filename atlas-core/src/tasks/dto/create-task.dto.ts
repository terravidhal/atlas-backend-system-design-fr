import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateTaskDto {
  @Transform(trim)
  @IsString({ message: 'title must be a string.' })
  @Length(1, 200, { message: 'title must be between 1 and 200 characters.' })
  title: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'description must be a string.' })
  @MaxLength(5000, {
    message: 'description must be at most 5000 characters.',
  })
  description?: string;
}
