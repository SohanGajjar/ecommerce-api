import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { isAppError } from '../lib/errors.js';

export interface ErrorBody {
  statusCode: number;
  code: string;
  message: string;
  requestId?: string;
  details?: Record<string, unknown>;
}

function getRequestId(request: FastifyRequest): string | undefined {
  const id = request.id;
  return typeof id === 'string' && id.length > 0 ? id : undefined;
}

export function formatErrorResponse(request: FastifyRequest, error: unknown): ErrorBody {
  const normalized = normalizeUnknownError(error);
  const requestId = getRequestId(request);

  if (isAppError(normalized)) {
    return {
      statusCode: normalized.statusCode,
      code: normalized.code,
      message: normalized.message,
      ...(requestId ? { requestId } : {}),
      ...(normalized.details ? { details: normalized.details } : {}),
    };
  }

  const statusCode =
    'statusCode' in normalized && typeof normalized.statusCode === 'number'
      ? normalized.statusCode
      : 500;

  let code =
    'code' in normalized && typeof normalized.code === 'string' ? normalized.code : 'INTERNAL_ERROR';

  if (code === 'FST_ERR_VALIDATION') {
    code = 'VALIDATION_ERROR';
  }

  const message = statusCode >= 500 ? 'Internal Server Error' : normalized.message;

  return {
    statusCode,
    code,
    message,
    ...(requestId ? { requestId } : {}),
  };
}

function normalizeUnknownError(error: unknown): Error | FastifyError {
  if (error instanceof Error) {
    return error;
  }

  return new Error(typeof error === 'string' ? error : 'Unknown error');
}

export async function sendError(reply: FastifyReply, body: ErrorBody): Promise<void> {
  await reply.status(body.statusCode).send({
    error: {
      code: body.code,
      message: body.message,
      ...(body.requestId ? { requestId: body.requestId } : {}),
      ...(body.details ? { details: body.details } : {}),
    },
  });
}
