// Services throw these. They know nothing about HTTP; DomainErrorFilter maps them to status codes.

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(what: string) {
    super(`${what} not found`);
  }
}

export class ForbiddenError extends DomainError {}
export class ConflictError extends DomainError {}

export class BadInputError extends DomainError {
  constructor(message: string, readonly issues?: unknown) {
    super(message);
  }
}

export class AiUnavailableError extends DomainError {
  constructor(reason: string | null) {
    super(`The AI could not answer (${reason ?? 'no output'}). Try rephrasing.`);
  }
}
