import { Suspense } from "react";

import { initialBoard } from "./components/data";
import { Kanban } from "./components/kanban";

export default function Page() {
  return (
    <div className="min-h-0 flex-1">
      <Suspense fallback={null}>
        <Kanban initialBoard={initialBoard} />
      </Suspense>
    </div>
  );
}
