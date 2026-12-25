"use client";

import * as React from "react";

import { createPortal } from "react-dom";

import type { InvoiceFormValues } from "./data";
import { InvoicePaper } from "./invoice-paper";

const subscribe = () => () => {};
export function PrintInvoice({ invoice }: { invoice: InvoiceFormValues }) {
  const mounted = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted
    ? createPortal(
        <>
          <style>
            {
              "[data-print-root]{display:none;}\n@media print {\n  @page {\n    size: Letter;\n    margin: 0;\n  }\n\n  html,\n  body {\n    width: 8.5in !important;\n    height: 11in !important;\n    margin: 0 !important;\n    overflow: hidden !important;\n  }\n\n  body > *:not([data-print-root]) {\n    display: none !important;\n  }\n\n  [data-print-root] {\n    display: block !important;\n    width: 8.5in !important;\n    height: 11in !important;\n    margin: 0 !important;\n    overflow: hidden !important;\n    background: white !important;\n  }\n\n  [data-print-root] [data-print-paper] {\n    width: 8.5in !important;\n    height: 11in !important;\n    margin: 0 !important;\n    box-shadow: none !important;\n  }\n\n  [data-print-root] [data-print-paper],\n  [data-print-root] [data-print-paper] * {\n    print-color-adjust: exact;\n    -webkit-print-color-adjust: exact;\n  }\n}"
            }
          </style>
          <div data-print-root>
            <InvoicePaper invoice={invoice} />
          </div>
        </>,
        document.body,
      )
    : null;
}
