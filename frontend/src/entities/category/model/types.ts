export interface Category {
  id: string;
  name: string;
}

export interface ResponsibleOrganizer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
}

export interface AdminCategory extends Category {
  responsible: ResponsibleOrganizer | null;
}

export interface CategoryOrganizer {
  id: string;
  firstName: string;
  lastName: string;
  login: string;
  email: string;
}
