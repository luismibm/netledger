export type Bank = {
    id: string;
    name: string;
    country: string | null;
    bic: string | null;
    accounts_count: number;
};

export type Account = {
    id: string;
    bank_id: string;
    bank: Pick<Bank, 'id' | 'name'>;
    name: string;
    currency: string;
    iban: string | null;
    balance: number | null;
};

export type AccountOption = Pick<Account, 'id' | 'name' | 'currency'> & {
    bank: Pick<Bank, 'id' | 'name'>;
};

export type Transaction = {
    id: string;
    /** Set when the transaction fulfils a due date of a recurrence. */
    recurrence_id?: string | null;
    /** Shared by both legs of a transfer between the user's own accounts. */
    transfer_id?: string | null;
    category?: Category | null;
    account: Pick<Account, 'id' | 'name' | 'currency'>;
    amount: number;
    date: string;
    description: string;
};

export type Paginated<T> = {
    data: T[];
    from: number | null;
    to: number | null;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type Position = {
    id: string;
    name: string;
    isin: string;
    /** Decimal string with the broker's precision, e.g. `17.410000`. */
    units: string;
    /** Decimal string in currency units, e.g. `589.461300`. */
    price: string;
    /** Minor units. */
    value: number;
    /** What went into the fund, minor units: the sum of its lots, or entered by hand. */
    cost: number | null;
    /** Purchase lots, oldest first. */
    lots: Lot[];
};

export type Lot = {
    id: string;
    /** `YYYY-MM-DD` */
    date: string;
    units: string;
    /** Minor units. */
    cost: number;
    /** Today's value of the lot's units, minor units. */
    value: number;
};

export type Investment = {
    id: string;
    name: string;
    currency: string;
    bank: Pick<Bank, 'id' | 'name'>;
    /** Market value: the sum of its positions. */
    value: number;
    /** Book balance: what the ledger moved into the account. */
    contributed: number;
    /** `YYYY-MM-DD` of the latest snapshot. */
    as_of: string | null;
    positions: Position[];
    /** Daily value history, oldest first; empty when none was imported. */
    history: Valuation[];
};

export type Valuation = {
    /** `YYYY-MM-DD` */
    date: string;
    /** Minor units. */
    value: number;
    /** Net contributions to date, minor units. */
    contributed: number;
    /** Gain to date as the broker reports it, minor units. */
    gain: number;
    /** Time-weighted performance, base 100. Decimal string. */
    index: string;
};

export type MonthlyFlow = {
    /** `YYYY-MM` */
    month: string;
    income: number;
    expenses: number;
};

export type DashboardSummary = {
    currency: string;
    balance: number;
    income: number;
    expenses: number;
    income_count: number;
    expenses_count: number;
    /** The last twelve months, oldest first; the last one is the current month. */
    months: MonthlyFlow[];
};

export type LedgerEntry = Transaction & {
    /** Balance of the transaction's currency right after it. */
    balance_after: number;
};

export type RecurrenceKind = 'income' | 'subscription' | 'bill' | 'transfer';
export type Cadence = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

/** The plan: money that moves again and again. */
export type Recurrence = {
    id: string;
    account_id: string;
    account: Pick<Account, 'id' | 'name' | 'currency'>;
    /** Destination of a transfer. */
    to_account_id: string | null;
    category: Category | null;
    to_account: Pick<Account, 'id' | 'name' | 'currency'> | null;
    kind: RecurrenceKind;
    description: string;
    /** Positive minor units; the kind gives the sign. */
    amount: number;
    cadence: Cadence;
    starts_on: string;
    ends_on: string | null;
    /** Average cost per month, minor units. */
    per_month: number;
};

/** One due date of a recurrence, computed by the server. */
export type Occurrence = {
    recurrence_id: string;
    kind: RecurrenceKind;
    description: string;
    account: Pick<Account, 'id' | 'name' | 'currency'>;
    due_on: string;
    /** Signed minor units the plan expects. */
    expected: number;
    /** Signed minor units it counts for: the real amount once paid. */
    amount: number;
    status: 'paid' | 'skipped' | 'overdue' | 'due' | 'upcoming';
    transaction_id: string | null;
};

/** One currency's month, measured against what is expected. */
export type MonthSummary = {
    currency: string;
    income_expected: number;
    income_received: number;
    commitments: number;
    commitments_paid: number;
    spent: number;
    /** Signed: where the month ends if every plan comes true. */
    projected: number;
};

/** A user's own label for money. Data, not a fixed list. */
export type Category = {
    id: string;
    name: string;
    color: string | null;
};

/** What a month spent in one category (null: uncategorised), per currency. */
export type CategorySpending = {
    currency: string;
    category_id: string | null;
    name: string | null;
    color: string | null;
    spent: number;
};
