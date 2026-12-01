<?php

namespace App\Integrations\Indexa;

use DateTimeImmutable;
use InvalidArgumentException;

/**
 * Reads the value history export of Indexa Capital ("Valor_<account>_<date>.csv"), one row per day:
 *
 *     Fecha;"EN EUROS (€)";"EN PORCENTAJE (%)";"Evolución de la cartera (base 100)";"Rentabilidad (€)";
 *     "Aportaciones netas del día (€)";"Aportaciones netas acumuladas (€)";"Retenciones del día (€)";"Retenciones acumuladas (€)"
 *     2026-11-30;23.381,97 €;+32,65 %;132,65;1.990,11 €;0,00 €;21.392,05 €;0,00 €;0,19 €
 */
class ValuationCsv extends Csv
{
    protected static function header(): array
    {
        return [
            'fecha', 'en euros (€)', 'en porcentaje (%)', 'evolución de la cartera (base 100)', 'rentabilidad (€)',
            'aportaciones netas del día (€)', 'aportaciones netas acumuladas (€)', 'retenciones del día (€)', 'retenciones acumuladas (€)',
        ];
    }

    /**
     * Rows oldest first. `contribution` is that day's net contribution, the rest are running totals.
     *
     * @return list<array{date: string, value: int, contributed: int, gain: int, index: string, contribution: int}>
     *
     * @throws InvalidArgumentException when the file is not an Indexa value history export.
     */
    public static function parse(string $contents): array
    {
        $rows = array_map(function (array $row): array {
            $cells = $row['cells'];
            $date = DateTimeImmutable::createFromFormat('!Y-m-d', $cells[0]);

            if ($date === false || $date->format('Y-m-d') !== $cells[0]) {
                throw new InvalidArgumentException(sprintf('Line %d has no valid date.', $row['line']));
            }

            return [
                'date' => $cells[0],
                'value' => self::cents($cells[1]),
                'contributed' => self::cents($cells[6]),
                'gain' => self::cents($cells[4]),
                'index' => self::decimal($cells[3]),
                'contribution' => self::cents($cells[5]),
            ];
        }, self::rows($contents, 'value history'));

        usort($rows, fn (array $a, array $b) => strcmp($a['date'], $b['date']));

        // The export starts the day the account was opened, before any money went in.
        while ($rows !== [] && $rows[0]['value'] === 0 && $rows[0]['contributed'] === 0) {
            array_shift($rows);
        }

        if ($rows === []) {
            throw new InvalidArgumentException('The file has no value history.');
        }

        return $rows;
    }
}
