"use client";

import { X } from "lucide-react";
import React, {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";

export interface ResponsiveSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerIcon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: "480px" | "560px";
  className?: string;
}

export function ResponsiveSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  headerIcon,
  children,
  footer,
  maxWidth = "480px",
  className = "",
}: ResponsiveSheetProps) {
  const titleId = useId();
  const descId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Swipe-to-dismiss gesture state on mobile
  const [dragY, setDragY] = useState(0);
  const touchStartY = useRef<number | null>(null);
  const isDragging = useRef(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // 1. Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // 2. Focus Management & Trap + Escape Key
  useEffect(() => {
    if (!isOpen) return;

    // Save previous active element to restore upon close
    previousActiveElement.current = document.activeElement as HTMLElement | null;

    // Focus sheet or first focusable element
    const timeout = setTimeout(() => {
      if (sheetRef.current) {
        const focusable = sheetRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0 && focusable[0]) {
          focusable[0].focus();
        } else {
          sheetRef.current.focus();
        }
      }
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      // Focus trap
      if (e.key === "Tab" && sheetRef.current) {
        const focusable = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null); // Visible elements only

        if (focusable.length === 0) return;

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (firstElement && lastElement) {
          if (e.shiftKey) {
            if (document.activeElement === firstElement) {
              e.preventDefault();
              lastElement.focus();
            }
          } else {
            if (document.activeElement === lastElement) {
              e.preventDefault();
              firstElement.focus();
            }
          }
        }
      }
    };

    // Prevent body scroll when open
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timeout);
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);

      // Restore focus to trigger button
      if (previousActiveElement.current && typeof previousActiveElement.current.focus === "function") {
        previousActiveElement.current.focus();
      }
    };
  }, [isOpen, onClose]);

  // 3. Touch Gesture Handlers (Swipe down to close on mobile)
  const handleTouchStart = (e: TouchEvent) => {
    // Only drag if scrolled to top
    const scrollContainer = sheetRef.current?.querySelector(".responsive-sheet-scroll");
    if (scrollContainer && scrollContainer.scrollTop > 0) {
      touchStartY.current = null;
      return;
    }
    const touch = e.touches[0];
    if (touch) {
      touchStartY.current = touch.clientY;
      isDragging.current = true;
    }
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!isDragging.current || touchStartY.current === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const currentY = touch.clientY;
    const deltaY = currentY - touchStartY.current;
    if (deltaY > 0) {
      // Dragging downward
      setDragY(deltaY);
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    if (dragY > 100) {
      // Threshold passed -> trigger close
      onClose();
    }
    setDragY(0);
    touchStartY.current = null;
  };

  if (!isOpen) return null;

  const maxWidthClass = maxWidth === "560px" ? "sm:max-w-[560px]" : "sm:max-w-[480px]";

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end sm:items-center sm:justify-center"
      role="presentation"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#111113]/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet / Dialog Container */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? descId : undefined}
        tabIndex={-1}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: isDragging.current ? "none" : prefersReducedMotion ? "opacity 150ms ease" : "transform 250ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms ease",
          paddingBottom: "max(20px, env(safe-area-inset-bottom))",
        }}
        className={`relative z-10 flex flex-col w-full bg-white shadow-2xl border border-[#E9E9EC] text-[#111113] font-sans outline-none select-text ${
          prefersReducedMotion ? "animate-in fade-in duration-150" : "animate-in slide-in-from-bottom-8 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200"
        } rounded-t-[28px] sm:rounded-[24px] max-h-[92dvh] h-auto ${maxWidthClass} ${className}`}
      >
        {/* Mobile Drag Handle (40x4px) */}
        <div className="sm:hidden flex items-center justify-center pt-3 pb-1 shrink-0 cursor-grab active:cursor-grabbing">
          <div
            className="w-10 h-1 rounded-full bg-[#D4D4D8]"
            aria-hidden="true"
          />
        </div>

        {/* Sticky/Fixed Header */}
        <div className="flex items-center justify-between border-b border-[#E9E9EC] px-5 py-4 sm:px-6 sm:py-4.5 shrink-0 bg-white rounded-t-[28px] sm:rounded-t-[24px]">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            {headerIcon && <div className="shrink-0">{headerIcon}</div>}
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-lg sm:text-xl font-bold tracking-tight text-[#111113] truncate"
              >
                {title}
              </h2>
              {subtitle && (
                <p
                  id={descId}
                  className="text-xs sm:text-sm text-[#6B6B73] truncate mt-0.5"
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Close Button (Touch target >= 44x44px) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#6B6B73] hover:text-[#111113] hover:bg-[#FAFAFA] transition active:scale-95 border border-transparent hover:border-[#E4E4E7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Middle Content Section */}
        <div className="responsive-sheet-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5 space-y-4">
          {children}
        </div>

        {/* Sticky/Fixed Footer (Action Buttons) */}
        {footer && (
          <div className="border-t border-[#E9E9EC] px-5 py-3.5 sm:px-6 sm:py-4 shrink-0 bg-white rounded-b-[28px] sm:rounded-b-[24px]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
