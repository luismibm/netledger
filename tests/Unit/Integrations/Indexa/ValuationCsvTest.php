<?php

namespace Tests\Unit\Integrations\Indexa;

use App\Integrations\Indexa\PositionsCsv;
use App\Integrations\Indexa\ValuationCsv;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class ValuationCsvTest extends TestCase
{
    public const EXPORT = <<<'CSV'
Fecha;"EN EUROS (€)";"EN PORCENTAJE (%)";"Evolución de la cartera (base 100)";"Rentabilidad (€)";"Aportaciones netas del día (€)";"Aportaciones netas acumuladas (€)";"Retenciones del día (€)";"Retenciones acumuladas (€)"
2026-11-30;23.381,97 €;+32,65 %;132,65;1.990,11 €;0,00 €;21.392,05 €;0,00 €;0,19 €
2026-11-24;23.060,60 €;+30,82 %;130,82;1.668,74 €;1.000,00 €;21.392,05 €;0,00 €;0,19 €
2026-11-23;21.326,74 €;+26,47 %;126,47;934,88 €;0,00 €;20.392,05 €;0,00 €;0,19 €
2024-02-02;0,00 €;0,00 %;0,00;0,00 €;0,00 €;0,00 €;0,00 €;0,00 €
2024-02-01;0,00 €;0,00 %;0,00;0,00 €;0,00 €;0,00 €;0,00 €;0,00 €

CSV;

    public function test_it_reads_the_history_oldest_first_without_the_empty_start()
    {
        $rows = ValuationCsv::parse(self::EXPORT);

        $this->assertCount(3, $rows);
        $this->assertSame('2026-11-23', $rows[0]['date']);
        $this->assertSame([
            'date' => '2026-11-24',
            'value' => 2306060,
            'contributed' => 2139205,
            'gain' => 166874,
            'index' => '130.82',
            'contribution' => 100000,
        ], $rows[1]);
    }

    public function test_it_tells_both_exports_apart()
    {
        $this->assertTrue(ValuationCsv::matches(self::EXPORT));
        $this->assertFalse(ValuationCsv::matches(PositionsCsvTest::EXPORT));
        $this->assertFalse(PositionsCsv::matches(self::EXPORT));
    }

    public function test_it_rejects_a_row_with_a_bad_date()
    {
        $this->expectException(InvalidArgumentException::class);

        ValuationCsv::parse(str_replace('2026-11-24', '24/11/2026', self::EXPORT));
    }
}
