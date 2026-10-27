import type { ComponentType, SVGProps } from "react";
import {
  BoltIcon,
  CalendarIcon,
  ClockIcon,
  CompassIcon,
  FlagIcon,
  FlameIcon,
  HeartHandIcon,
  LockIcon,
  SparkleIcon,
  SunriseIcon,
  TrophyIcon,
} from "@/shared/ui";
import type { AchievementIcon } from "../model/types";

/** Иконки достижений: сервер присылает ключ, рисунок - здесь */
export const ACHIEVEMENT_ICONS: Record<AchievementIcon, ComponentType<SVGProps<SVGSVGElement>>> = {
  flag: FlagIcon,
  calendar: CalendarIcon,
  trophy: TrophyIcon,
  compass: CompassIcon,
  heart: HeartHandIcon,
  clock: ClockIcon,
  sparkle: SparkleIcon,
  flame: FlameIcon,
  sunrise: SunriseIcon,
  bolt: BoltIcon,
  secret: LockIcon,
};
