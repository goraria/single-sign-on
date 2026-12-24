"use client";

import { useId } from "react";
import { CalendarIcon } from "@gorth-com/primitive/cores/lucide";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Button } from "@gorth-com/primitive/custom/button";
import { Calendar } from "@gorth-com/primitive/default/calendar";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@gorth-com/primitive/default/popover";
import {
  auditDatesFormSchema,
  type AuditDateRange,
  type AuditDatesFormValues,
} from "@/schemas/audit-dates-form";
import { getAuditDateRangeLabel } from "@/utils/renderer";

export function AuditDatesForm({
  onApply,
  onReset,
}: {
  onApply: (value: AuditDateRange) => void;
  onReset: () => void;
}) {
  const id = useId();
  const defaultValues: AuditDatesFormValues = { range: undefined };
  const form = useForm({
    defaultValues,
    validators: { onSubmit: auditDatesFormSchema },
    onSubmit: ({ value }) => onApply(value.range ?? {}),
  });

  return (
    <form
      className="w-max max-w-full shrink-0 overflow-x-auto"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="grid auto-cols-max grid-flow-col items-start gap-4 w-max [container-type:normal]!">
        <form.Field name="range">
          {(field) => {
            const range = field.state.value;
            const invalid =
              (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid;
            const label = getAuditDateRangeLabel(range);

            return (
              <Field className="w-64 gap-1" data-invalid={invalid}>
                <FieldLabel htmlFor={id} className="sr-only">
                  Date range
                </FieldLabel>
                <Popover onOpenChange={(open) => {
                  if (!open) field.handleBlur();
                }}>
                  <PopoverTrigger
                    render={
                      <Button
                        id={id}
                        type="button"
                        variant="outline"
                        aria-label={`Date range: ${label}`}
                        aria-invalid={invalid}
                        className="justify-start font-normal"
                      >
                        <CalendarIcon data-icon="inline-start" />
                        <span className="truncate">{label}</span>
                      </Button>
                    }
                  />
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="range"
                      defaultMonth={range?.from}
                      selected={range && { from: range.from, to: range.to }}
                      onSelect={(selected) => {
                        field.handleChange(
                          selected?.from ? selected : undefined,
                        );
                      }}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        <Button type="submit">Apply dates</Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            form.reset();
            onReset();
          }}
        >
          Reset dates
        </Button>
      </FieldGroup>
    </form>
  );
}
