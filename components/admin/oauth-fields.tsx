"use client";

import { Modal } from "@/components/element/modal";
import { useId, useMemo } from "react";
import { Button } from "@gorth-com/primitive/custom/button";
import { Badge } from "@gorth-com/primitive/custom/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card";
import { Separator } from "@gorth-com/primitive/default/separator";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@gorth-com/primitive/custom/command";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@gorth-com/primitive/default/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@gorth-com/primitive/default/table";
import { Textarea } from "@gorth-com/primitive/default/textarea";
import {
  Check,
  ChevronDown,
  Plus,
  Trash2,
  X,
} from "@gorth-com/primitive/cores/lucide";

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
  const allOptions = useMemo(
    () => Array.from(new Set([...options, ...value])),
    [options, value],
  );

  function toggle(option: string) {
    onChange(
      value.includes(option)
        ? value.filter((item) => item !== option)
        : [...value, option],
    );
  }

  return (
    <Field data-invalid={Boolean(fieldErrors?.length)}>
      <FieldLabel>{label}</FieldLabel>
      <Popover onOpenChange={(open) => {
        if (!open) onBlur?.();
      }}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-10 w-full justify-between px-2 py-1.5 font-normal"
            />
          }
        >
          <span className="flex min-w-0 flex-1 flex-wrap gap-1">
            {value.length ? (
              value.map((item) => (
                <Badge key={item} variant="secondary" className="gap-1">
                  {optionLabels?.[item] ?? item}
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`Remove ${optionLabels?.[item] ?? item}`}
                    className="cursor-pointer hover:text-destructive"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      toggle(item);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        toggle(item);
                      }
                    }}
                  >
                    <X className="size-3" />
                  </span>
                </Badge>
              ))
            ) : (
              <span className="px-1 text-muted-foreground">{placeholder}</span>
            )}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--anchor-width) p-0">
          <Command className="p-0">
            <CommandInput placeholder={`Search ${label.toLowerCase()}...`} />
            <CommandList>
              <CommandEmpty>No options found.</CommandEmpty>
              <CommandGroup>
                {allOptions.map((option) => {
                  const selected = value.includes(option);
                  return (
                    <CommandItem
                      key={option}
                      value={optionLabels?.[option] ?? option}
                      showCheck={false}
                      onSelect={() => toggle(option)}
                    >
                      <span
                        className={`flex size-4 items-center justify-center rounded-sm border ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input"
                        }`}
                      >
                        {selected ? <Check className="size-3" /> : null}
                      </span>
                      {optionLabels?.[option] ?? option}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {Boolean(fieldErrors?.length) && <FieldError errors={fieldErrors} />}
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
