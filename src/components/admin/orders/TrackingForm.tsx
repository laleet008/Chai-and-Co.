'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { COURIERS } from '@/lib/admin/constants';
import { TextInput, Select } from '@/components/admin/ui';
import { useAdminData } from '@/store/admin/data';
import { toast } from '@/store/admin/toast';

const schema = z.object({
  courier: z.string().min(1, 'Choose a courier'),
  trackingNumber: z
    .string()
    .trim()
    .min(4, 'Tracking numbers are at least 4 characters')
    .max(40, 'Tracking numbers are at most 40 characters')
});

type TrackingValues = z.infer<typeof schema>;

/** Courier + tracking-number form. Persists via `setOrderTracking`. */
export function TrackingForm({
  orderId,
  defaultCourier,
  defaultTracking,
  disabled,
  onSaved
}: {
  orderId: string;
  defaultCourier?: string;
  defaultTracking?: string;
  disabled?: boolean;
  onSaved?: () => void;
}) {
  const setOrderTracking = useAdminData((s) => s.setOrderTracking);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty }
  } = useForm<TrackingValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      courier: defaultCourier ?? '',
      trackingNumber: defaultTracking ?? ''
    }
  });

  function onSubmit(values: TrackingValues) {
    if (disabled) return;
    setOrderTracking(orderId, values.trackingNumber.trim(), values.courier);
    reset(values);
    toast.success('Tracking saved', `${values.courier} · ${values.trackingNumber}`);
    onSaved?.();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
      <Select label="Courier" error={errors.courier?.message} disabled={disabled} {...register('courier')}>
        <option value="">Select a courier…</option>
        {COURIERS.map((courier) => (
          <option key={courier} value={courier}>
            {courier}
          </option>
        ))}
      </Select>
      <TextInput
        label="Tracking number"
        placeholder="e.g. NCC-88412037"
        error={errors.trackingNumber?.message}
        disabled={disabled}
        {...register('trackingNumber')}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-ink/45">
          {defaultTracking
            ? 'Updating will replace the existing tracking reference.'
            : 'Saved on the order and shown to the customer.'}
        </p>
        <button
          type="submit"
          disabled={disabled || isSubmitting || !isDirty}
          className="inline-flex h-9 items-center rounded-md bg-ink px-4 text-[12.5px] font-medium text-paper transition-colors hover:bg-night disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting ? 'Saving…' : 'Save tracking'}
        </button>
      </div>
    </form>
  );
}
