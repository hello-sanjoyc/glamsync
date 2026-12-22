export interface Staff {
  id: string;
  businessId: string;
  userId: string | null;
  displayName: string;
  email: string | null;
  phone: string | null;
  designation: string | null;
  avatarUrl: string | null;
  bio: string | null;
  isBookable: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffInput {
  displayName: string;
  email?: string;
  phone?: string;
  designation?: string;
  bio?: string;
  isBookable?: boolean;
}
