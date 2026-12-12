export class WorkspaceDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkspaceDomainError';
  }
}

export class WorkspaceMemberExistsError extends Error {
  constructor() {
    super('This user is already a member of the workspace.');
    this.name = 'WorkspaceMemberExistsError';
  }
}
