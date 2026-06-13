<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\AbstractPaginator;
use Illuminate\Http\Resources\Json\ResourceCollection;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Consistent API response envelope used by every controller.
 * Shape: { success, message, data, meta?, errors? }
 */
class ApiResponse
{
    public static function success($data = null, string $message = 'OK', int $status = 200, array $meta = []): JsonResponse
    {
        $payload = [
            'success' => true,
            'message' => $message,
            'data'    => $data instanceof \JsonSerializable || is_array($data) || is_null($data) ? $data : $data,
        ];

        // Auto-extract pagination meta from paginators / resource collections.
        $paginator = self::resolvePaginator($data);
        if ($paginator) {
            $payload['data'] = $paginator->items();
            $meta = array_merge($meta, [
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
                'from'         => $paginator->firstItem(),
                'to'           => $paginator->lastItem(),
            ]);
        }

        if (!empty($meta)) {
            $payload['meta'] = $meta;
        }

        return response()->json($payload, $status);
    }

    public static function created($data = null, string $message = 'Created successfully'): JsonResponse
    {
        return self::success($data, $message, 201);
    }

    public static function error(string $message = 'Something went wrong', int $status = 400, $errors = null): JsonResponse
    {
        $payload = [
            'success' => false,
            'message' => $message,
        ];
        if (!is_null($errors)) {
            $payload['errors'] = $errors;
        }

        return response()->json($payload, $status);
    }

    public static function validationError($errors, string $message = 'Validation failed'): JsonResponse
    {
        return self::error($message, 422, $errors);
    }

    public static function unauthorized(string $message = 'Unauthenticated'): JsonResponse
    {
        return self::error($message, 401);
    }

    public static function forbidden(string $message = 'You do not have permission to perform this action'): JsonResponse
    {
        return self::error($message, 403);
    }

    public static function notFound(string $message = 'Resource not found'): JsonResponse
    {
        return self::error($message, 404);
    }

    private static function resolvePaginator($data): ?AbstractPaginator
    {
        if ($data instanceof AbstractPaginator) {
            return $data;
        }
        if ($data instanceof AnonymousResourceCollection || $data instanceof ResourceCollection) {
            $resource = $data->resource;
            if ($resource instanceof AbstractPaginator) {
                return $resource;
            }
        }
        return null;
    }
}
