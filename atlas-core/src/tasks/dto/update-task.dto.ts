import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { TASK_STATUSES } from '../domain/task-status.js';
import type { TaskStatus } from '../domain/task-status.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateTaskDto {
  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'title must be a string.' })
  @Length(1, 200, { message: 'title must be between 1 and 200 characters.' })
  title?: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'description must be a string.' })
  @MaxLength(5000, {
    message: 'description must be at most 5000 characters.',
  })
  description?: string;

  @IsOptional()
  @IsIn(TASK_STATUSES, {
    message: `status must be one of ${TASK_STATUSES.join(', ')}.`,
  })
  status?: TaskStatus;
}
