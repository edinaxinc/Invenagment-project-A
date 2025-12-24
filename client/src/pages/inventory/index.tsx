import { Switch, Route, Redirect } from "wouter";
import { TabNavigation, PlaceholderContent } from "@/components/layout";

const inventoryTabs = [
  { label: "Inventory", path: "" },
  { label: "Storage Rooms", path: "storage" },
  { label: "Withdrawals", path: "withdrawals" },
  { label: "Setups", path: "setups" },
];

function InventoryTab() {
  return <PlaceholderContent title="Inventory" />;
}

function StorageRoomsTab() {
  return <PlaceholderContent title="Storage Rooms" />;
}

function WithdrawalsTab() {
  return <PlaceholderContent title="Withdrawals" />;
}

function SetupsTab() {
  return <PlaceholderContent title="Setups" />;
}

export default function InventoryPage() {
  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold">Inventory</h1>
      </div>

      <TabNavigation tabs={inventoryTabs} basePath="/inventory" isAdmin={true} />

      <div className="flex-1 overflow-auto p-6">
        <Switch>
          <Route path="/inventory" component={InventoryTab} />
          <Route path="/inventory/storage" component={StorageRoomsTab} />
          <Route path="/inventory/withdrawals" component={WithdrawalsTab} />
          <Route path="/inventory/setups" component={SetupsTab} />
          <Route>
            <Redirect to="/inventory" />
          </Route>
        </Switch>
      </div>
    </div>
  );
}
