import {
  type CSSProperties,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export type CustomSelectOption = {
  value: string;
  label: string;
};

type CustomSelectProps = {
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  searchPlaceholder: string;
  emptyLabel: string;
  searchable?: boolean;
  compact?: boolean;
  disabled?: boolean;
};

export function CustomSelect({
  value,
  options,
  onChange,
  ariaLabel,
  searchPlaceholder,
  emptyLabel,
  searchable = false,
  compact = false,
  disabled = false,
}: CustomSelectProps) {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

  const selectedOption = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return options;
    return options.filter((option) =>
      option.label.toLocaleLowerCase().includes(normalizedQuery),
    );
  }, [options, query]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 10;
    const menuWidth = Math.min(
      Math.max(rect.width, compact ? 88 : 180),
      window.innerWidth - margin * 2,
    );
    const left = Math.min(
      Math.max(margin, rect.left),
      window.innerWidth - menuWidth - margin,
    );
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openAbove = spaceBelow < 190 && spaceAbove > spaceBelow;
    const availableHeight = Math.max(
      120,
      (openAbove ? spaceAbove : spaceBelow) - 8,
    );

    setMenuStyle({
      left,
      width: menuWidth,
      maxHeight: Math.min(320, availableHeight),
      ...(openAbove
        ? { bottom: window.innerHeight - rect.top + 8 }
        : { top: rect.bottom + 8 }),
    });
  }, [compact]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  const selectOption = useCallback(
    (option: CustomSelectOption) => {
      onChange(option.value);
      close();
      requestAnimationFrame(() => triggerRef.current?.focus());
    },
    [close, onChange],
  );

  const moveActive = useCallback(
    (direction: 1 | -1) => {
      if (!filteredOptions.length) return;
      setActiveIndex((current) => {
        const next = current + direction;
        if (next < 0) return filteredOptions.length - 1;
        if (next >= filteredOptions.length) return 0;
        return next;
      });
    },
    [filteredOptions.length],
  );

  const handleMenuKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(0, filteredOptions.length - 1));
    } else if (event.key === "Enter" && filteredOptions[activeIndex]) {
      event.preventDefault();
      selectOption(filteredOptions[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      close();
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveActive(event.key === "ArrowDown" ? 1 : -1);
      }
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    }
  };

  useEffect(() => {
    if (!open) return;

    const selectedIndex = filteredOptions.findIndex(
      (option) => option.value === value,
    );
    setActiveIndex(Math.max(0, selectedIndex));
    updatePosition();

    const focusTimer = window.setTimeout(() => {
      if (searchable) searchRef.current?.focus();
      else menuRef.current?.focus();
      menuRef.current
        ?.querySelector<HTMLElement>(".custom-select-option.selected")
        ?.scrollIntoView({ block: "nearest" });
    });
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        close();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [close, filteredOptions, open, searchable, updatePosition, value]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  return (
    <div className={`custom-select${compact ? " compact" : ""}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`custom-select-trigger${open ? " open" : ""}`}
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="custom-select-value">
          {selectedOption?.label ?? value}
        </span>
        <span className="custom-select-chevron" aria-hidden="true" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="custom-select-menu"
            style={menuStyle}
            tabIndex={-1}
            onKeyDown={handleMenuKeyDown}
          >
            {searchable && (
              <input
                ref={searchRef}
                className="custom-select-search"
                type="search"
                value={query}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
            <div
              id={listboxId}
              className="custom-select-options"
              role="listbox"
              tabIndex={searchable ? -1 : 0}
              aria-label={ariaLabel}
            >
              {filteredOptions.map((option, index) => (
                <div
                  key={option.value}
                  className={[
                    "custom-select-option",
                    option.value === value ? " selected" : "",
                    index === activeIndex ? " active" : "",
                  ].join(" ")}
                  role="option"
                  aria-selected={option.value === value}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    selectOption(option);
                  }}
                >
                  <span>{option.label}</span>
                  {option.value === value && (
                    <span className="custom-select-check" aria-hidden="true" />
                  )}
                </div>
              ))}
              {!filteredOptions.length && (
                <div className="custom-select-empty">{emptyLabel}</div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
