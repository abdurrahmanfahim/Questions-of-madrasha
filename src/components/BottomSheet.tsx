import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  zIndexClass?: string;
  maxWidthClass?: string;
  maxHeightClass?: string;
  /** Disable swipe/backdrop dismissal while an upload is actively in flight */
  disableDismiss?: boolean;
  /** Mobile-only wrapper mode (e.g. mobile filter sheet hidden on lg+) */
  wrapperClassName?: string;
  /** Header node rendered inside the draggable top zone */
  header?: ReactNode;
  /** Fixed footer rendered below the scrollable content area */
  footer?: ReactNode;
  /** Optional extra ref/scroll handler for the scrollable body */
  scrollRef?: React.RefObject<HTMLDivElement | null>;
  onBodyScroll?: () => void;
  bodyClassName?: string;
  children: ReactNode;
}

const DISMISS_DISTANCE_PX = 96;
const DISMISS_VELOCITY_PX_MS = 0.55;
const QUICK_FLICK_MIN_PX = 36;
const CLOSE_ANIMATION_MS = 190;

export function BottomSheet({
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  zIndexClass = 'z-[60]',
  maxWidthClass = 'max-w-xl',
  maxHeightClass = 'max-h-[92dvh]',
  disableDismiss = false,
  wrapperClassName = '',
  header,
  footer,
  scrollRef: externalScrollRef,
  onBodyScroll,
  bodyClassName = 'px-4 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-5',
  children,
}: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const internalScrollRef = useRef<HTMLDivElement | null>(null);
  const activeScrollRef = externalScrollRef || internalScrollRef;

  const dragStartYRef = useRef<number | null>(null);
  const dragStartTimeRef = useRef<number>(0);
  const currentDragYRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const closingRef = useRef<boolean>(false);
  const closeTimerRef = useRef<number | null>(null);
  const [rendered, setRendered] = useState<boolean>(isOpen);

  // Reset drag visual state helper
  const setSheetTransform = useCallback((y: number, animate: boolean) => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (sheet) {
      sheet.style.transition = animate
        ? `transform ${CLOSE_ANIMATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
        : 'none';
      sheet.style.transform = y > 0 ? `translate3d(0, ${y}px, 0)` : 'translate3d(0, 0, 0)';
    }
    if (backdrop) {
      backdrop.style.transition = animate ? `opacity ${CLOSE_ANIMATION_MS}ms ease` : 'none';
      const progress = Math.min(1, Math.max(0, y / 320));
      backdrop.style.opacity = String(1 - progress * 0.75);
    }
  }, []);

  // Mount/unmount cleanly on prop changes
  useEffect(() => {
    if (isOpen) {
      closingRef.current = false;
      currentDragYRef.current = 0;
      isDraggingRef.current = false;
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setRendered(true);
    } else if (rendered) {
      setRendered(false);
    }
  }, [isOpen, rendered]);

  // Lock background page scroll while sheet is open
  useEffect(() => {
    if (!rendered) return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'contain';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [rendered]);

  // Clean up any pending close timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const triggerAnimatedClose = useCallback(() => {
    if (disableDismiss || closingRef.current) return;
    closingRef.current = true;

    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;

    if (isMobile && sheet) {
      sheet.style.transition = `transform ${CLOSE_ANIMATION_MS}ms cubic-bezier(0.32, 0, 0.67, 0)`;
      sheet.style.transform = 'translate3d(0, 100%, 0)';
      if (backdrop) {
        backdrop.style.transition = `opacity ${CLOSE_ANIMATION_MS}ms ease`;
        backdrop.style.opacity = '0';
      }
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        onClose();
      }, CLOSE_ANIMATION_MS);
    } else {
      onClose();
    }
  }, [disableDismiss, onClose]);

  // Escape key closes sheet immediately
  useEffect(() => {
    if (!rendered) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableDismiss) {
        e.stopPropagation();
        triggerAnimatedClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [rendered, disableDismiss, triggerAnimatedClose]);

  const startDrag = (clientY: number) => {
    if (disableDismiss || closingRef.current) return;
    if (typeof window !== 'undefined' && window.innerWidth >= 640) return;
    dragStartYRef.current = clientY;
    dragStartTimeRef.current = performance.now();
    currentDragYRef.current = 0;
    isDraggingRef.current = true;
  };

  const moveDrag = (clientY: number) => {
    if (!isDraggingRef.current || dragStartYRef.current === null) return;
    const delta = clientY - dragStartYRef.current;
    if (delta < 0) {
      currentDragYRef.current = 0;
      setSheetTransform(0, false);
      return;
    }
    // Slight rubber-band damping makes dragging feel tactile
    const damped = delta <= 180 ? delta : 180 + (delta - 180) * 0.55;
    currentDragYRef.current = damped;
    setSheetTransform(damped, false);
  };

  const endDrag = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const distance = currentDragYRef.current;
    const elapsed = Math.max(1, performance.now() - dragStartTimeRef.current);
    const velocity = distance / elapsed;
    dragStartYRef.current = null;

    const shouldClose =
      distance > DISMISS_DISTANCE_PX ||
      (velocity > DISMISS_VELOCITY_PX_MS && distance > QUICK_FLICK_MIN_PX);

    if (shouldClose) {
      triggerAnimatedClose();
    } else {
      currentDragYRef.current = 0;
      setSheetTransform(0, true);
    }
  };

  // Header / drag-handle touch handlers (always drag-eligible)
  const handleHeaderTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) return;
    if (e.touches.length !== 1) return;
    startDrag(e.touches[0].clientY);
  };

  const handleHeaderTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || e.touches.length !== 1) return;
    moveDrag(e.touches[0].clientY);
  };

  // Body touch pull-to-dismiss ONLY when already scrolled to very top
  const bodyTouchStartYRef = useRef<number | null>(null);

  const handleBodyTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (disableDismiss || typeof window !== 'undefined' && window.innerWidth >= 640) return;
    if (e.touches.length !== 1) return;
    const el = activeScrollRef.current;
    if (el && el.scrollTop <= 0) {
      bodyTouchStartYRef.current = e.touches[0].clientY;
    } else {
      bodyTouchStartYRef.current = null;
    }
  };

  const handleBodyTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (bodyTouchStartYRef.current === null || e.touches.length !== 1) return;
    const el = activeScrollRef.current;
    if (el && el.scrollTop > 0 && !isDraggingRef.current) {
      bodyTouchStartYRef.current = null;
      return;
    }
    const delta = e.touches[0].clientY - bodyTouchStartYRef.current;
    if (!isDraggingRef.current && delta > 8) {
      startDrag(bodyTouchStartYRef.current);
    }
    if (isDraggingRef.current) {
      moveDrag(e.touches[0].clientY);
    }
  };

  const handleBodyTouchEnd = () => {
    bodyTouchStartYRef.current = null;
    if (isDraggingRef.current) endDrag();
  };

  if (!isOpen && !rendered) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end justify-center p-0 sm:items-center sm:p-4 ${wrapperClassName}`}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      {/* Dynamic opacity backdrop */}
      <div
        ref={backdropRef}
        onClick={triggerAnimatedClose}
        className="nav-fade-in absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Sheet container */}
      <div
        ref={sheetRef}
        className={`sheet-slide-up relative z-10 flex w-full ${maxHeightClass} ${maxWidthClass} flex-col overflow-hidden rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overscroll-contain sm:rounded-xl`}
        style={{ willChange: 'transform' }}
      >
        {/* Top draggable zone (mobile grab handle + optional header) */}
        <div
          onTouchStart={handleHeaderTouchStart}
          onTouchMove={handleHeaderTouchMove}
          onTouchEnd={endDrag}
          onTouchCancel={endDrag}
          className="shrink-0 select-none"
        >
          <div
            className="flex cursor-grab touch-none justify-center pb-1.5 pt-3 active:cursor-grabbing sm:hidden"
            aria-hidden="true"
          >
            <span className="h-1.5 w-11 rounded-full bg-[var(--border-strong)]" />
          </div>
          {header}
        </div>

        {/* Scrollable body with top-edge pull-to-dismiss */}
        <div
          ref={activeScrollRef}
          onScroll={onBodyScroll}
          onTouchStart={handleBodyTouchStart}
          onTouchMove={handleBodyTouchMove}
          onTouchEnd={handleBodyTouchEnd}
          onTouchCancel={handleBodyTouchEnd}
          className={`relative flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}
        >
          {children}
        </div>

        {footer && <div className="shrink-0">{footer}</div>}
      </div>
    </div>
  );
}
