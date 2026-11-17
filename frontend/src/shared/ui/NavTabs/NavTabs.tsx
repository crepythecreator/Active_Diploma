import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { NavLink, useLocation, type NavLinkProps } from "react-router-dom";
import styles from "./NavTabs.module.css";

export interface NavTabsProps {
  children: ReactNode;
  /** Высота панели; подчёркивание и центровка текста считаются от неё. По умолчанию 56px */
  height?: number | string;
  /** Пункты делят ширину поровну (мобильная шапка) */
  stretch?: boolean;
  /** Пункты сохраняют удобные отступы и прокручиваются по горизонтали на узком экране. */
  scrollable?: boolean;
  /** Пунктирная линия снизу; в шапке выключается - там своя граница */
  bordered?: boolean;
  /** На сколько px подчёркивание выступает за текст с каждой стороны */
  underlineExtend?: number;
  className?: string;
  "aria-label"?: string;
}

interface Indicator {
  left: number;
  width: number;
}

/** Панель навигации с пунктирной линией снизу и плавно скользящим подчёркиванием активного пункта */
export function NavTabs({
  children,
  height,
  stretch = false,
  scrollable = false,
  bordered = true,
  underlineExtend = 0,
  className,
  ...rest
}: NavTabsProps) {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const [indicator, setIndicator] = useState<Indicator | null>(null);
  // До первого замера анимации нет: подчёркивание появляется сразу под активным пунктом
  const [animated, setAnimated] = useState(false);

  useLayoutEffect(() => {
    const nav = ref.current;
    if (!nav) return;

    const measure = () => {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      // Подчёркивание по ширине текста (а не всего пункта) плюс выступ underlineExtend
      const label = active?.querySelector<HTMLElement>("[data-text]");
      setIndicator(
        active && label
          ? {
              left: active.offsetLeft + label.offsetLeft - underlineExtend,
              width: label.offsetWidth + underlineExtend * 2,
            }
          : null,
      );
    };

    measure();
    if (scrollable) {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (active) {
        const centered = active.offsetLeft + active.offsetWidth / 2 - nav.clientWidth / 2;
        nav.scrollLeft = Math.max(0, Math.min(centered, nav.scrollWidth - nav.clientWidth));
      }
    }
    const frame = requestAnimationFrame(() => setAnimated(true));
    const observer = new ResizeObserver(measure); // шрифт загрузился, изменился размер окна
    observer.observe(nav);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname, children, stretch, scrollable, underlineExtend]);

  const style = {
    ...(height === undefined ? {} : { "--tabs-height": typeof height === "number" ? `${height}px` : height }),
  } as CSSProperties;

  return (
    <nav
      ref={ref}
      className={[styles.tabs, stretch && styles.stretch, scrollable && styles.scrollable, !bordered && styles.borderless, className]
        .filter(Boolean)
        .join(" ")}
      style={style}
      {...rest}
    >
      {children}
      <span
        aria-hidden="true"
        className={[styles.indicator, animated && styles.animated].filter(Boolean).join(" ")}
        style={{
          width: indicator?.width ?? 0,
          transform: `translateX(${indicator?.left ?? 0}px)`,
          opacity: indicator ? 1 : 0,
        }}
      />
    </nav>
  );
}

export interface NavTabProps extends Omit<NavLinkProps, "className" | "children"> {
  children: string;
}

/** Пункт навигации на NavLink: активный - синий и жирный; подчёркивание рисует NavTabs */
export function NavTab({ children, ...rest }: NavTabProps) {
  return (
    <NavLink {...rest} className={({ isActive }) => [styles.tab, isActive && styles.active].filter(Boolean).join(" ")}>
      {/* data-text резервирует ширину жирного начертания, чтобы пункты не «прыгали» при активации */}
      <span className={styles.label} data-text={children}>
        {children}
      </span>
    </NavLink>
  );
}
