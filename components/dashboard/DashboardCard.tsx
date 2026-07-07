import { ReactNode } from "react";

interface Props {
  title: string;
  value: number | string;
  icon: ReactNode;
  color: string;
}

export default function DashboardCard({
  title,
  value,
  icon,
  color,
}: Props) {
  return (
    <div className="bg-slate-900 rounded-xl p-6 shadow-lg hover:shadow-cyan-500/20 transition">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-gray-400 text-sm">{title}</p>

          <h2 className="text-3xl font-bold mt-2 text-white">
            {value}
          </h2>
        </div>

        <div className={`${color} text-4xl`}>
          {icon}
        </div>
      </div>
    </div>
  );
}