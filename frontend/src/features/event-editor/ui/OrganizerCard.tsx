import { useGetProfileQuery } from "@/entities/user";
import { Skeleton } from "@/shared/ui";
import styles from "./DesignStep.module.css";

/** Кто проводит: подразделение, ответственный и почта — так их увидят студенты на странице события */
export function OrganizerCard() {
  const { data: profile, isLoading } = useGetProfileQuery();

  return (
    <section className={styles.organizer} aria-label="Организатор">
      <p className={styles.organizerLabel}>Организатор</p>
      {isLoading || !profile ? (
        <>
          <Skeleton width="70%" height={20} />
          <Skeleton width="50%" height={14} />
        </>
      ) : (
        <>
          <p className={styles.organizerName}>{profile.organizerProfile?.department ?? `${profile.firstName} ${profile.lastName}`}</p>
          <p className={styles.organizerPerson}>
            Ответственный: {profile.firstName} {profile.lastName}
          </p>
          <a className={styles.organizerEmail} href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
        </>
      )}
    </section>
  );
}
