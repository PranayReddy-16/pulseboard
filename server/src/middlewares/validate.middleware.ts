import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { AppError } from '../utils/AppError';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          return next(AppError.badRequest('Invalid route parameters', result.error.flatten().fieldErrors, 'VALIDATION_ERROR'));
        }
        req.params = result.data;
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          return next(AppError.badRequest('Invalid query parameters', result.error.flatten().fieldErrors, 'VALIDATION_ERROR'));
        }
        req.query = result.data;
      }

      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          return next(AppError.badRequest('Validation failed', result.error.flatten().fieldErrors, 'VALIDATION_ERROR'));
        }
        req.body = result.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
