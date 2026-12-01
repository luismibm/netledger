import type { Account } from '@/types';

/**
 * One slice of a holding, as a tree: a bank holds accounts, and later an
 * account (e.g. an Indexa portfolio) will hold instruments. Every node knows
 * its share of the grand total and of its parent, the two columns of the
 * "Patrimonio" sheet this mirrors.
 */
export type AllocationNode = {
    id: string;
    name: string;
    /** Minor units. Negative for debts, which never take a share. */
    value: number;
    /** Share of all assets (0–1); null for debts. */
    share: number | null;
    /** Share of the parent node (0–1); null at the top level and for debts. */
    parentShare: number | null;
    /** CSS colour of the top-level group this node belongs to. */
    color: string;
    /** Visual rank inside its group, 0 = largest; drives the tint. */
    rank: number;
    children: AllocationNode[];
};

export type Allocation = {
    currency: string;
    /** Sum of every positive balance: what the shares are measured against. */
    assets: number;
    /** Sum of every negative balance, as a negative number (0 if none). */
    debts: number;
    groups: AllocationNode[];
};

/** Distinct, calm group colours drawn from the mineral palette. */
export const ALLOCATION_COLORS = [
    'var(--color-chart-1)', // verdigris
    'var(--color-foreground)', // slate ink
    'var(--color-chart-3)', // copper
    'var(--color-chart-2)', // worn slate
    'var(--color-chart-4)', // patina
];

/**
 * Group one currency's accounts by bank and measure each piece twice:
 * against everything owned, and against its own bank.
 */
export function allocateByBank(
    accounts: Account[],
    currency: string,
): Allocation {
    const inCurrency = accounts.filter((a) => a.currency === currency);
    const balanceOf = (a: Account) => a.balance ?? 0;
    const assets = inCurrency.reduce(
        (sum, a) => sum + Math.max(balanceOf(a), 0),
        0,
    );
    const debts = inCurrency.reduce(
        (sum, a) => sum + Math.min(balanceOf(a), 0),
        0,
    );

    const byBank = new Map<string, Account[]>();

    for (const account of inCurrency) {
        byBank.set(account.bank.id, [
            ...(byBank.get(account.bank.id) ?? []),
            account,
        ]);
    }

    const groups = [...byBank.values()]
        .map((bankAccounts) => {
            const bank = bankAccounts[0].bank;
            const held = bankAccounts.reduce(
                (sum, a) => sum + Math.max(balanceOf(a), 0),
                0,
            );

            return { bank, accounts: bankAccounts, held };
        })
        .sort((a, b) => b.held - a.held)
        .map(
            ({ bank, accounts: bankAccounts, held }, index): AllocationNode => {
                const color =
                    ALLOCATION_COLORS[index % ALLOCATION_COLORS.length];
                const children = [...bankAccounts]
                    .sort((a, b) => balanceOf(b) - balanceOf(a))
                    .map((account, rank): AllocationNode => {
                        const value = balanceOf(account);
                        const owned = value > 0;

                        return {
                            id: account.id,
                            name: account.name,
                            value,
                            share: owned && assets > 0 ? value / assets : null,
                            parentShare:
                                owned && held > 0 ? value / held : null,
                            color,
                            rank,
                            children: [],
                        };
                    });

                return {
                    id: bank.id,
                    name: bank.name,
                    value: held,
                    share: assets > 0 ? held / assets : null,
                    parentShare: null,
                    color,
                    rank: 0,
                    children,
                };
            },
        );

    return { currency, assets, debts, groups };
}

/**
 * The tint of a node inside its group: the largest piece gets the full
 * colour, each smaller one steps lighter so siblings stay tellable apart.
 */
export function tint(rank: number): number {
    return Math.max(1 - rank * 0.28, 0.3);
}
