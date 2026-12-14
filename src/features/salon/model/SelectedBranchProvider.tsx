import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type SelectedBranchContextValue = {
  selectedBranchId: string | null;
  selectBranch: (branchId: string) => void;
};

const SelectedBranchContext = createContext<SelectedBranchContextValue | null>(null);
const STORAGE_KEY = "lush-selected-branch";

export function SelectedBranchProvider({ children }: { children: ReactNode }) {
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedBranchId(window.localStorage.getItem(STORAGE_KEY));
  }, []);

  const selectBranch = useCallback((branchId: string) => {
    setSelectedBranchId(branchId);
    window.localStorage.setItem(STORAGE_KEY, branchId);
  }, []);

  return (
    <SelectedBranchContext.Provider value={{ selectedBranchId, selectBranch }}>
      {children}
    </SelectedBranchContext.Provider>
  );
}

export function useSelectedBranch() {
  const context = useContext(SelectedBranchContext);
  if (!context) throw new Error("useSelectedBranch must be used within SelectedBranchProvider");
  return context;
}
