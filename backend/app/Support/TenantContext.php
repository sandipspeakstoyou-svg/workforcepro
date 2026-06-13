<?php

namespace App\Support;

/**
 * Holds the active company (tenant) id for the current request lifecycle.
 * Set by EnsureTenantContext middleware after authentication. Falls back to
 * the authenticated user's company_id when not explicitly bound.
 */
class TenantContext
{
    protected static ?int $companyId = null;
    protected static bool $bound = false;
    protected static bool $superAdmin = false;

    public static function set(?int $companyId): void
    {
        static::$companyId = $companyId;
        static::$bound = true;
    }

    public static function markSuperAdmin(bool $value = true): void
    {
        static::$superAdmin = $value;
    }

    public static function isSuperAdmin(): bool
    {
        return static::$superAdmin;
    }

    public static function companyId(): ?int
    {
        if (static::$bound) {
            return static::$companyId;
        }

        // Lazy fallback to the authenticated user's company.
        if (auth()->check()) {
            $user = auth()->user();
            if (($user->role ?? null) === 'super_admin') {
                static::$superAdmin = true;
                return null;
            }
            return $user->company_id ?? null;
        }

        return null;
    }

    public static function reset(): void
    {
        static::$companyId = null;
        static::$bound = false;
        static::$superAdmin = false;
    }
}
