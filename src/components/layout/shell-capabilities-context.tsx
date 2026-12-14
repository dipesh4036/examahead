"use client";

import * as React from "react";

export interface ShellCapabilities {
  authenticated: boolean;
  onboardingCompleted: boolean;
  isAdmin: boolean;
  userName: string | null;
  userEmail: string | null;
}

export const GUEST_CAPABILITIES: ShellCapabilities = {
  authenticated: false,
  onboardingCompleted: false,
  isAdmin: false,
  userName: null,
  userEmail: null,
};

const ShellCapabilitiesContext =
  React.createContext<ShellCapabilities>(GUEST_CAPABILITIES);

export function ShellCapabilitiesProvider({
  capabilities,
  children,
}: {
  capabilities: ShellCapabilities;
  children: React.ReactNode;
}) {
  return (
    <ShellCapabilitiesContext.Provider value={capabilities}>
      {children}
    </ShellCapabilitiesContext.Provider>
  );
}

export function useShellCapabilities(): ShellCapabilities {
  return React.useContext(ShellCapabilitiesContext);
}
