"use client";

import React, { createContext, useContext } from "react";
import {
  DEFAULT_PUBLIC_SYSTEM_CONFIG,
  type PublicSystemConfig,
} from "@/lib/config/system-config";

const SystemConfigContext = createContext<PublicSystemConfig>(DEFAULT_PUBLIC_SYSTEM_CONFIG);

export function SystemConfigProvider({
  config,
  children,
}: {
  config: PublicSystemConfig;
  children: React.ReactNode;
}) {
  return (
    <SystemConfigContext.Provider value={config}>{children}</SystemConfigContext.Provider>
  );
}

export function useSystemConfig(): PublicSystemConfig {
  return useContext(SystemConfigContext);
}
