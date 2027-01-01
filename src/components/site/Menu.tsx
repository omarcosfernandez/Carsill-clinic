"use client";

// Menu do telemóvel. Abre sem JavaScript (popover); ao escolher uma ligação, fecha.
export function Menu({ children }: { children: React.ReactNode }) {
  return <div id="menu" popover="auto" onClick={(e) => (e.target as Element).closest("a") && e.currentTarget.hidePopover()}>{children}</div>;
}
