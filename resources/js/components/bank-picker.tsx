import { Check, Plus } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import BankController from '@/actions/App/Http/Controllers/BankController';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Bank } from '@/types';

type Match = Pick<Bank, 'id' | 'name' | 'country'>;
type Choice = { id: string | null; name: string };

/**
 * Pick a bank from the shared catalog by typing part of its name ("san" finds
 * Santander), or add it to the catalog when nobody has yet. Posts `bank_id`
 * for an existing bank or `bank_name` for a new one.
 */
export function BankPicker({
    id,
    defaultBank,
}: {
    id?: string;
    defaultBank?: Pick<Bank, 'id' | 'name'>;
}) {
    const listId = useId();
    const [query, setQuery] = useState(defaultBank?.name ?? '');
    const [choice, setChoice] = useState<Choice | null>(defaultBank ?? null);
    const [matches, setMatches] = useState<Match[]>([]);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const blurTimer = useRef<number | undefined>(undefined);

    const term = query.trim();

    useEffect(() => {
        if (!open || term === '') {
            setMatches([]);

            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            fetch(BankController.search.url({ query: { q: term } }), {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            })
                .then((response) => (response.ok ? response.json() : []))
                .then((banks: Match[]) => {
                    setMatches(banks);
                    setActive(0);
                })
                .catch(() => {});
        }, 120);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [term, open]);

    // Offer to add only once nothing in the catalog starts with what was typed, so
    // "san" leads to Santander instead of a new bank called "san".
    const covered = matches.some((m) =>
        m.name.toLowerCase().startsWith(term.toLowerCase()),
    );
    const options: Choice[] = [
        ...matches.map((m) => ({ id: m.id, name: m.name })),
        ...(term !== '' && !covered ? [{ id: null, name: term }] : []),
    ];

    const pick = (option: Choice) => {
        setChoice(option);
        setQuery(option.name);
        setOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, options.length - 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
        } else if (event.key === 'Enter' && open && options[active]) {
            event.preventDefault();
            pick(options[active]);
        } else if (event.key === 'Escape') {
            setOpen(false);
        }
    };

    return (
        <div className="relative">
            <input type="hidden" name="bank_id" value={choice?.id ?? ''} />
            <input
                type="hidden"
                name="bank_name"
                value={choice && !choice.id ? choice.name : ''}
            />

            <Input
                id={id}
                role="combobox"
                aria-expanded={open && options.length > 0}
                aria-controls={listId}
                aria-autocomplete="list"
                autoComplete="off"
                placeholder="Search or add a bank, e.g. Santander"
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setChoice(null);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => {
                    blurTimer.current = window.setTimeout(
                        () => setOpen(false),
                        120,
                    );
                }}
                onKeyDown={onKeyDown}
            />

            {open && options.length > 0 && (
                <ul
                    id={listId}
                    role="listbox"
                    className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-md border bg-popover p-1 text-[13px] shadow-md"
                    onMouseDown={() => window.clearTimeout(blurTimer.current)}
                >
                    {options.map((option, index) => (
                        <li
                            key={option.id ?? `new-${option.name}`}
                            role="option"
                            aria-selected={index === active}
                            onMouseEnter={() => setActive(index)}
                            onMouseDown={(event) => {
                                event.preventDefault();
                                pick(option);
                            }}
                            className={cn(
                                'flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5',
                                index === active && 'bg-accent',
                            )}
                        >
                            {option.id ? (
                                <>
                                    <span className="flex-1 truncate">
                                        <Highlight
                                            text={option.name}
                                            term={term}
                                        />
                                    </span>
                                    {choice?.id === option.id && (
                                        <Check className="size-3.5 text-positive" />
                                    )}
                                </>
                            ) : (
                                <>
                                    <Plus className="size-3.5 text-muted-foreground" />
                                    <span className="flex-1 truncate">
                                        Add “{option.name}” to the catalog
                                    </span>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {choice && !choice.id && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                    “{choice.name}” will be added to the shared catalog, so
                    everyone can pick it.
                </p>
            )}
        </div>
    );
}

/** The bank name with the typed part in bold. */
function Highlight({ text, term }: { text: string; term: string }) {
    const at = text.toLowerCase().indexOf(term.toLowerCase());

    if (term === '' || at === -1) {
        return <>{text}</>;
    }

    return (
        <>
            {text.slice(0, at)}
            <span className="font-semibold">
                {text.slice(at, at + term.length)}
            </span>
            {text.slice(at + term.length)}
        </>
    );
}
