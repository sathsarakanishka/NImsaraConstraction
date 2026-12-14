const { contextBridge, ipcRenderer } = require('electron');

const invoke = channel => payload => ipcRenderer.invoke(channel, payload);

contextBridge.exposeInMainWorld('nimsara', Object.freeze({
  setupStatus: invoke('setup:status'),
  createOwner: invoke('setup:create-owner'),
  login: invoke('auth:login'),
  session: invoke('auth:session'),
  logout: invoke('auth:logout'),
  changePassword: invoke('auth:change-password'),
  dashboard: invoke('dashboard:get'),
  customers: invoke('customers:list'),
  saveCustomer: invoke('customers:save'),
  deleteCustomer: invoke('customers:delete'),
  customerHistory: invoke('customers:history'),
  products: invoke('catalog:list'),
  saveProduct: invoke('catalog:save'),
  deleteProduct: invoke('catalog:delete'),
  movements: invoke('stock:movements'),
  moveStock: invoke('stock:move'),
  vehicles: invoke('vehicles:list'),
  saveVehicle: invoke('vehicles:save'),
  deleteVehicle: invoke('vehicles:delete'),
  sales: invoke('sales:list'),
  saleDetail: invoke('sales:detail'),
  createSale: invoke('sales:create'),
  voidSale: invoke('sales:void'),
  collectPayment: invoke('payments:collect'),
  reversePayment: invoke('payments:reverse'),
  expenses: invoke('expenses:list'),
  saveExpense: invoke('expenses:save'),
  deleteExpense: invoke('expenses:delete'),
  report: invoke('reports:get'),
  exportReport: invoke('reports:export'),
  settings: invoke('settings:get'),
  saveSettings: invoke('settings:save'),
  users: invoke('users:list'),
  createUser: invoke('users:create'),
  toggleUser: invoke('users:toggle'),
  audit: invoke('audit:list'),
  backupStatus: invoke('backup:status'),
  createBackup: invoke('backup:create'),
  restoreBackup: invoke('backup:restore'),
  openDataFolder: invoke('system:open-data-folder'),
  onRestored: callback => {
    const listener = () => callback();
    ipcRenderer.on('auth:restored', listener);
    return () => ipcRenderer.removeListener('auth:restored', listener);
  }
}));
