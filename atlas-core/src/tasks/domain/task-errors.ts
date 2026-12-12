// A rule of the task domain was broken. The application layer maps it to a 400
// with a readable detail. The domain itself does not depend on Nest.
export class TaskDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TaskDomainError';
  }
}
