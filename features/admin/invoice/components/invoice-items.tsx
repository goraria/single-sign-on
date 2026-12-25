import { Modal } from "@/components/element/modal";
import type { InvoiceFields } from "./invoice";
import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import {
  DragDropProvider,
  type DragEndEvent,
} from "@gorth-com/primitive/cores/dnd-kit/react/index";
import {
  isSortable,
  useSortable,
} from "@gorth-com/primitive/cores/dnd-kit/react/sortable";
import { cn } from "@gorth-com/primitive/cores/cn";
import { GripVertical, Plus, Trash2 } from "@gorth-com/primitive/cores/lucide";

import { Button } from "@gorth-com/primitive/custom/button";
import { Input } from "@gorth-com/primitive/custom/input";
import { formatCurrency } from "@/utils/formatter";

import { getLineAmount, type InvoiceLineItem } from "./data";

export function InvoiceItems({ form }: { form: InvoiceFields }) {
  const items = form.state.values.items;
  const fields = items;
  function handleDragEnd(event: DragEndEvent) {
    const { source } = event.operation;

    if (
      event.canceled ||
      !isSortable(source) ||
      source.initialIndex === source.index
    ) {
      return;
    }

    form.moveFieldValues("items", source.initialIndex, source.index);
  }

  function handleAddItem() {
    form.pushFieldValue("items", {
      id: `item-${Date.now()}`,
      description: "",
      quantity: 1,
      unitPrice: 0,
    });
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium tracking-tight">Invoice Items</h2>
        <Button
          type="button"
          variant="ghost"
          size="default"
          onClick={handleAddItem}
        >
          <Plus data-icon="inline-start" />
          Add Item
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-muted-foreground hidden items-center gap-2 px-1 text-xs font-medium md:grid md:grid-cols-[24px_minmax(0,1fr)_64px_112px_112px_32px]">
          <span />
          <span>Description</span>
          <span className="px-2">Units</span>
          <span className="px-2">Unit cost</span>
          <span className="text-right">Line Total</span>
          <span />
        </div>

        <DragDropProvider onDragEnd={handleDragEnd}>
          <div className="flex flex-col gap-3">
            {fields.map((field, index) => (
              <SortableInvoiceItemRow
                key={field.id}
                id={field.id}
                index={index}
                item={items[index]}
                form={form}
                onRemove={() => form.removeFieldValue("items", index)}
              />
            ))}
          </div>
        </DragDropProvider>
      </div>
    </section>
  );
}

function SortableInvoiceItemRow({
  id,
  index,
  item,
  form,
  onRemove,
}: {
  id: string;
  index: number;
  item?: InvoiceLineItem;
  form: InvoiceFields;
  onRemove: () => void;
}) {
  const { handleRef, isDragging, ref } = useSortable({
    id,
    index,
    type: "invoice-item",
    accept: "invoice-item",
    group: "invoice-items",
    modifiers: [RestrictToVerticalAxis],
  });

  return (
    <div
      ref={ref}
      className={cn(
        "grid min-w-0 grid-cols-[24px_minmax(0,0.8fr)_minmax(0,1fr)_32px] items-center gap-2 rounded-lg md:grid-cols-[24px_minmax(0,1fr)_64px_112px_112px_32px]",
        isDragging && "relative z-10 opacity-50",
      )}
    >
      <Button
        ref={handleRef}
        type="button"
        variant="ghost"
        size="icon"
        className="text-muted-foreground -ml-2 cursor-grab active:cursor-grabbing"
        aria-label={`Reorder ${id}`}
      >
        <GripVertical />
      </Button>
      <Input
        className="min-w-0 text-sm max-md:col-span-3"
        aria-label={`Item ${index + 1} description`}
        value={item?.description ?? ""}
        onChange={(e) =>
          form.setFieldValue(`items[${index}].description`, e.target.value)
        }
      />
      <Input
        type="number"
        step="1"
        className="text-sm max-md:col-start-2 max-md:row-start-2"
        aria-label={`Item ${index + 1} quantity`}
        value={item?.quantity ?? ""}
        onChange={(e) =>
          form.setFieldValue(`items[${index}].quantity`, Number(e.target.value))
        }
      />
      <Input
        type="number"
        step="0.01"
        className="text-sm max-md:col-start-3 max-md:row-start-2"
        aria-label={`Item ${index + 1} unit price`}
        value={item?.unitPrice ?? ""}
        onChange={(e) =>
          form.setFieldValue(
            `items[${index}].unitPrice`,
            Number(e.target.value),
          )
        }
      />
      <div className="min-w-0 text-right text-sm font-medium max-md:col-span-3 max-md:col-start-2 max-md:row-start-3 max-md:flex max-md:items-center max-md:justify-between max-md:text-left">
        <span className="text-muted-foreground hidden max-md:inline">
          Line total
        </span>
        <span>{formatInvoiceCurrency(getLineAmount(item))}</span>
      </div>
      <Modal
        title="Remove item?"
        description="This line will be removed from the invoice."
        variant="alert"
        confirmLabel="Delete"
        onConfirm={onRemove}
        trigger={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="max-md:col-start-4 max-md:row-start-2"
            aria-label={`Remove item ${index + 1}`}
          >
            <Trash2 />
          </Button>
        }
      />
    </div>
  );
}

function formatInvoiceCurrency(value: number) {
  return formatCurrency(Number.isFinite(value) ? value : 0, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
