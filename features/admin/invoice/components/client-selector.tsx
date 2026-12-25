import type { InvoiceFields } from "./invoice";
import { Plus } from "@gorth-com/primitive/cores/lucide";

import { Avatar, AvatarFallback } from "@gorth-com/primitive/custom/avatar";
import { Button } from "@gorth-com/primitive/custom/button";
import { Field, FieldLabel } from "@gorth-com/primitive/custom/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import { formatUserInitials as getInitials } from "@gorth-com/primitive/utils/formatter";

import { invoiceClients } from "./data";

export function ClientSelector({ form }: { form: InvoiceFields }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium tracking-tight">Billed To</h2>
        <Button type="button" variant="ghost" size="default">
          <Plus data-icon="inline-start" />
          Add New Client
        </Button>
      </div>

      <form.Field name="to">
        {(field) => {
          const selectedClient = field.state.value;

          return (
            <Field className="gap-1">
              <FieldLabel>Client</FieldLabel>
              <Select
                value={selectedClient.id}
                onValueChange={(clientId) => {
                  const nextClient = invoiceClients.find(
                    (item) => item.id === clientId,
                  );

                  if (nextClient) {
                    field.handleChange(nextClient);
                  }
                }}
              >
                <SelectTrigger className="w-full data-[size=default]:h-auto">
                  <SelectValue placeholder="Select client">
                    <div className="flex items-center gap-1.5">
                      <Avatar className="after:rounded-md">
                        <AvatarFallback className="bg-card text-foreground rounded-md">
                          {getInitials(selectedClient.name).slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="text-left text-xs">
                        <div>{selectedClient.name}</div>
                        <div className="text-muted-foreground">
                          {selectedClient.email}
                        </div>
                      </div>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  <SelectGroup>
                    {invoiceClients.map((clientOption) => (
                      <SelectItem key={clientOption.id} value={clientOption.id}>
                        {clientOption.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          );
        }}
      </form.Field>
    </section>
  );
}
