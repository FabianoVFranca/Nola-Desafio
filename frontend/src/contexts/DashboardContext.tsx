import React, { createContext, useContext, useState, ReactNode } from "react";

type SubBrandFilter = number | "total";

interface DashboardContextType {
  subBrandId: SubBrandFilter;
  setSubBrandId: (value: SubBrandFilter) => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider = ({ children }: { children: ReactNode }) => {
  const [subBrandId, setSubBrandId] = useState<SubBrandFilter>("total");

  return (
    <DashboardContext.Provider value={{ subBrandId, setSubBrandId }}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
};

