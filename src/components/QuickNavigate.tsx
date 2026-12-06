import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList, CommandShortcut,
} from "@/components/ui/command";
import { useAuth } from "@/contexts/AuthContext";
import { getQuickNavEntries, quickNavGroups } from "@/lib/quick-navigation";

/**
 * A navigational command palette, not a source of job/customer data or an AI
 * tool. It only links to existing route-gated pages; server RLS still applies.
 */
const QuickNavigate = ({ compact = false }: { compact?: boolean }) => {
  const { user, roles } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const roleKey = roles.slice().sort().join("|");
  const destinations = useMemo(
    () => getQuickNavEntries(roles, Boolean(user)),
    // Role changes should refresh links, but array identity can change with auth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roleKey, user?.id],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey &&
          event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(value => !value);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => { setOpen(false); }, [pathname, user?.id]);

  const select = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className={
          compact
            ? "h-10 w-10 shrink-0 rounded-xl border-border/70 bg-background/75 p-0 text-muted-foreground hover:border-primary/30 hover:text-foreground"
            : "min-h-10 shrink-0 gap-2 rounded-xl border-border/70 bg-background/75 px-3 text-muted-foreground hover:border-primary/30 hover:text-foreground sm:min-w-28"
        }
        aria-label="Open quick navigation"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        title="Jump to a page (Ctrl/⌘+K)"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
        <span className={compact ? "sr-only" : "hidden text-xs font-medium sm:inline"}>Jump to</span>
        <kbd className={compact ? "hidden" : "ml-auto hidden rounded-md border border-border/80 bg-secondary/60 px-1.5 py-0.5 text-[10px] font-medium lg:inline"}>
          ⌘K
        </kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <DialogTitle className="sr-only">Navigate Craftvaro</DialogTitle>
        <DialogDescription className="sr-only">Search pages and tasks available to your Craftvaro account. Data access remains controlled by your permissions.</DialogDescription>
        <CommandInput placeholder="Find a page or task..." aria-label="Search navigation destinations" />
        <CommandList>
          <CommandEmpty>No matching pages. Try a trade, task or section.</CommandEmpty>
          {quickNavGroups.map(group => {
            const entries = destinations.filter(entry => entry.group === group);
            if (!entries.length) return null;
            return (
              <CommandGroup key={group} heading={group}>
                {entries.map(entry => (
                  <CommandItem
                    key={entry.to}
                    value={entry.label + " " + entry.keywords}
                    onSelect={() => select(entry.to)}
                    className="min-h-11 gap-3 rounded-lg px-3"
                  >
                    <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                    <CommandShortcut>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            );
          })}
        </CommandList>
        <div className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          Navigate with ↑ ↓ and Enter · Escape to close
        </div>
      </CommandDialog>
    </>
  );
};

export default QuickNavigate;
