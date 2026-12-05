import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import {
  AiUnavailableError, BadInputError, ConflictError, DomainError, ForbiddenError, NotFoundError,
} from './domain-errors';

const STATUS = new Map<Function, number>([
  [BadInputError, 400],
  [ForbiddenError, 403],
  [NotFoundError, 404],
  [ConflictError, 409],
  [AiUnavailableError, 503],
]);

interface HttpResponse {
  status(code: number): { json(body: unknown): void };
}

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(err: DomainError, host: ArgumentsHost) {
    if (host.getType() !== 'http') throw err;
    const status = STATUS.get(err.constructor) ?? 500;
    host.switchToHttp().getResponse<HttpResponse>().status(status).json({
      statusCode: status,
      error: err.name,
      message: err.message,
      issues: err instanceof BadInputError ? err.issues : undefined,
    });
  }
}
