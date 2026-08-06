import { Module } from '@nestjs/common';
import { TraceMiddleware } from './trace.middleware';
import { TraceInterceptor } from './trace.interceptor';

@Module({
  providers: [TraceMiddleware, TraceInterceptor],
  exports: [TraceMiddleware, TraceInterceptor],
})
export class TraceModule {}
