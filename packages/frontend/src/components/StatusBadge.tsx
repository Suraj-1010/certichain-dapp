"use client";

import React from "react";
import { AlertOctagon, CheckCircle2, Clock, FileQuestion } from "lucide-react";

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case "VALID":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Verified Authentic
        </span>
      );
    case "REVOKED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800">
          <AlertOctagon className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
          Revoked by Issuer
        </span>
      );
    case "EXPIRED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          Credential Expired
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
          <FileQuestion className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          Not Found / Unregistered
        </span>
      );
  }
}
