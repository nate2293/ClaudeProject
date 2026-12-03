import { type SharedData } from '@/types';
import { useForm, usePage } from '@inertiajs/react';
import { FormEventHandler, useRef, useState } from 'react';

// Components...
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import HeadingSmall from '@/components/heading-small';

import { SpringModal, springModalButtons } from '@/components/ui/spring-modal';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

export default function DeleteUser() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    // Google-only customers have no password, so they confirm by typing their email instead.
    const { hasPassword } = usePage<SharedData>().props.auth;
    const { data, setData, delete: destroy, processing, reset, errors, clearErrors, transform } = useForm({ password: '', email: '' });
    transform((form) => (hasPassword ? { password: form.password } : { email: form.email }));

    const deleteUser: FormEventHandler = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                closeModal();
            },
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        clearErrors();
        reset();
    };

    return (
        <div className="space-y-6">
            <HeadingSmall title="Delete account" description="Delete your account and all of its resources" />
            <div className="space-y-4 rounded-lg border border-red-100 bg-red-50 p-4 dark:border-red-200/10 dark:bg-red-700/10">
                <div className="relative space-y-0.5 text-red-600 dark:text-red-100">
                    <p className="font-medium">Warning</p>
                    <p className="text-sm">Please proceed with caution, this cannot be undone.</p>
                </div>

                <SpringModal
                    open={open}
                    onOpenChange={(next) => {
                        setOpen(next);
                        if (!next) closeModal();
                    }}
                    trigger={<Button variant="destructive">Delete account</Button>}
                    tone="brand"
                    icon={AlertCircle}
                    title="Delete your account?"
                    description={
                        <>
                            Your account, order history, addresses and saved items will be deleted for good. Enter your{' '}
                            {hasPassword ? 'password' : 'email address'} to confirm.
                        </>
                    }
                >
                    <form className="space-y-6" onSubmit={deleteUser}>
                        <div className="grid gap-2">
                            <Label htmlFor="delete-confirmation" className="sr-only">
                                {hasPassword ? 'Password' : 'Email address'}
                            </Label>
                            <Input
                                id="delete-confirmation"
                                ref={passwordInput}
                                autoFocus
                                {...(hasPassword
                                    ? {
                                          type: 'password',
                                          name: 'password',
                                          value: data.password,
                                          autoComplete: 'current-password',
                                          placeholder: 'Password',
                                      }
                                    : { type: 'email', name: 'email', value: data.email, autoComplete: 'off', placeholder: 'Your email address' })}
                                onChange={(e) => setData(hasPassword ? 'password' : 'email', e.target.value)}
                                className="text-brand-foreground placeholder:text-brand-foreground/60 h-11 border-white/40 bg-white/10 focus-visible:border-white focus-visible:ring-white/40"
                            />
                            {(errors.password ?? errors.email) && (
                                <p className="text-brand-foreground text-sm font-medium" role="alert">
                                    {errors.password ?? errors.email}
                                </p>
                            )}
                        </div>

                        <div className="flex gap-2">
                            <button type="button" onClick={() => setOpen(false)} className={springModalButtons.back}>
                                Keep my account
                            </button>
                            <button type="submit" disabled={processing} className={cn(springModalButtons.primary, 'text-brand')}>
                                Delete for good
                            </button>
                        </div>
                    </form>
                </SpringModal>
            </div>
        </div>
    );
}
