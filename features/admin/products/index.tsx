import { AddProductDrawer } from "./components/add-product-drawer";
import { Products } from "./components/products";

export default function Page() {
  return (
    <div className="min-h-0 flex-1">
      <div className="flex h-full min-h-0 min-w-0 flex-col gap-4 md:gap-6">
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl leading-none font-normal tracking-tight">
              Products
            </h1>
            <p className="text-muted-foreground text-sm">
              Manage your catalog, inventory, pricing, and product availability.
            </p>
          </div>
          <AddProductDrawer />
        </div>
        <Products />
      </div>
    </div>
  );
}
