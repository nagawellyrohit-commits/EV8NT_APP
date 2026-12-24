import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';

interface HttpLikeException {
  getStatus?: () => number;
  getResponse?: () => unknown;
  message?: string;
}

/**
 * Unified EV8NT HTTP Exception Filter:
 * Preserves exact HTTP status codes (including 451 Legal Consent Required, 403 Permission Gate,
 * 401 Auth, 404 Cross-Tenant Scope, 400 Validation) consistently across CJS/ESM module boundaries.
 */
@Catch()
export class Ev8ntExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<{ status: (code: number) => { json: (body: unknown) => void } }>();

    const err = exception as HttpLikeException | null;
    if (err && typeof err.getStatus === 'function') {
      const status = err.getStatus();
      const payload = typeof err.getResponse === 'function' ? err.getResponse() : { message: err.message };
      response.status(status).json(typeof payload === 'string' ? { error: { code: payload, message: payload } } : payload);
      return;
    }

    const message = exception instanceof Error ? exception.message : 'Internal server error';
    response.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message } });
  }
}
