import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AccountLayout, { AccountPanel } from '@/layouts/account-layout';
import { router, useForm } from '@inertiajs/react';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';

export interface Address {
    id: number;
    name: string;
    line1: string;
    line2: string | null;
    city: string;
    county: string | null;
    postcode: string;
    country: string;
    phone: string | null;
    isDefault: boolean;
}

type Fields = Omit<Address, 'id' | 'isDefault'> & { is_default: boolean };

const blank: Fields = { name: '', line1: '', line2: '', city: '', county: '', postcode: '', country: 'GB', phone: '', is_default: false };

function toFields(address: Address): Fields {
    return {
        name: address.name,
        line1: address.line1,
        line2: address.line2 ?? '',
        city: address.city,
        county: address.county ?? '',
        postcode: address.postcode,
        country: address.country,
        phone: address.phone ?? '',
        is_default: address.isDefault,
    };
}

/** Add or edit one address. */
function AddressForm({ address, onDone }: { address?: Address; onDone: () => void }) {
    const { data, setData, post, put, processing, errors } = useForm<Fields>(address ? toFields(address) : blank);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (address) put(route('account.addresses.update', address.id), options);
        else post(route('account.addresses.store'), options);
    };

    const field = (
        key: keyof Omit<Fields, 'is_default' | 'country'>,
        label: string,
        props: Partial<React.InputHTMLAttributes<HTMLInputElement>> = {},
    ) => (
        <div className="grid gap-1.5">
            <Label htmlFor={`address-${key}`}>{label}</Label>
            <Input
                id={`address-${key}`}
                value={data[key] ?? ''}
                onChange={(event) => setData(key, event.target.value)}
                aria-invalid={!!errors[key]}
                {...props}
            />
            <InputError message={errors[key]} />
        </div>
    );

    return (
        <form onSubmit={submit} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <div className="sm:col-span-2">{field('name', 'Full name', { autoComplete: 'name', required: true })}</div>
            <div className="sm:col-span-2">{field('line1', 'Address line 1', { autoComplete: 'address-line1', required: true })}</div>
            <div className="sm:col-span-2">{field('line2', 'Address line 2 (optional)', { autoComplete: 'address-line2' })}</div>
            {field('city', 'Town or city', { autoComplete: 'address-level2', required: true })}
            {field('county', 'County (optional)', { autoComplete: 'address-level1' })}
            {field('postcode', 'Postcode', { autoComplete: 'postal-code', required: true, className: 'uppercase' })}
            {field('phone', 'Phone (optional, for the courier)', { autoComplete: 'tel', type: 'tel' })}
            <p className="text-muted-foreground text-sm sm:col-span-2">We deliver to the UK only.</p>
            <div className="flex items-center gap-2 text-sm sm:col-span-2">
                <Checkbox
                    id={`address-default-${address?.id ?? 'new'}`}
                    checked={data.is_default}
                    onCheckedChange={(checked) => setData('is_default', checked === true)}
                />
                <label htmlFor={`address-default-${address?.id ?? 'new'}`}>Use as my default delivery address</label>
            </div>
            <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" loading={processing}>
                    {address ? 'Save changes' : 'Save address'}
                </Button>
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}

/** The address book: the default is pre-filled on the payment page at checkout. */
export default function Addresses({ addresses, canAdd }: { addresses: Address[]; canAdd: boolean }) {
    const [editing, setEditing] = useState<number | 'new' | null>(addresses.length === 0 ? 'new' : null);
    const options = { preserveScroll: true };

    return (
        <AccountLayout title="Addresses">
            <AccountPanel>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                        <MapPin className="size-6" strokeWidth={1.5} aria-hidden />
                        <div>
                            <h2 className="font-display text-xl sm:text-2xl">Addresses</h2>
                            <p className="text-muted-foreground text-sm">Your default address is filled in for you at checkout.</p>
                        </div>
                    </div>
                    {canAdd && editing !== 'new' && (
                        <Button variant="outline" onClick={() => setEditing('new')}>
                            <Plus aria-hidden />
                            Add an address
                        </Button>
                    )}
                </div>

                {editing === 'new' && (
                    <div className="border-b">
                        <h3 className="px-5 pt-5 text-sm font-medium sm:px-6">New address</h3>
                        <AddressForm onDone={() => setEditing(null)} />
                    </div>
                )}

                {addresses.length === 0 && editing !== 'new' && (
                    <p className="text-muted-foreground p-6 text-sm">You haven’t saved any addresses yet.</p>
                )}

                <ul className="divide-y">
                    {addresses.map((address) => (
                        <li key={address.id}>
                            {editing === address.id ? (
                                <AddressForm address={address} onDone={() => setEditing(null)} />
                            ) : (
                                <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
                                    <address className="text-sm leading-relaxed not-italic">
                                        <span className="flex items-center gap-2 font-medium">
                                            {address.name}
                                            {address.isDefault && (
                                                <span className="bg-primary text-primary-foreground rounded-pill px-2 py-0.5 text-xs font-medium">
                                                    Default
                                                </span>
                                            )}
                                        </span>
                                        {[address.line1, address.line2, address.city, address.county, address.postcode].filter(Boolean).join(', ')}
                                        {address.phone && <span className="text-muted-foreground block">{address.phone}</span>}
                                    </address>
                                    <div className="flex flex-wrap gap-1">
                                        {!address.isDefault && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => router.post(route('account.addresses.default', address.id), {}, options)}
                                            >
                                                <Star aria-hidden />
                                                Make default
                                            </Button>
                                        )}
                                        <Button variant="ghost" size="sm" onClick={() => setEditing(address.id)} aria-label={`Edit ${address.line1}`}>
                                            <Pencil aria-hidden />
                                            Edit
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-destructive hover:text-destructive"
                                            onClick={() => {
                                                if (confirm(`Delete the address at ${address.line1}?`))
                                                    router.delete(route('account.addresses.destroy', address.id), options);
                                            }}
                                            aria-label={`Delete ${address.line1}`}
                                        >
                                            <Trash2 aria-hidden />
                                            Delete
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </AccountPanel>
        </AccountLayout>
    );
}
