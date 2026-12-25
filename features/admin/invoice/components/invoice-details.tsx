import type { InvoiceFields } from "./invoice";
import * as React from "react";

import { format, parseISO } from "@gorth-com/primitive/cores/date-fns";
import { CalendarIcon, Hash } from "@gorth-com/primitive/cores/lucide";

import { Button } from "@gorth-com/primitive/custom/button";
import { Calendar } from "@gorth-com/primitive/custom/calendar";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/custom/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@gorth-com/primitive/custom/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@gorth-com/primitive/custom/popover";

import { invoiceDateFields as dateFields } from "@/utils/renderer";

export function InvoiceDetails({ form }: { form: InvoiceFields }) {
  return (
    <section className="flex flex-col gap-3">
      <FieldGroup className="grid gap-4">
        <Field className="gap-1">
          <FieldLabel htmlFor="reference-number">Reference Number</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="reference-number"
              value={form.state.values.referenceNumber}
              onChange={(e) =>
                form.setFieldValue("referenceNumber", e.target.value)
              }
            />
            <InputGroupAddon align="inline-end">
              <Hash />
            </InputGroupAddon>
          </InputGroup>
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          {dateFields.map((dateField) => (
            <form.Field
              key={dateField.name}

              name={dateField.name}
            >
              {(field) => (
                <Field className="gap-1">
                  <FieldLabel htmlFor={dateField.id}>
                    {dateField.label}
                  </FieldLabel>
                  <DatePicker
                    id={dateField.id}
                    value={field.state.value}
                    onChange={field.handleChange}
                  />
                </Field>
              )}
            </form.Field>
          ))}
        </div>
      </FieldGroup>
    </section>
  );
}

function DatePicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const date = parseDateValue(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            variant="outline"
            data-empty={!date}
            className="data-[empty=true]:text-muted-foreground w-full justify-between text-left font-normal"
          />
        }
      >
        {date ? format(date, "MM/dd/yyyy") : <span>Pick a date</span>}
        <CalendarIcon className="text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          className="w-full"
          mode="single"
          captionLayout="dropdown"
          selected={date}
          onSelect={(selectedDate) => {
            if (!selectedDate) return;

            onChange(format(selectedDate, "yyyy-MM-dd"));
            setOpen(false);
          }}
          defaultMonth={date}
        />
      </PopoverContent>
    </Popover>
  );
}

function parseDateValue(value: string) {
  const date = parseISO(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}
