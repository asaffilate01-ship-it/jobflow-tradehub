import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];
interface AuthContextType {
  session: Session | null;
  user: User | null;
  roles: AppRole[];
  loading: boolean;
  signOut: () => Promise<void>;
}
type Snapshot = Pick<AuthContextType, "session" | "user" | "roles" | "loading">;
const initial: Snapshot = { session: null, user: null, roles: [], loading: true };
const AuthContext = createContext<AuthContextType>({ ...initial, signOut: async () => {} });
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [snapshot, setSnapshot] = useState<Snapshot>(initial);
  useEffect(() => {
    let active = true;
    let version = 0;
    let eventSeen = false;
    let pending: ReturnType<typeof setTimeout> | undefined;

    const accept = (session: Session | null) => {
      if (!active) return;
      const request = ++version;
      if (pending !== undefined) clearTimeout(pending);
      const user = session?.user ?? null;
      // Identity and roles must change together; never carry a previous user's role.
      setSnapshot({ session, user, roles: [], loading: !!user });
      if (!user) return;
      // Defer the query until the auth callback returns; reject stale responses.
      pending = setTimeout(async () => {
        try {
          const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
          if (active && request === version) setSnapshot({ session, user, roles: error ? [] : (data?.map(r => r.role) ?? []), loading: false });
        } catch {
          if (active && request === version) setSnapshot({ session, user, roles: [], loading: false });
        }
      }, 0);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      eventSeen = true;
      accept(session);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (active && !eventSeen) accept(error ? null : data.session);
    }).catch(() => { if (active && !eventSeen) accept(null); });
    return () => {
      active = false;
      version++;
      if (pending !== undefined) clearTimeout(pending);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    // SIGNED_OUT is authoritative; don't overwrite a subsequent sign-in.
  };
  return <AuthContext.Provider value={{ ...snapshot, signOut }}>{children}</AuthContext.Provider>;
};
