import React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

const EVENT_ICONS = {
  info: { icon: Info, style: "text-[#648CFF] bg-[#648CFF]/15" },
  success: { icon: CheckCircle2, style: "text-[#45D6C5] bg-[#45D6C5]/15" },
  warning: { icon: AlertTriangle, style: "text-[#F5B85B] bg-[#F5B85B]/15" },
};

export default function RecentActivity({ activities = [] }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#E5ECF5]">Recent Activity</h3>
        <p className="text-xs text-[#8E9FB8]">
          Live monitoring checks and alert events from the database
        </p>
      </div>

      {activities.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-white/[0.08] bg-[#0B1221] p-6 text-center">
          <p className="text-xs font-medium text-[#8E9FB8]">
            No data available yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06]">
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
                    <p className="text-sm font-medium text-[#E5ECF5]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#8E9FB8]">{item.detail}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs text-[#6F829E]">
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
