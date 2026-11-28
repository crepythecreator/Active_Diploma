export interface Category {
  id: string;
  name: string;
}

export interface OrganizerCategory extends Category {
  canPublishWithoutReview: boolean;
}

export interface ResponsibleOrganizer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
}

export interface AdminCategory extends OrganizerCategory {
  responsible: ResponsibleOrganizer | null;
}

export interface CategoryOrganizer {
  id: string;
  firstName: string;
  lastName: string;
  login: string;
  email: string;
}
