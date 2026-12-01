import { NextFunction, Request, Response } from 'express';

export type AsyncRequestHandler<T extends Request = Request> = (
  req: T,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

export function asyncHandler<T extends Request = Request>(fn: AsyncRequestHandler<T>) {
  return (req: T, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
