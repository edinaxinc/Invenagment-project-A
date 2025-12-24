import { createContext, useContext, useState, type ReactNode } from "react";

interface Property {
  id: number;
  name: string;
}

interface AdminViewContextType {
  isAdminView: boolean;
  setAdminView: (value: boolean) => void;
  selectedProperty: Property | null;
  setSelectedProperty: (property: Property | null) => void;
  toggleAdminView: () => void;
}

const AdminViewContext = createContext<AdminViewContextType | undefined>(undefined);

export function AdminViewProvider({ children }: { children: ReactNode }) {
  const [isAdminView, setAdminView] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const toggleAdminView = () => {
    setAdminView((prev) => {
      if (prev) {
        return false;
      } else {
        setSelectedProperty(null);
        return true;
      }
    });
  };

  return (
    <AdminViewContext.Provider
      value={{
        isAdminView,
        setAdminView,
        selectedProperty,
        setSelectedProperty,
        toggleAdminView,
      }}
    >
      {children}
    </AdminViewContext.Provider>
  );
}

export function useAdminView() {
  const context = useContext(AdminViewContext);
  if (!context) {
    throw new Error("useAdminView must be used within an AdminViewProvider");
  }
  return context;
}
