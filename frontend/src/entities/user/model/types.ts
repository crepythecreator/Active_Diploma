export interface StudentProfile {
  course: number;
  groupName: string;
  points: number;
}

export interface OrganizerProfile {
  department: string;
}

/** Свой профиль (GET /profile): общие поля + профиль студента и/или организатора */
export interface Profile {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: ("STUDENT" | "ORGANIZER" | "ADMIN")[];
  studentProfile: StudentProfile | null;
  organizerProfile: OrganizerProfile | null;
}

export type ProfileUpdate = Partial<Pick<Profile, "firstName" | "lastName">> & {
  studentProfile?: Partial<Pick<StudentProfile, "course" | "groupName">>;
  organizerProfile?: Partial<OrganizerProfile>;
};
