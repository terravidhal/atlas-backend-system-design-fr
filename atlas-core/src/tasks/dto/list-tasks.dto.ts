import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { TASK_STATUSES } from '../domain/task-status.js';
import type { TaskStatus } from '../domain/task-status.js';

export class ListTasksDto {
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer.' })
  @Min(1, { message: 'page must be greater than or equal to 1.' })
  page = 1;

  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer.' })
  @Min(1, { message: 'limit must be greater than or equal to 1.' })
  @Max(100, { message: 'limit must be less than or equal to 100.' })
  limit = 20;

  @IsOptional()
  @IsIn(TASK_STATUSES, {
    message: `status must be one of ${TASK_STATUSES.join(', ')}.`,
  })
  status?: TaskStatus;
}
