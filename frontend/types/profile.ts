export interface UserProfile {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  avatarUrl: string | null;
  designation: string;
  specialization: string;
  location: string;
  experienceLevel: string;
  bio: string;
  interests: string;
  role: string;
  field: string;
  locationVisible: boolean;
  availability: string;
  userType: UserAccountType;
  profileVisibility: ProfileVisibilityEnum;
}

export type UserAccountType =
  | 'STUDENT'
  | 'PROFESSIONAL'
  | 'CREATOR'
  | 'RESEARCHER'
  | 'RECRUITER';

export type ProfileVisibilityEnum =
  | 'PUBLIC'
  | 'PRIVATE'
  | 'CONNECTIONS_ONLY';

export interface UpdateProfileFormData {
  name?: string;
  bio?: string | null;
  role?: string | null;
  field?: string | null;
  location?: string | null;
  locationVisible?: boolean;
  availability?: string | null;
  userType?: UserAccountType;
  avatarUrl?: string | null;
  profileVisibility?: ProfileVisibilityEnum;
  image?: import('@/services/users').UserImageInput;
}

export interface ProfileFormData {
  name: string;
  role: string;
  location: string;
  bio: string;
  visibleInDiscover: boolean;
}

export interface ProfileVisibility {
  visibleInDiscover: boolean;
}

export interface ProfileChecklistItem {
  label: string;
  completed: boolean;
}

export interface ProfileChecklist {
  items: ProfileChecklistItem[];
  completedCount: number;
  totalCount: number;
  completionPercentage: number;
}

export interface ProfileStats {
  skills: number;
  projects: number | null;
}

export interface ProfileOverview {
  stats: ProfileStats;
}
