import React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import DemoBadge from "../common/DemoBadge";
import { DEMO_RECENT_ACTIVITY } from "../../utils/demoData";

const EVENT_ICONS = {
  info: { icon: Info, style: "text-blue-400 bg-blue-500/15" },
  success: { icon: CheckCircle2, style: "text-emerald-400 bg-emerald-500/15" },
  warning: { icon: AlertTriangle, style: "text-amber-400 bg-amber-500/15" },
};

export default function RecentActivity() {
  return (
    <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
          <p className="text-xs text-slate-400">
            Sample platform events (illustrative Week 1 placeholders)
          </p>
        </div>
        <DemoBadge label="Sample Events" />
      </div>

      <div className="divide-y divide-[#263244]">
        {DEMO_RECENT_ACTIVITY.map((item) => {
          const config = EVENT_ICONS[item.type] || EVENT_ICONS.info;
          const Icon = config.icon;
          return (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.style}`}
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
                {item.time}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
