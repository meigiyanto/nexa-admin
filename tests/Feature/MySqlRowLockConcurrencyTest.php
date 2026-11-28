<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Tests\TestCase;

#[Group('mysql')]
class MySqlRowLockConcurrencyTest extends TestCase
{
    public function test_a_second_mysql_transaction_waits_for_the_first_row_lock(): void
    {
        if (DB::getDefaultConnection() !== 'mysql') {
            $this->markTestSkipped('This integration test requires the MySQL connection.');
        }

        if (! function_exists('pcntl_fork') || ! function_exists('stream_socket_pair')) {
            $this->markTestSkipped('This integration test requires pcntl and Unix socket support.');
        }

        $table = 'mysql_lock_probe';
        DB::statement("DROP TABLE IF EXISTS {$table}");
        DB::statement("CREATE TABLE {$table} (id BIGINT UNSIGNED PRIMARY KEY, value INT NOT NULL) ENGINE=InnoDB");
        DB::table($table)->insert(['id' => 1, 'value' => 0]);

        $connection = DB::connection('mysql')->getPdo();
        [$parentSocket, $childSocket] = stream_socket_pair(STREAM_PF_UNIX, STREAM_SOCK_STREAM, STREAM_IPPROTO_IP);

        $connection->beginTransaction();
        $connection->query("SELECT id FROM {$table} WHERE id = 1 FOR UPDATE")->fetch();

        $pid = pcntl_fork();

        if ($pid === -1) {
            $connection->rollBack();
            fclose($parentSocket);
            fclose($childSocket);
            DB::statement("DROP TABLE IF EXISTS {$table}");
            $this->fail('Unable to fork the MySQL lock contender process.');
        }

        if ($pid === 0) {
            fclose($parentSocket);

            try {
                $config = config('database.connections.mysql');
                $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s', $config['host'], $config['port'], $config['database'], $config['charset']);
                $pdo = new \PDO($dsn, $config['username'], $config['password'], [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION]);
                $pdo->beginTransaction();
                fwrite($childSocket, "started\n");
                fflush($childSocket);
                $pdo->query("SELECT id FROM {$table} WHERE id = 1 FOR UPDATE")->fetch();
                fwrite($childSocket, "acquired\n");
                $pdo->commit();
                fclose($childSocket);
                exit(0);
            } catch (\Throwable $exception) {
                fwrite($childSocket, 'error: '.$exception->getMessage());
                fclose($childSocket);
                exit(1);
            }
        }

        fclose($childSocket);

        $childReaped = false;

        try {
            $this->assertSame("started\n", fgets($parentSocket), 'The child process did not start the competing transaction.');

            $read = [$parentSocket];
            $write = [];
            $except = [];
            $readableWhileLocked = stream_select($read, $write, $except, 0, 300000);

            $this->assertSame(0, $readableWhileLocked, 'The second transaction acquired the row before the first transaction released its lock.');

            $connection->commit();

            $read = [$parentSocket];
            $write = [];
            $except = [];
            $readableAfterCommit = stream_select($read, $write, $except, 5);

            $this->assertSame(1, $readableAfterCommit, 'The second transaction did not acquire the row lock after the first transaction committed.');
            $this->assertSame("acquired\n", fgets($parentSocket));

            pcntl_waitpid($pid, $status);
            $childReaped = true;
            $this->assertTrue(pcntl_wifexited($status));
            $this->assertSame(0, pcntl_wexitstatus($status));
        } finally {
            if ($connection->inTransaction()) {
                $connection->rollBack();
            }

            if (isset($pid) && $pid > 0 && ! $childReaped) {
                pcntl_waitpid($pid, $status);
            }

            fclose($parentSocket);
            DB::statement("DROP TABLE IF EXISTS {$table}");
        }
    }
}
