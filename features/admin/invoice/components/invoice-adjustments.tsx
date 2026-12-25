import type { InvoiceFields } from "./invoice";

import { Field, FieldLabel } from "@gorth-com/primitive/custom/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@gorth-com/primitive/custom/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";

import { invoiceTaxOptions } from "./data";

export function InvoiceAdjustments({ form }: { form: InvoiceFields }) {
  const discountType = form.state.values.discountType;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-medium tracking-tight">Adjustments</h2>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <form.Field name="taxId">
          {(field) => (
            <Field className="gap-1">
              <FieldLabel>Tax</FieldLabel>
              <Select
                value={field.state.value}
                onValueChange={(v) => {
                  if (v !== null) field.handleChange(v);
                }}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue placeholder="Select tax" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {invoiceTaxOptions.map((taxOption) => (
                      <SelectItem key={taxOption.id} value={taxOption.id}>
                        {taxOption.name} ({taxOption.rate}%)
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          )}
        </form.Field>

        <div className="grid grid-cols-[1fr_112px] gap-4">
          <form.Field name="discountType">
            {(field) => (
              <Field className="gap-1">
                <FieldLabel>Discount</FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(v) => {
                    if (v !== null) field.handleChange(v);
                  }}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Discount type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="fixed">Fixed amount</SelectItem>
                      <SelectItem value="percent">Percent</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
          <Field className="gap-1">
            <FieldLabel className="text-xs opacity-0">Value</FieldLabel>
            <InputGroup>
              <InputGroupInput
                type="number"
                step="0.01"
                aria-label="Discount value"
                value={form.state.values.discountValue}
                onChange={(e) =>
                  form.setFieldValue("discountValue", Number(e.target.value))
                }
              />
              <InputGroupAddon align="inline-end">
                {discountType === "fixed" ? "$" : "%"}
              </InputGroupAddon>
            </InputGroup>
          </Field>
        </div>
      </div>
    </section>
  );
}
