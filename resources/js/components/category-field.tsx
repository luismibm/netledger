import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Category } from '@/types';

/**
 * Pick one of the user's categories or type a new one; a new name creates the
 * category on save. Categories are the user's own data, never a fixed list.
 */
export function CategoryField({
    categories,
    defaultValue,
    error,
}: {
    categories: Category[];
    defaultValue?: string | null;
    error?: string;
}) {
    const listId = useId();

    return (
        <div className="grid gap-2">
            <Label htmlFor={`${listId}-input`}>Category (optional)</Label>
            <Input
                id={`${listId}-input`}
                name="category"
                list={listId}
                defaultValue={defaultValue ?? ''}
                placeholder="e.g. Supermercado"
                autoComplete="off"
            />
            <datalist id={listId}>
                {categories.map((category) => (
                    <option key={category.id} value={category.name} />
                ))}
            </datalist>
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    );
}
