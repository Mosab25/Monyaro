<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';

class RedisCache
{
    private static ?Redis $redis = null;
    private static bool $enabled = true;

    public static function connect(): ?Redis
    {
        if (!self::$enabled || !class_exists('Redis')) {
            return null;
        }
        if (self::$redis === null) {
            self::$redis = new Redis();
            self::$redis->connect(REDIS_HOST, REDIS_PORT, 1.5);
            if (REDIS_PASSWORD) {
                self::$redis->auth(REDIS_PASSWORD);
            }
        }
        return self::$redis;
    }

    public static function get(string $key): string|false
    {
        try {
            return self::connect()?->get($key) ?: false;
        } catch (Throwable $error) {
            self::$enabled = false;
            error_log($error->getMessage());
            return false;
        }
    }

    public static function set(string $key, string $value, int $ttl = 300): bool
    {
        try {
            return (bool) self::connect()?->setex($key, $ttl, $value);
        } catch (Throwable $error) {
            self::$enabled = false;
            error_log($error->getMessage());
            return false;
        }
    }

    public static function delete(string $key): bool
    {
        try {
            return (bool) self::connect()?->del($key);
        } catch (Throwable $error) {
            self::$enabled = false;
            error_log($error->getMessage());
            return false;
        }
    }

    public static function deletePattern(string $pattern): void
    {
        try {
            $redis = self::connect();
            if (!$redis) {
                return;
            }
            foreach ($redis->keys($pattern) as $key) {
                $redis->del($key);
            }
        } catch (Throwable $error) {
            self::$enabled = false;
            error_log($error->getMessage());
        }
    }

    public static function incr(string $key): int
    {
        try {
            return (int) self::connect()?->incr($key);
        } catch (Throwable $error) {
            self::$enabled = false;
            error_log($error->getMessage());
            return 0;
        }
    }
}
