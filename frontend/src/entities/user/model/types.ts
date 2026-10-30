/** Уровень активиста; пороги задаёт сервер (backend/src/config/levels.ts) */
export interface ActivistLevel {
  name: string;
  minPoints: number;
  /** Порядковый номер с 1: «Активист · уровень 3» */
  number: number;
}

export interface StudentProfile {
  course: number;
  groupName: string;
  points: number;
  /** Посещённые мероприятия */
  eventsCount: number;
  /** Часы участия по посещённым мероприятиям (не больше 8 ч на день) */
  helpHours: number;
  level: ActivistLevel;
  /** null - максимальный уровень */
  nextLevel: ActivistLevel | null;
}

export interface OrganizerProfile {
  department: string;
}

/** Разделы уведомлений, которые можно отключить (как на сервере: config/notificationTopics.ts) */
export type NotificationTopic = "messages" | "registrations" | "events";

/** Свой профиль (GET /profile): общие поля + профиль студента и/или организатора */
/** Кадр фото: центр (доли ширины и высоты исходника) и увеличение (1 - квадрат во всю короткую сторону) */
export interface AvatarCrop {
  cx: number;
  cy: number;
  zoom: number;
}

/** PUT /profile/avatar: готовый кадр, исходник (без него - перекадрирование прежнего) и кадр на исходнике */
export interface AvatarUpload {
  file: Blob;
  original?: Blob;
  crop: AvatarCrop;
}

export interface Profile {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: ("STUDENT" | "ORGANIZER" | "ADMIN")[];
  /** Фото профиля; null - инициалы */
  avatarUrl: string | null;
  /** Исходник фото и кадр на нём - для «Изменить»; у старых фото исходника может не быть */
  avatarOriginalUrl: string | null;
  avatarCrop: AvatarCrop | null;
  studentProfile: StudentProfile | null;
  organizerProfile: OrganizerProfile | null;
  /** Включены ли разделы уведомлений; отключённые не приходят */
  notificationSettings: Record<NotificationTopic, boolean>;
}

export type ProfileUpdate = Partial<Pick<Profile, "firstName" | "lastName">> & {
  studentProfile?: Partial<Pick<StudentProfile, "course" | "groupName">>;
  organizerProfile?: Partial<OrganizerProfile>;
  notificationSettings?: Partial<Profile["notificationSettings"]>;
};

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}
