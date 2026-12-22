export interface PackageItem {
  id: string;
  packageId: string;
  serviceId: string;
  quantity: number;
  sortOrder: number;
}

export interface Package {
  id: string;
  businessId: string;
  name: string;
  slug: string;
  description: string | null;
  priceMinor: number;
  salePriceMinor: number | null;
  validityDays: number | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  items: PackageItem[];
}

export interface CreatePackageItemInput {
  serviceId: string;
  quantity?: number;
  sortOrder?: number;
}

export interface CreatePackageInput {
  name: string;
  description?: string;
  priceMinor: number;
  salePriceMinor?: number;
  validityDays?: number;
  imageUrl?: string;
  items: CreatePackageItemInput[];
}

export type UpdatePackageInput = Partial<CreatePackageInput>;
