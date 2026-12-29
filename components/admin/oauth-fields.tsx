"use client";

import { Modal } from "@/components/element/modal";
import { useId, useMemo } from "react";
import { Button } from "@gorth-com/primitive/base/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/base/card";
import { Separator } from "@gorth-com/primitive/base/separator";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@gorth-com/primitive/base/combobox";
import { StatusInput as Input } from "@gorth-com/primitive/base/input-status";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@gorth-com/primitive/base/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@gorth-com/primitive/base/table";
import { Textarea } from "@gorth-com/primitive/base/textarea";
import { Plus, Trash2 } from "@gorth-com/primitive/cores/lucide";

export function TextField({
  fieldErrors,
  label,
  children,
  id,
  help,
}: {
  fieldErrors?: Parameters<typeof FieldError>[0]["errors"];
  label: string;
  children: React.ReactNode;
  id?: string;
  help?: React.ReactNode;
}) {
  return (
    <Field data-invalid={Boolean(fieldErrors?.length)}>
      {help ? (
        <div className="flex items-center gap-2">
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {help}
        </div>
      ) : (
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
      )}
      {children}
      {Boolean(fieldErrors?.length) && <FieldError errors={fieldErrors} />}
    </Field>
  );
}

export function TextAreaField({
  fieldErrors,
  label,
  value,
  onChange,
  onBlur,
}: {
  fieldErrors?: Parameters<typeof FieldError>[0]["errors"];
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  const id = useId();
  return (
    <Field data-invalid={Boolean(fieldErrors?.length)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        value={value}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-24"
      />
      {Boolean(fieldErrors?.length) && <FieldError errors={fieldErrors} />}
    </Field>
  );
}

export function MultiSelectField({
  fieldErrors,
  label,
  placeholder,
  options,
  optionLabels,
  value,
  onChange,
  onBlur,
}: {
  fieldErrors?: Parameters<typeof FieldError>[0]["errors"];
  label: string;
  placeholder: string;
  options: readonly string[];
  optionLabels?: Readonly<Record<string, string>>;
  value: string[];
  onChange: (value: string[]) => void;
  onBlur?: () => void;
}) {
  const id = useId();
  const anchor = useComboboxAnchor();
  const allOptions = useMemo(
    () => Array.from(new Set([...options, ...value])),
    [options, value],
  );

  const invalid = Boolean(fieldErrors?.length);

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox
        multiple
        autoHighlight
        items={allOptions}
        value={value}
        onValueChange={onChange}
        itemToStringLabel={(option) => optionLabels?.[option] ?? option}
        onOpenChange={(open) => {
          if (!open) onBlur?.();
        }}
      >
        <ComboboxChips ref={anchor} className="w-full min-w-0 py-1">
          <ComboboxValue>
            {(values) => (
              <>
                {values.map((option: string) => (
                  <ComboboxChip
                    key={option}
                    className="h-auto max-w-full whitespace-normal wrap-anywhere"
                  >
                    {optionLabels?.[option] ?? option}
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput
                  id={id}
                  placeholder={values.length ? undefined : placeholder}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? `${id}-error` : undefined}
                  onBlur={onBlur}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>No options found.</ComboboxEmpty>
          <ComboboxList>
            {(option: string) => (
              <ComboboxItem key={option} value={option}>
                {optionLabels?.[option] ?? option}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {invalid ? <FieldError id={`${id}-error`} errors={fieldErrors} /> : null}
    </Field>
  );
}

export function UriTableField({
  fieldErrors,
  title,
  description,
  values,
  required = false,
  onAdd,
  onChange,
  onRemove,
  onBlur,
}: {
  fieldErrors?: Parameters<typeof FieldError>[0]["errors"];
  title: string;
  description: string;
  values: string[];
  required?: boolean;
  onAdd: () => void;
  onChange: (index: number, value: string) => void;
  onRemove: (index: number) => void;
  onBlur?: () => void;
}) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="py-6">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="h-14 pl-6">URL</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {values.length ? (
              values.map((value, index) => {
                const hasUri = Boolean(value.trim());
                const remove = () => onRemove(index);
                const trashButton = (
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="shrink-0"
                    disabled={hasUri && required && values.length === 1}
                    aria-label={`Remove ${title} row ${index + 1}`}
                    onClick={hasUri ? undefined : remove}
                  >
                    <Trash2 />
                  </Button>
                );
                return (
                  <TableRow key={`${title}-${index}`} className="h-14">
                    <TableCell className="px-6 py-2">
                      <div className="flex items-center gap-2">
                        <Input
                          type="url"
                          value={value}
                          aria-invalid={Boolean(fieldErrors?.length)}
                          onBlur={onBlur}
                          placeholder="https://example.com/auth/callback/gorth"
                          aria-label={`${title} row ${index + 1}`}
                          required={required}
                          onChange={(event) =>
                            onChange(index, event.target.value)
                          }
                        />
                        {hasUri ? (
                          <Modal
                            title="Delete URI?"
                            description={`Remove ${value} from ${title}. Save the form to apply the change.`}
                            variant="alert"
                            confirmLabel="Delete"
                            onConfirm={remove}
                            trigger={trashButton}
                          />
                        ) : (
                          trashButton
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell className="h-14 text-center text-muted-foreground">
                  No URLs added. Use Add row to create one.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {Boolean(fieldErrors?.length) && (
          <FieldError className="px-6 py-2" errors={fieldErrors} />
        )}
      </CardContent>
      <Separator />
      <CardFooter className="justify-end py-4">
        <Button type="button" onClick={onAdd}>
          <Plus data-icon="inline-start" /> Add row
        </Button>
      </CardFooter>
    </Card>
  );
}
