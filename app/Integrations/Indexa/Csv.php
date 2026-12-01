<?php

namespace App\Integrations\Indexa;

use InvalidArgumentException;

/**
 * Shared reading of Indexa Capital's CSV exports: `;`-separated, quoted, with
 * Spanish number formatting (`10.262,52 €`, `+32,65 %`).
 */
abstract class Csv
{
    /**
     * The export's header, lowercased.
     *
     * @return list<string>
     */
    abstract protected static function header(): array;

    /**
     * Whether the contents look like this export.
     */
    public static function matches(string $contents): bool
    {
        [$header] = self::split($contents);

        return $header === static::header();
    }

    /**
     * The data rows, already trimmed and with the right number of cells.
     *
     * @return list<array{line: int, cells: list<string>}>
     *
     * @throws InvalidArgumentException when the header is not this export's.
     */
    protected static function rows(string $contents, string $what): array
    {
        [$header, $lines] = self::split($contents);

        if ($header !== static::header()) {
            throw new InvalidArgumentException("This is not an Indexa Capital {$what} export.");
        }

        $rows = [];

        foreach ($lines as $index => $line) {
            if (trim($line) === '') {
                continue;
            }

            $cells = array_map(fn (?string $cell): string => trim((string) $cell), str_getcsv($line, ';', '"', ''));

            if (count($cells) !== count(static::header())) {
                throw new InvalidArgumentException(sprintf('Line %d cannot be read.', $index + 2));
            }

            $rows[] = ['line' => $index + 2, 'cells' => $cells];
        }

        if ($rows === []) {
            throw new InvalidArgumentException("The file has no {$what}.");
        }

        return $rows;
    }

    /**
     * Turn `10.262,52 €` or `+32,65 %` into `10262.52` / `32.65`.
     */
    protected static function decimal(string $value): string
    {
        $normalized = str_replace(['.', ',', '€', '%', '+', ' ', "\u{00A0}"], ['', '.', '', '', '', '', ''], $value);

        if (! is_numeric($normalized)) {
            throw new InvalidArgumentException(sprintf('"%s" is not a number.', $value));
        }

        return $normalized;
    }

    /**
     * Turn `10.262,52 €` into minor units: 1026252.
     */
    protected static function cents(string $value): int
    {
        return (int) round((float) self::decimal($value) * 100);
    }

    /**
     * @return array{0: list<string>, 1: list<string>}
     */
    private static function split(string $contents): array
    {
        $contents = preg_replace('/^\xEF\xBB\xBF/', '', $contents) ?? $contents;
        $lines = preg_split('/\r\n|\r|\n/', trim($contents)) ?: [];

        $header = array_map(
            fn (?string $cell): string => mb_strtolower(trim((string) $cell)),
            str_getcsv(array_shift($lines) ?? '', ';', '"', ''),
        );

        return [$header, $lines];
    }
}
