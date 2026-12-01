<?php

namespace App\Integrations\Indexa;

use InvalidArgumentException;

/**
 * Reads the positions export of Indexa Capital ("Posiciones_<account>_<date>.csv"):
 *
 *     "Fondo de inversión";"Código ISIN";Participaciones;"Precio / participación";Importe
 *     "Vanguard US 500 Stock Index Euro - Institutional Plus";IE00BFPM9V94;17,41000;589,46130 €;10.262,52 €
 */
class PositionsCsv extends Csv
{
    protected static function header(): array
    {
        return ['fondo de inversión', 'código isin', 'participaciones', 'precio / participación', 'importe'];
    }

    /**
     * @return list<array{name: string, isin: string, units: string, price: string, value: int}>
     *
     * @throws InvalidArgumentException when the file is not an Indexa positions export.
     */
    public static function parse(string $contents): array
    {
        return array_map(function (array $row): array {
            [$name, $isin, $units, $price, $value] = $row['cells'];

            if (! preg_match('/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/', $isin)) {
                throw new InvalidArgumentException(sprintf('Line %d cannot be read.', $row['line']));
            }

            return [
                'name' => $name,
                'isin' => $isin,
                'units' => self::decimal($units),
                'price' => self::decimal($price),
                'value' => self::cents($value),
            ];
        }, self::rows($contents, 'positions'));
    }
}
