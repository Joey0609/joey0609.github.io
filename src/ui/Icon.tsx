import { Icon as IconifyIcon, type IconifyIcon as IconData } from "@iconify/react/offline";
import iconData from "../generated/icons.json";
import { iconNames } from "../lib/icon-names";

export function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  const key = iconNames[name as keyof typeof iconNames] || name;
  const icons = iconData as Record<string, IconData>;
  const data = icons[key] || icons[iconNames.external];
  return <IconifyIcon icon={data} className={`ui-icon ${className}`} width={size} height={size} aria-hidden="true" focusable="false" data-icon={key} />;
}
