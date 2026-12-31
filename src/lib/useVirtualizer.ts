import { useState, useEffect, useRef } from "react";

export interface UseVirtualizerOptions {
  count: number;
  itemHeight: number;
  containerRef: React.RefObject<HTMLElement | null>;
  overscan?: number;
}

export interface VirtualItem {
  index: number;
  offsetTop: number;
}

export function useVirtualizer({
  count,
  itemHeight,
  containerRef,
  overscan = 3,
}: UseVirtualizerOptions) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const rafId = useRef(0);

  // Re-run whenever the container element changes (e.g. conditional rendering)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      cancelAnimationFrame(rafId.current);
      rafId.current = requestAnimationFrame(() => {
        setScrollTop(container.scrollTop);
      });
    };

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });

    observer.observe(container);
    container.addEventListener("scroll", handleScroll, { passive: true });

    setContainerHeight(container.clientHeight);
    setScrollTop(container.scrollTop);

    return () => {
      observer.disconnect();
      container.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(rafId.current);
    };
  }, [count, itemHeight, containerRef, overscan]);

  const safeItemHeight = itemHeight > 0 ? itemHeight : 1;
  const totalHeight = count * safeItemHeight;

  const startIndex = Math.max(0, Math.floor(scrollTop / safeItemHeight) - overscan);
  const endIndex = Math.min(
    count - 1,
    Math.ceil((scrollTop + containerHeight) / safeItemHeight) + overscan,
  );

  const virtualItems: VirtualItem[] = [];
  for (let i = startIndex; i <= endIndex; i++) {
    if (i < count) {
      virtualItems.push({
        index: i,
        offsetTop: i * safeItemHeight,
      });
    }
  }

  const scrollToIndex = (index: number) => {
    const container = containerRef.current;
    if (!container) return;
    const targetTop = index * safeItemHeight;
    const targetBottom = targetTop + safeItemHeight;
    if (targetTop < container.scrollTop) {
      container.scrollTop = targetTop;
    } else if (targetBottom > container.scrollTop + container.clientHeight) {
      container.scrollTop = targetBottom - container.clientHeight;
    }
  };

  return {
    virtualItems,
    totalHeight,
    scrollToIndex,
  };
}
