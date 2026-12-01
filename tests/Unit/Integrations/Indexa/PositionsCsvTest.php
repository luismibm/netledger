<?php

namespace Tests\Unit\Integrations\Indexa;

use App\Integrations\Indexa\PositionsCsv;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class PositionsCsvTest extends TestCase
{
    public const EXPORT = <<<'CSV'
"Fondo de inversión";"Código ISIN";Participaciones;"Precio / participación";Importe
"Vanguard US 500 Stock Index Euro - Institutional Plus";IE00BFPM9V94;17,41000;589,46130 €;10.262,52 €
"Vanguard Japan Stock Index Euro - Institutional Plus";IE00BFPM9P35;6,02000;316,01590 €;1.902,42 €

CSV;

    public function test_it_reads_an_indexa_positions_export()
    {
        $this->assertSame([
            [
                'name' => 'Vanguard US 500 Stock Index Euro - Institutional Plus',
                'isin' => 'IE00BFPM9V94',
                'units' => '17.41000',
                'price' => '589.46130',
                'value' => 1026252,
            ],
            [
                'name' => 'Vanguard Japan Stock Index Euro - Institutional Plus',
                'isin' => 'IE00BFPM9P35',
                'units' => '6.02000',
                'price' => '316.01590',
                'value' => 190242,
            ],
        ], PositionsCsv::parse(self::EXPORT));
    }

    public function test_it_ignores_a_byte_order_mark_and_windows_line_endings()
    {
        $positions = PositionsCsv::parse("\xEF\xBB\xBF".str_replace("\n", "\r\n", self::EXPORT));

        $this->assertCount(2, $positions);
    }

    public function test_it_rejects_a_file_with_another_header()
    {
        $this->expectException(InvalidArgumentException::class);

        PositionsCsv::parse("Fecha;Descripción;Importe\n2026-11-01;Café;-1,20 €");
    }

    public function test_it_rejects_a_row_without_a_valid_isin()
    {
        $this->expectException(InvalidArgumentException::class);

        PositionsCsv::parse(str_replace('IE00BFPM9V94', 'NOT-AN-ISIN', self::EXPORT));
    }

    public function test_it_rejects_a_header_without_positions()
    {
        $this->expectException(InvalidArgumentException::class);

        PositionsCsv::parse(strtok(self::EXPORT, "\n"));
    }
}
