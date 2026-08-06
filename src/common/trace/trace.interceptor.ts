import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { traceStorage } from './trace.middleware';

@Injectable()
export class TraceInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const store = traceStorage.getStore();
    const traceId = store?.traceId ?? 'unknown';
    return next.handle();
  }
}
