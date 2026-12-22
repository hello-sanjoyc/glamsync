export interface Service {
  id: string;
  businessId: string;
  categoryId: string | null;
  name: string;
  slug: string;
  description: string | null;
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  priceMinor: number;
  salePriceMinor: number | null;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  onlineBookable: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CreateServiceInput {
  categoryId?: string;
  name: string;
  description?: string;
  durationMinutes: number;
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  priceMinor: number;
  salePriceMinor?: number;
  imageUrl?: string;
  isFeatured?: boolean;
  onlineBookable?: boolean;
}

export type UpdateServiceInput = Partial<CreateServiceInput>;

export interface ServiceCategory {
  id: string;
  businessId: string;
  name: string;
  sortOrder: number;
  status: string;
}
