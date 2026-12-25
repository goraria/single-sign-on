"use client";

import { PackagePlus, X } from "@gorth-com/primitive/cores/lucide";

import { Button } from "@gorth-com/primitive/custom/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@gorth-com/primitive/custom/drawer";
import {
  FieldGroup,
  FieldDescription,
} from "@gorth-com/primitive/custom/field";
import { ProductFields, useProductForm } from "./product-fields";
export function AddProductDrawer() {
  const form = useProductForm();
  return (
    <Drawer
      swipeDirection="right"
      onOpenChange={(open) => {
        if (!open) form.reset();
      }}
    >
      <DrawerTrigger render={<Button size="default" />}>
        <PackagePlus data-icon="inline-start" />
        Add product
      </DrawerTrigger>
      <DrawerContent className="[--drawer-content-height:100dvh] data-[swipe-axis=x]:[--drawer-content-width:100%] data-[swipe-axis=x]:sm:[--drawer-content-width:32rem]">
        <DrawerHeader className="shrink-0 border-b pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <DrawerTitle>Add product</DrawerTitle>
              <DrawerDescription>
                Enter product details, pricing, and inventory.
              </DrawerDescription>
            </div>
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close add product"
                />
              }
            >
              <X />
            </DrawerClose>
          </div>
        </DrawerHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <FieldGroup className="grid gap-4">
              <ProductFields form={form} />
              <form.Subscribe
                selector={(state) => state.isSubmitSuccessful && state.isValid}
              >
                {(valid) =>
                  valid ? (
                    <FieldDescription role="status">
                      Product details are valid.
                    </FieldDescription>
                  ) : null
                }
              </form.Subscribe>
            </FieldGroup>
          </div>
          <DrawerFooter className="shrink-0 border-t pt-4 sm:flex-row sm:justify-end">
            <DrawerClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DrawerClose>
            <Button type="submit">Validate product</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
