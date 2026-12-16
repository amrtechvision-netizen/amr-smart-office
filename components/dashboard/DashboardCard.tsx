import { ReactNode } from "react";

interface Props {
  title: string;
  value: number | string;
  icon: ReactNode;
  color: string;
  onClick?: () => void;
}

export default function DashboardCard({
  title,
  value,
  icon,
  color,
  onClick,
}: Props) {
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          onClick();
        }
      }}
      className={`rounded-2xl bg-gradient-to-r ${color} p-6 shadow-xl ${
        onClick
          ? "cursor-pointer transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-2xl"
          : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/80">
            {title}
          </p>

          <h2 className="mt-3 text-4xl font-bold text-white">
            {value}
          </h2>

          {onClick && (
            <p className="mt-2 text-xs text-white/70">
              Click to view details →
            </p>
          )}
        </div>

        <div className="rounded-xl bg-white/20 p-4">
          {icon}
        </div>
      </div>
    </div>
  );
}