/**
 * The ledger's table cells, shared so every table in the app has the same
 * rhythm: 28px mono uppercase headers, 32px rows, 10px side padding.
 * `cn()` merges them, so a column can still override alignment or width.
 */
export const headCell =
    'h-7 px-2.5 text-left font-mono text-[11px] font-normal tracking-[0.06em] text-muted-foreground uppercase';

export const cell = 'h-8 px-2.5 whitespace-nowrap';
