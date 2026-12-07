export interface Category {
  id: string;
  name: string;
}

export interface AdminCategory extends Category {
  canPublishWithoutReview: boolean;
  responsible: ResponsibleOrganizer | null;
}

export interface OrganizerCategory extends Category {
  canPublishWithoutReview: boolean;
  responsibleId: string | null;
}

export interface ResponsibleOrganizer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
}

export interface CategoryOrganizer {
  id: string;
  firstName: string;
  lastName: string;
  login: string;
  email: string;
}
