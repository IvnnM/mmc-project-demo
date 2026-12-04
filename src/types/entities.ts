/// PhilGEPS Procurement Tracker — entity and session types

export type Role = 'SuperAdmin' | 'Viewer';

export type ProjectStatus = 'Pending' | 'Ongoing' | 'Delivered' | 'Completed' | 'Cancelled';

export type DeliveryStatus =
  | 'Pending'
  | 'At Warehouse'
  | 'Out for Delivery'
  | 'Confirmed';

export type StockType = 'IN' | 'OUT';

export interface Session {
  userId: number;
  role: Role;
  loggedInAt: string;
  expiresAt: string;
}

export interface Project {
  id: number;
  refNo: string;
  name: string;
  agency: string;
  contractAmount: number;
  abc: number;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  keystage: boolean;
  createdAt?: string;
}

export interface Package {
  id: number;
  projectId: number;
  num: number;
  width: number;
  height: number;
  length: number;
  qrCode: string;
  createdAt: string;
}

export interface Item {
  id: number;
  projectId: number;
  packageId: number;
  name: string;
  unit: string;
  quantity: number;
  unitCost: number;
  createdAt: string;
}

export interface Delivery {
  id: number;
  projectId: number;
  deliveryNo: string;
  expectedDate: string;
  status: DeliveryStatus;
  packageIds: number[];
  /** Number of copies of each package included in the delivery. */
  packageQuantities?: Record<number, number>;
  qrCode: string;
  confirmationToken: string;
  confirmedAt?: string;
  confirmationPhoto?: string;
  stockDeductedAt?: string;
}

export interface StockTransaction {
  id: number;
  projectId: number;
  packageId: number;
  itemId: number;
  type: StockType;
  quantity: number;
  packageCount?: number;
  reference: string;
  createdAt: string;
}
