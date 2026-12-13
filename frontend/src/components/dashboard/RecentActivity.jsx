import React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

const EVENT_ICONS = {
  info: { icon: Info, style: "text-[#087E8B] bg-[#087E8B]/10" },
  success: { icon: CheckCircle2, style: "text-[#159B72] bg-[#159B72]/10" },
  warning: { icon: AlertTriangle, style: "text-[#B7791F] bg-[#E5A33D]/15" },
};

export default function RecentActivity({ activities = [] }) {
  return (
    <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#172B3A]">
          Recent Activity
        </h3>
        <p className="text-xs text-[#718096]">
          Live monitoring checks and alert events from the database
        </p>
      </div>

      {activities.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#E3E9ED] bg-[#F4F7F8] p-6 text-center">
          <p className="text-xs font-medium text-[#718096]">
            No monitoring data available yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E3E9ED]">
          {activities.map((item) => {
            const config = EVENT_ICONS[item.type] || EVENT_ICONS.info;
            const Icon = config.icon;
            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${config.style}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#172B3A]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#718096]">{item.detail}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs text-[#718096]">
                  {new Date(item.time).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
