import React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

const EVENT_ICONS = {
  info: { icon: Info, style: "text-cyan-400 bg-cyan-500/15" },
  success: { icon: CheckCircle2, style: "text-emerald-400 bg-emerald-500/15" },
  warning: { icon: AlertTriangle, style: "text-amber-400 bg-amber-500/15" },
};

export default function RecentActivity({ activities = [] }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-lg shadow-black/20">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
        <p className="text-xs text-slate-400">
          Live monitoring checks and alert events from the database
        </p>
      </div>

      {activities.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-slate-800 bg-[#080E1A] p-6 text-center">
          <p className="text-xs font-medium text-slate-400">
            No data available yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-800">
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
                    <p className="text-sm font-medium text-slate-100">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-400">{item.detail}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs text-slate-500">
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
