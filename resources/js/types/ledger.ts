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

export type DashboardSummary = {
    currency: string;
    balance: number;
    income: number;
    expenses: number;
};
