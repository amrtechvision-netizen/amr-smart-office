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
        if (
          onClick &&
          (e.key === "Enter" || e.key === " ")
        ) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`w-full min-w-0 rounded-2xl bg-gradient-to-r ${color} p-4 sm:p-5 lg:p-6 shadow-xl ${
        onClick
          ? "cursor-pointer transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-2xl"
          : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">

        <div className="min-w-0">
          <p className="text-sm sm:text-base text-white/80 break-words">
            {title}
          </p>

          <h2 className="mt-2 sm:mt-3 text-3xl sm:text-4xl font-bold text-white break-words">
            {value}
          </h2>

          {onClick && (
            <p className="mt-2 text-xs text-white/70">
              Click to view details →
            </p>
          )}
        </div>

        <div className="shrink-0 rounded-xl bg-white/20 p-3 sm:p-4 text-2xl sm:text-3xl">
          {icon}
        </div>

      </div>
    </div>
  );
}