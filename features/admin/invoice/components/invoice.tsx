"use client";

import { useForm, useStore } from "@gorth-com/primitive/cores/tanstack/form";

import { defaultInvoiceValues } from "./data";
import { InvoiceForm } from "./invoice-form";
import { InvoicePreview } from "./invoice-preview";

function useInvoiceForm() {
  return useForm({
    defaultValues: defaultInvoiceValues,
  });
}
export type InvoiceFields = ReturnType<typeof useInvoiceForm>;
export function Invoice() {
  const form = useInvoiceForm();
  const invoice = useStore(form.store, (state) => state.values);

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <InvoiceForm form={form} />
      <InvoicePreview invoice={invoice} />
    </div>
  );
}
