import type { InvoiceFields } from "./invoice";
import { Separator } from "@gorth-com/primitive/custom/separator";
import { Tabs, TabsList, TabsTrigger } from "@gorth-com/primitive/custom/tabs";

import { ClientSelector } from "./client-selector";
import { InvoiceAdjustments } from "./invoice-adjustments";
import { InvoiceDetails } from "./invoice-details";
import { InvoiceItems } from "./invoice-items";

export function InvoiceForm({ form }: { form: InvoiceFields }) {
  return (
    <div className="bg-card flex flex-col gap-4 rounded-xl border p-4">
      <Tabs defaultValue="invoice">
        <TabsList className="w-full">
          <TabsTrigger value="invoice">Invoice</TabsTrigger>
          <TabsTrigger value="payment">Payment</TabsTrigger>
          <TabsTrigger value="business">Business</TabsTrigger>
        </TabsList>
      </Tabs>

      <InvoiceDetails form={form} />

      <Separator />

      <ClientSelector form={form} />

      <Separator />

      <InvoiceItems form={form} />

      <Separator />

      <InvoiceAdjustments form={form} />
    </div>
  );
}
