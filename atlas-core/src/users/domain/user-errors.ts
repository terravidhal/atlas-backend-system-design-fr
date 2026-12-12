// A user rule was broken. The application layer maps it to a 400.
export class UserDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserDomainError';
  }
}

// The database refused a duplicate email. This is not a domain error: it is a
// conflict the application maps to 409.
export class UserEmailTakenError extends Error {
  constructor() {
    super('A user already exists with this email.');
    this.name = 'UserEmailTakenError';
  }
}
