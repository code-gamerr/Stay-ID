import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';

function sanitizeClientMessage(
  status: number,
  message: string | object,
  isProd: boolean,
): string | object {
  if (!isProd) return message;

  // Never leak stack / internal detail for server faults
  if (status >= 500) return 'Internal server error';

  // Nest default 404 text fingerprints the stack ("Cannot GET /...")
  if (status === HttpStatus.NOT_FOUND) {
    if (typeof message === 'string' && /^Cannot (GET|POST|PUT|PATCH|DELETE)\b/i.test(message)) {
      return 'Not found';
    }
    if (typeof message === 'object' && message !== null && 'message' in message) {
      const nested = (message as { message?: unknown }).message;
      if (typeof nested === 'string' && /^Cannot (GET|POST|PUT|PATCH|DELETE)\b/i.test(nested)) {
        return { ...(message as object), message: 'Not found' };
      }
    }
  }

  // class-validator arrays expose field rules ("must be longer than or equal to 8")
  if (status === HttpStatus.BAD_REQUEST) {
    const detail =
      typeof message === 'object' && message !== null && 'message' in message
        ? (message as { message?: unknown }).message
        : message;
    if (Array.isArray(detail) || (typeof detail === 'string' && /must be|should not|matches/i.test(detail))) {
      return 'Validation failed';
    }
  }

  // Throttler / rate-limit messaging can stay generic
  if (status === HttpStatus.TOO_MANY_REQUESTS) {
    return 'Too many requests. Please try again later.';
  }

  return message;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const isProd = process.env.NODE_ENV === 'production';

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        exception instanceof Error ? exception.stack ?? exception.message : String(exception),
      );
    } else if (isProd && status === HttpStatus.BAD_REQUEST) {
      // Keep validation detail in logs only
      this.logger.warn(JSON.stringify(exception.getResponse()));
    }

    let message: string | object =
      exception instanceof HttpException
        ? exception.getResponse()
        : isProd
          ? 'Internal server error'
          : exception instanceof Error
            ? exception.message
            : 'Internal server error';

    if (typeof message === 'object' && message !== null && 'message' in message) {
      // Prefer Nest's message field when present
      message = (message as { message: string | object }).message;
    }

    message = sanitizeClientMessage(status, message, isProd);

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
