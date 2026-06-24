import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Truck } from "lucide-react";
import { NAV, type NavItem } from "./nav";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

function NavEntry({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const location = useLocation();
  const childActive = item.children?.some((c) => location.pathname === c.to);
  const [open, setOpen] = useState(childActive ?? false);
  const Icon = item.icon;

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setOpen((o) => !o)}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            childActive
              ? "text-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
          <span className="flex-1 text-left">{item.label}</span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          />
        </button>
        {open && (
          <div className="ml-4 mt-1 space-y-1 border-l border-border pl-3">
            {item.children.map((c) => (
              <NavLink
                key={c.to}
                to={c.to}
                end
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "block rounded-md px-3 py-1.5 text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )
                }
              >
                {c.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <NavLink
      to={item.to!}
      end={item.to === "/"}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )
      }
    >
      <Icon className="h-[18px] w-[18px]" />
      {item.label}
    </NavLink>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { hasRole } = useAuth();
  const items = NAV.filter((i) => !i.roles || hasRole(...i.roles));

  return (
    <aside className="flex h-full w-64 flex-col border-r bg-card">
      <div className="flex h-16 items-center gap-2.5 border-b px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Truck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-base font-bold leading-none">FleetRent</p>
          <p className="text-[11px] text-muted-foreground">Rental Management</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => (
          <NavEntry key={item.label} item={item} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="border-t p-4 text-[11px] text-muted-foreground">
        v1.0 · © {new Date().getFullYear()} FleetRent
      </div>
    </aside>
  );
}
