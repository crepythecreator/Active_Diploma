import type { ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { STATS_PERIODS, type StatsPeriod } from "@/entities/stats";
import { ROUTES } from "@/shared/config";
import { ChipGroup, PageTitle } from "@/shared/ui";
import { useStatsPeriod } from "../model/useStatsPeriod";
import styles from "./AdminHeader.module.css";

const TABS = [
  { to: ROUTES.admin, label: "Обзор", end: true },
  { to: ROUTES.adminGroups, label: "Группы", end: false },
  { to: ROUTES.adminUsers, label: "Пользователи", end: false },
  { to: ROUTES.adminCategories, label: "Направления", end: false },
];

export interface AdminHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Показать выбор периода (разделы статистики) */
  withPeriod?: boolean;
  /** Над заголовком, например «← Все группы» */
  back?: ReactNode;
  /** Действие справа от заголовка, например скачивание отчёта. */
  actions?: ReactNode;
}

/**
 * Шапка раздела администратора: заголовок, вкладки «Обзор / Группы / Пользователи» и выбор периода.
 * Период живёт в адресе и переносится между вкладками; карточка студента относится к «Группам».
 */
export function AdminHeader({ title, description, withPeriod = false, back, actions }: AdminHeaderProps) {
  const { pathname } = useLocation();
  const { period, setPeriod, search } = useStatsPeriod();
  const inGroups = pathname.startsWith(`${ROUTES.admin}/students/`);

  return (
    <header className={styles.root}>
      <nav className={styles.tabs} aria-label="Разделы администратора">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={{ pathname: t.to, search: t.to === ROUTES.adminUsers || t.to === ROUTES.adminCategories ? "" : search }}
            end={t.end}
            className={({ isActive }) =>
              [styles.tab, (isActive || (inGroups && t.to === ROUTES.adminGroups)) && styles.tabActive].filter(Boolean).join(" ")
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      {back}
      <PageTitle eyebrow="Администрирование" title={title} description={description} actions={actions} />
      {withPeriod && (
        <ChipGroup<StatsPeriod> label="Период" value={period} onChange={setPeriod} options={STATS_PERIODS} />
      )}
    </header>
  );
}
