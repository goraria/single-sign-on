"use client";
import { Asterisk } from "@gorth-com/primitive/cores/lucide";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import type { z } from "@gorth-com/structure/cores/zod";
import { productSchema, productEditSchema } from "@/schemas/admin-product";
import type { Product } from "../data/data";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@gorth-com/primitive/custom/field";
import { Input } from "@gorth-com/primitive/custom/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import { Textarea } from "@gorth-com/primitive/custom/textarea";

import { categories, statuses } from "../data/data";
import { ProductImagesField } from "./product-images-field";

type ProductValues = z.input<typeof productSchema>;
export function useProductForm(
  product?: Product | null,
  products: Product[] = [],
  save?: (product: Product) => void,
) {
  const schema = save
    ? productEditSchema.refine(
        (value) =>
          !products.some(
            (p) =>
              p.id !== product?.id &&
              p.sku.toUpperCase() === value.sku.toUpperCase(),
          ),
        { path: ["sku"], message: "This SKU is already in use." },
      )
    : productSchema;
  const defaultValues: ProductValues = {
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    category: product?.category ?? "Clothing",
    status: product?.status ?? "Draft",
    price: product ? String(product.price) : "",
    stock: String(product?.stock ?? 0),
    description: "",
    images: [],
  };
  return useForm({
    defaultValues,
    validators: { onSubmit: schema, onBlur: schema },
    onSubmit: ({ value }) => {
      if (save)
        save({
          id: product?.id ?? crypto.randomUUID(),
          name: value.name.trim(),
          sku: value.sku.trim().toUpperCase(),
          category: value.category,
          status: value.status,
          price: Number(value.price),
          stock: Number(value.stock),
          sold: product?.sold ?? 0,
        });
    },
  });
}
export function ProductFields({
  form,
  editing = false,
}: {
  form: ReturnType<typeof useProductForm>;
  editing?: boolean;
}) {
  return (
    <>
      <form.Field name="name">
        {(field) => {
          const { isValid, isBlurred, errorMap } = field.state.meta;
          const invalid =
            !isValid && (isBlurred || errorMap.onSubmit !== undefined);
          return (
            <Field data-invalid={invalid}>
              <FieldLabel
                htmlFor={field.name}
                className="flex items-start gap-1.5"
              >
                Product name
                <Asterisk
                  aria-hidden="true"
                  className="size-2.5 text-destructive mt-0.5"
                />
              </FieldLabel>
              <Input
                id={field.name}
                required
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={invalid}
              />
              {invalid ? <FieldError errors={field.state.meta.errors} /> : null}
            </Field>
          );
        }}
      </form.Field>
      {editing ? null : (
        <>
          {" "}
          <form.Field name="description">
            {(field) => {
              const { isValid, isBlurred, errorMap } = field.state.meta;
              const invalid =
                !isValid && (isBlurred || errorMap.onSubmit !== undefined);
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel
                    htmlFor={field.name}
                    className="flex items-start gap-1.5"
                  >
                    Description
                    <Asterisk
                      aria-hidden="true"
                      className="size-2.5 text-destructive mt-0.5"
                    />
                  </FieldLabel>
                  <Textarea
                    id={field.name}
                    required
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={invalid}
                  />
                  {invalid ? (
                    <FieldError errors={field.state.meta.errors} />
                  ) : null}
                </Field>
              );
            }}
          </form.Field>
          <form.Field name="images">
            {(field) => {
              const { isValid, isBlurred, errorMap } = field.state.meta;
              const invalid =
                !isValid && (isBlurred || errorMap.onSubmit !== undefined);
              return (
                <ProductImagesField
                  files={field.state.value}
                  inputRef={null}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  error={
                    invalid ? field.state.meta.errors[0]?.message : undefined
                  }
                />
              );
            }}
          </form.Field>
        </>
      )}
      <form.Field name="sku">
        {(field) => {
          const { isValid, isBlurred, errorMap } = field.state.meta;
          const invalid =
            !isValid && (isBlurred || errorMap.onSubmit !== undefined);
          return (
            <Field data-invalid={invalid}>
              <FieldLabel
                htmlFor={field.name}
                className="flex items-start gap-1.5"
              >
                SKU
                <Asterisk
                  aria-hidden="true"
                  className="size-2.5 text-destructive mt-0.5"
                />
              </FieldLabel>
              <Input
                id={field.name}
                required
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={invalid}
              />
              {invalid ? <FieldError errors={field.state.meta.errors} /> : null}
            </Field>
          );
        }}
      </form.Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <form.Field name="category">
          {(field) => {
            const { isValid, isBlurred, errorMap } = field.state.meta;
            const invalid =
              !isValid && (isBlurred || errorMap.onSubmit !== undefined);
            return (
              <Field data-invalid={invalid}>
                <FieldLabel
                  htmlFor={field.name}
                  className="flex items-start gap-1.5"
                >
                  Category
                  <Asterisk
                    aria-hidden="true"
                    className="size-2.5 text-destructive mt-0.5"
                  />
                </FieldLabel>
                <Select
                  required
                  items={categories.map((value) => ({
                    value,
                    label: value,
                  }))}
                  value={field.state.value}
                  onValueChange={(v) => {
                    if (v) field.handleChange(v);
                  }}
                >
                  <SelectTrigger
                    id={field.name}
                    aria-invalid={invalid}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {categories.map((v) => (
                        <SelectItem key={v} value={v}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            );
          }}
        </form.Field>
        <form.Field name="status">
          {(field) => {
            const { isValid, isBlurred, errorMap } = field.state.meta;
            const invalid =
              !isValid && (isBlurred || errorMap.onSubmit !== undefined);
            return (
              <Field data-invalid={invalid}>
                <FieldLabel
                  htmlFor={field.name}
                  className="flex items-start gap-1.5"
                >
                  Status
                  <Asterisk
                    aria-hidden="true"
                    className="size-2.5 text-destructive mt-0.5"
                  />
                </FieldLabel>
                <Select
                  required
                  items={statuses.map((value) => ({
                    value,
                    label: value,
                  }))}
                  value={field.state.value}
                  onValueChange={(v) => {
                    if (v) field.handleChange(v);
                  }}
                >
                  <SelectTrigger
                    id={field.name}
                    aria-invalid={invalid}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {statuses.map((v) => (
                        <SelectItem key={v} value={v}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            );
          }}
        </form.Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <form.Field name="price">
          {(field) => {
            const { isValid, isBlurred, errorMap } = field.state.meta;
            const invalid =
              !isValid && (isBlurred || errorMap.onSubmit !== undefined);
            return (
              <Field data-invalid={invalid}>
                <FieldLabel
                  htmlFor={field.name}
                  className="flex items-start gap-1.5"
                >
                  Price (USD)
                  <Asterisk
                    aria-hidden="true"
                    className="size-2.5 text-destructive mt-0.5"
                  />
                </FieldLabel>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  id={field.name}
                  required
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={invalid}
                />
                {invalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : null}
              </Field>
            );
          }}
        </form.Field>
        <form.Field name="stock">
          {(field) => {
            const { isValid, isBlurred, errorMap } = field.state.meta;
            const invalid =
              !isValid && (isBlurred || errorMap.onSubmit !== undefined);
            return (
              <Field data-invalid={invalid}>
                <FieldLabel
                  htmlFor={field.name}
                  className="flex items-start gap-1.5"
                >
                  Stock quantity
                  <Asterisk
                    aria-hidden="true"
                    className="size-2.5 text-destructive mt-0.5"
                  />
                </FieldLabel>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  id={field.name}
                  required
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={invalid}
                />
                {invalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : null}
              </Field>
            );
          }}
        </form.Field>
      </div>
    </>
  );
}
