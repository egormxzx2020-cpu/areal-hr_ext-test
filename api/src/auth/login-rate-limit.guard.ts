import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface AttemptRecord {
  count: number;
  resetAt: number;
}

@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly attempts = new Map<string, AttemptRecord>();
  private readonly maxAttempts = 5;
  private readonly windowMs = 60 * 1000;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const ip = request.ip || request.socket?.remoteAddress || 'unknown';
    const now = Date.now();

    for (const [key, entry] of this.attempts.entries()) {
      if (now > entry.resetAt) {
        this.attempts.delete(key);
      }
    }

    const record = this.attempts.get(ip);
    if (record && record.count >= this.maxAttempts) {
      throw new HttpException(
        'Слишком много неудачных попыток входа. Повторите через минуту',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    response.once('finish', () => {
      if (response.statusCode >= 200 && response.statusCode < 300) {
        this.attempts.delete(ip);
        return;
      }

      if (response.statusCode === HttpStatus.UNAUTHORIZED) {
        const finishedAt = Date.now();
        const current = this.attempts.get(ip);
        if (!current || finishedAt > current.resetAt) {
          this.attempts.set(ip, { count: 1, resetAt: finishedAt + this.windowMs });
        } else {
          current.count += 1;
        }
      }
    });

    return true;
  }
}