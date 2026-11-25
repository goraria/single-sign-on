"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { countVisibleScopes } from "@/utils/oauth";

export function OAuthScopeBadges({ scopes }: { scopes: readonly string[] }) {
  const container = useRef<HTMLDivElement>(null);
  const measurement = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(0);

  useLayoutEffect(() => {
    const element = container.current;
    const sizing = measurement.current;
    if (!element || !sizing) return;
    const measure = () => {
      const badges = Array.from(
        sizing.children,
        (child) => child.getBoundingClientRect().width,
      );
      setVisible(
        countVisibleScopes(
          element.clientWidth,
          badges.slice(0, scopes.length),
          badges.slice(scopes.length),
          Number.parseFloat(getComputedStyle(element).columnGap) || 0,
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(sizing);
    return () => observer.disconnect();
  }, [scopes]);

  const count = Math.min(visible, scopes.length);
  const hidden = scopes.length - count;
  return (
    <div
      ref={container}
      className="relative flex w-full min-w-0 flex-nowrap items-center gap-1 overflow-hidden"
      aria-label={scopes.join(", ")}
    >
      {scopes.slice(0, count).map((scope) => (
        <Badge key={scope} variant="outline">
          {scope}
        </Badge>
      ))}
      {hidden > 0 && (
        <Badge variant="outline" title={scopes.slice(count).join(", ")}>
          +{hidden}
        </Badge>
      )}
      <div
        ref={measurement}
        aria-hidden="true"
        className="pointer-events-none invisible absolute flex w-max flex-nowrap gap-1"
      >
        {scopes.map((scope) => (
          <Badge key={scope} variant="outline">
            {scope}
          </Badge>
        ))}
        {scopes.map((_, index) => (
          <Badge key={`overflow-${index}`} variant="outline">
            +{index + 1}
          </Badge>
        ))}
      </div>
    </div>
  );
}
