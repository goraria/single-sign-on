"use client";

import { useMemo } from "react";
import { Button } from "@gorth-com/primitive/custom/button";
import { Badge } from "@gorth-com/primitive/custom/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@gorth-com/primitive/custom/command";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import { Label } from "@gorth-com/primitive/default/label";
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
  label,
  children,
  id,
}: {
  label: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-24"
      />
    </div>
  );
}

export function MultiSelectField({
  label,
  placeholder,
  options,
  optionLabels,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  options: readonly string[];
  optionLabels?: Readonly<Record<string, string>>;
  value: string[];
  onChange: (value: string[]) => void;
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
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      <Popover>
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
          <Command>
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
    </div>
  );
}

export function UriTableField({
  title,
  description,
  values,
  required = false,
  onAdd,
  onChange,
  onRemove,
}: {
  title: string;
  description: string;
  values: string[];
  required?: boolean;
  onAdd: () => void;
  onChange: (index: number, value: string) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <Plus className="size-4" /> Add row
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">URL</TableHead>
              <TableHead className="w-20 pr-6 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {values.length ? (
              values.map((value, index) => (
                <TableRow key={`${title}-${index}`}>
                  <TableCell className="py-2 pl-6">
                    <Input
                      type="url"
                      value={value}
                      placeholder="https://example.com/auth/callback/gorth"
                      aria-label={`${title} row ${index + 1}`}
                      required={required}
                      onChange={(event) => onChange(index, event.target.value)}
                    />
                  </TableCell>
                  <TableCell className="pr-6 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={required && values.length === 1}
                      aria-label={`Remove ${title} row ${index + 1}`}
                      onClick={() => onRemove(index)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={2}
                  className="h-20 text-center text-muted-foreground"
                >
                  No URLs added. Use Add row to create one.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
