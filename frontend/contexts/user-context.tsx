"use client";

import { createContext, useContext } from "react";
import type { User } from "@/lib/schemas";

const UserContext = createContext<User | null>(null);

export function UserProvider({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

/**
 * Access the authenticated user from any descendant of AppShell.
 * Returns null only while the auth guard is still loading.
 */
export function useUser(): User | null {
  return useContext(UserContext);
}
