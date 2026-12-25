import { Modal } from "@/components/element/modal";
import { useState } from "react";

import Image from "next/image";

import { ArrowRight, Banknote, CreditCard, Minus, Plus, RotateCcw, Split, Tag, Trash2 } from "@gorth-com/primitive/cores/lucide";

import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@gorth-com/primitive/custom/dialog";
import { Empty, EmptyHeader, EmptyTitle } from "@gorth-com/primitive/custom/empty";
import { Item } from "@gorth-com/primitive/custom/item";
import { ToggleGroup, ToggleGroupItem } from "@gorth-com/primitive/custom/toggle-group";

import type { Order, OrderItem, Product } from "../data/data";
import { type calculateOrderTotals, formatCurrency } from "./utils";

export interface CheckoutProps {
  method: string;
  setMethod: (method: string) => void;
  order: Order;
  summary: ReturnType<typeof calculateOrderTotals>;
  change: (order: Order) => void;
  available: (product: Product) => number;
  complete: (method: string) => void;
}

export function Checkout({ order, summary, change, available, complete, method, setMethod }: CheckoutProps) {
  const [removal, setRemoval] = useState<OrderItem | "reset" | null>(null);
  const [discountOpen, setDiscountOpen] = useState(false);
  const { items, discount } = order;
  const { subtotal, savings, tax, total } = summary;

  function update(target: OrderItem, quantity: number) {
    const next = items.map((item) => (target === item ? { ...item, quantity } : item));
    change({ ...order, items: next.filter((item) => item.quantity > 0) });
  }

  return (
    <aside className="bg-muted/60 flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto rounded-xl p-3">
      <Modal
        variant="alert"
        open={removal !== null}
        onOpenChange={(open) => { if (!open) setRemoval(null); }}
        title={removal === "reset" ? "Reset order?" : "Remove item?"}
        description={removal === "reset" ? "Clear all items and the discount from this order?" :
          removal ? `Remove ${removal.product.name} · ${removal.size} from the order?` : ""}
        confirmLabel={removal === "reset" ? "Reset" : "Remove"}
        onConfirm={() => {
          if (removal === "reset") change({ items: [], discount: 0 });
          else if (removal) update(removal, 0);
        }}
      />
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-medium tracking-tight">Current order</h2>
        <Badge variant="outline" className="rounded-sm px-1.5">
          {items.reduce((sum, item) => sum + item.quantity, 0)}
        </Badge>
        <Button
          className="ml-auto"
          variant="ghost"
          size="default"
          disabled={!items.length && !discount}
          onClick={() => setRemoval("reset")}
        >
          <RotateCcw data-icon="inline-start" /> Reset
        </Button>
      </div>
      <div className="scrollbar-thumb-border -mr-1 flex min-h-28 flex-auto scrollbar-thin scrollbar-track-transparent scrollbar-gutter-stable flex-col gap-2 overflow-y-auto pr-1">
        {!items.length && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Add a product to start an order</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
        {items.map((item) => {
          const { product, quantity, size } = item;
          const label = `${product.name}, ${size}`;
          return (
            <Item key={label} variant="outline" className="bg-card shrink-0 flex-nowrap rounded-xl p-2.5">
              <Image
                src={product.image}
                alt=""
                width={80}
                height={80}
                className="size-16 shrink-0 rounded-md object-cover sm:size-20"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <h3 className="font-medium">{product.name}</h3>
                    <p className="text-muted-foreground text-xs">
                      {product.color} · {size}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={`Remove ${label}`} onClick={() => setRemoval(item)}>
                    <Trash2 />
                  </Button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 tabular-nums">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Decrease ${label}`}
                    disabled={quantity === 1}
                    onClick={() => update(item, quantity - 1)}
                  >
                    <Minus />
                  </Button>
                  {quantity}
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Increase ${label}`}
                    disabled={!available(product)}
                    onClick={() => update(item, quantity + 1)}
                  >
                    <Plus />
                  </Button>
                  <span className="ml-auto font-medium">{formatCurrency(product.price * quantity)}</span>
                </div>
              </div>
            </Item>
          );
        })}
      </div>
      <Item variant="outline" className="bg-card rounded-xl">
        <Tag className="size-4" />
        {discount ? `Member discount ${discount}%` : "Discount"}
        <Dialog open={discountOpen} onOpenChange={setDiscountOpen}>
          <DialogTrigger render={<Button size="default" className="ml-auto" variant="secondary" />}>
            {discount ? "Change" : "Add"}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Member discount</DialogTitle>
              <DialogDescription>Apply a discount before tax.</DialogDescription>
            </DialogHeader>
            <ToggleGroup
              aria-label="Member discount"
              variant="outline"
              value={[String(discount)]}
              onValueChange={([value]) => {
                if (value) change({ ...order, discount: Number(value) });
                setDiscountOpen(false);
              }}
            >
              {[0, 5, 10, 15, 20].map((rate) => (
                <ToggleGroupItem key={rate} value={String(rate)}>
                  {rate}%
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </DialogContent>
        </Dialog>
      </Item>
      <dl className="bg-card grid grid-cols-[1fr_auto] gap-y-2 rounded-xl border p-3 text-sm tabular-nums [&>dd]:text-right">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd>{formatCurrency(subtotal)}</dd>
        <dt className="text-muted-foreground">Discount</dt>
        <dd>{formatCurrency(savings ? -savings : 0)}</dd>
        <dt className="text-muted-foreground">Tax (8%)</dt>
        <dd>{formatCurrency(tax)}</dd>
        <dt className="border-t border-dashed pt-2 text-lg font-medium">Total</dt>
        <dd className="border-t border-dashed pt-2 text-lg font-medium">{formatCurrency(total)}</dd>
      </dl>
      <ToggleGroup
        value={[method]}
        onValueChange={([value]) => value && setMethod(value)}
        aria-label="Payment method"
        className="bg-card *:aria-pressed:ring-foreground/30 w-full rounded-xl border p-1 *:flex-1 *:aria-pressed:ring-1"
        spacing={1}
      >
        <ToggleGroupItem value="Card">
          <CreditCard /> Card
        </ToggleGroupItem>
        <ToggleGroupItem value="Cash">
          <Banknote /> Cash
        </ToggleGroupItem>
        <ToggleGroupItem value="Split">
          <Split /> Split
        </ToggleGroupItem>
      </ToggleGroup>
      <Button disabled={!total} size="default" className="relative" onClick={() => complete(method)}>
        Charge {formatCurrency(total)} <ArrowRight data-icon="inline-end" className="absolute right-4" />
      </Button>
    </aside>
  );
}
