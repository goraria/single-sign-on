"use client";

import { Button } from "@gorth-com/primitive/custom/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@gorth-com/primitive/custom/dialog";
import { FieldGroup } from "@gorth-com/primitive/custom/field";
import { ProductFields, useProductForm } from "./product-fields";
import type { Product } from "../data/data";
interface ProductFormProps {
  product: Product | null;
  products: Product[];
  onClose: () => void;
  onSave: (product: Product) => void;
}

export function ProductForm({
  product,
  products,
  onClose,
  onSave,
}: ProductFormProps) {
  const form = useProductForm(product, products, onSave);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "Add product"}</DialogTitle>
          <DialogDescription>
            Update your demo catalog. Changes last until you reload this page.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <FieldGroup className="grid gap-4">
            <ProductFields editing form={form} />
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit">
              {product ? "Save changes" : "Add product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
