import { NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AsyncLocalStorage } from 'async_hooks';
export declare const traceStorage: AsyncLocalStorage<{
    traceId: string;
}>;
export declare class TraceMiddleware implements NestMiddleware {
    use(req: Request, res: Response, next: NextFunction): void;
}
