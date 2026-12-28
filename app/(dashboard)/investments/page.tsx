"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ReceiptText,
  PlusCircle,
  X,
  TrendingUp,
  RefreshCw,
  Copy,
} from "lucide-react";
import InvestmentDashboardTab from "@/components/investments/InvestmentDashboardTab";
import InvestmentTransactionsTab from "@/components/investments/InvestmentTransactionsTab";
import InvestmentFormPanel, {
  InvestmentPayload,
} from "@/components/investments/InvestmentFormPanel";
import {
  Investment,
  InvestmentTypeOption,
  isInvestmentActive,
} from "@/components/investments/types";

type ActiveTab = "dashboard" | "transactions" | "add";

export default function InvestmentsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [investmentTypes, setInvestmentTypes] = useState<InvestmentTypeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Edit modal state
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null);

  // Reinvest / Copy modal state (creates a brand-new investment)
  const [draftModal, setDraftModal] = useState<{
    mode: "reinvest" | "copy";
    key: string;
    data: Omit<Investment, "_id">;
  } | null>(null);

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (editingInvestment || draftModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [editingInvestment, draftModal]);

  async function loadAllData() {
    try {
      setLoading(true);
      const [invRes, typesRes] = await Promise.all([
        fetch("/api/investments"),
        fetch("/api/investment-types"),
      ]);

      const invData = invRes.ok ? await invRes.json() : [];
      const typesData = typesRes.ok ? await typesRes.json() : [];

      setInvestments(Array.isArray(invData) ? invData : []);
      setInvestmentTypes(Array.isArray(typesData) ? typesData : []);
    } catch (error) {
      console.error("Error loading investments:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleStatus(inv: Investment) {
    const nextIsActive = !isInvestmentActive(inv);
    try {
      setTogglingId(inv._id);
      const res = await fetch(`/api/investments/${inv._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextIsActive }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to update investment status.");
        return;
      }

      setInvestments((prev) =>
        prev.map((item) =>
          item._id === inv._id ? { ...item, isActive: nextIsActive } : item
        )
      );
    } catch (error) {
      console.error(error);
      alert("Something went wrong updating status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleToggleFdInterest(inv: Investment) {
    const nextAutoFd = inv.autoFdInterest === false;
    try {
      setTogglingId(inv._id);
      const res = await fetch(`/api/investments/${inv._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoFdInterest: nextAutoFd }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to toggle Fixed Deposit daily interest.");
        return;
      }

      setInvestments((prev) =>
        prev.map((item) =>
          item._id === inv._id ? { ...item, autoFdInterest: nextAutoFd } : item
        )
      );
    } catch (error) {
      console.error(error);
      alert("Something went wrong updating Fixed Deposit daily interest.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleToggleEntryDone(
    inv: Investment,
    kind: "sub" | "interest",
    entryId: string,
    nextIsDone: boolean
  ) {
    try {
      setTogglingId(inv._id);
      const res = await fetch(`/api/investments/${inv._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toggleEntry: { kind, entryId, isDone: nextIsDone },
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to update entry status.");
        return;
      }

      const key = kind === "sub" ? "subInvestments" : "interests";
      setInvestments((prev) =>
        prev.map((item) => {
          if (item._id !== inv._id) return item;
          return {
            ...item,
            [key]: (item[key] || []).map((entry) =>
              entry._id === entryId ? { ...entry, isDone: nextIsDone } : entry
            ),
          };
        })
      );
    } catch (error) {
      console.error(error);
      alert("Something went wrong updating entry status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleCreateInvestment(payload: InvestmentPayload) {
    try {
      setSaving(true);
      const res = await fetch("/api/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to add investment.");
        return;
      }

      await loadAllData();
      setActiveTab("transactions");
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function makeFreshEntryId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function handleOpenReinvest(inv: Investment) {
    const startAmt =
      inv.endAmount !== null &&
      inv.endAmount !== undefined &&
      Number(inv.endAmount) > 0
        ? Number(inv.endAmount)
        : inv.currentValue !== null &&
          inv.currentValue !== undefined &&
          Number(inv.currentValue) > 0
        ? Number(inv.currentValue)
        : Number(inv.amount) || 0;

    setDraftModal({
      mode: "reinvest",
      key: `reinvest-${inv._id}-${Date.now()}`,
      data: {
        name: inv.name || "",
        startDate: inv.endDate || new Date().toISOString(),
        amount: startAmt,
        type: inv.type,
        isActive: true,
        autoFdInterest: inv.autoFdInterest !== false,
        currentValue: null,
        endDate: null,
        endAmount: null,
        description: inv.description || "",
        subInvestments: [],
        interests: [],
      },
    });
  }

  function handleOpenCopy(inv: Investment) {
    setDraftModal({
      mode: "copy",
      key: `copy-${inv._id}-${Date.now()}`,
      data: {
        name: inv.name || "",
        startDate: inv.startDate,
        amount: inv.amount,
        type: inv.type,
        isActive: isInvestmentActive(inv),
        autoFdInterest: inv.autoFdInterest !== false,
        currentValue: inv.currentValue ?? null,
        endDate: inv.endDate ?? null,
        endAmount: inv.endAmount ?? null,
        description: inv.description || "",
        subInvestments: (inv.subInvestments || []).map((s) => ({
          ...s,
          _id: makeFreshEntryId(),
        })),
        interests: (inv.interests || []).map((i) => ({
          ...i,
          _id: makeFreshEntryId(),
        })),
      },
    });
  }

  async function handleCreateFromDraftModal(payload: InvestmentPayload) {
    try {
      setSaving(true);
      const res = await fetch("/api/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to create investment.");
        return;
      }

      setDraftModal(null);
      await loadAllData();
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateInvestment(payload: InvestmentPayload) {
    if (!editingInvestment) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/investments/${editingInvestment._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to update investment.");
        return;
      }

      setEditingInvestment(null);
      await loadAllData();
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteInvestment(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this investment and all its sub-investments/interest entries?"
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/investments/${id}`, { method: "DELETE" });
      if (!res.ok) {
        alert("Failed to delete investment.");
        return;
      }
      await loadAllData();
    } catch (error) {
      console.error(error);
      alert("Something went wrong.");
    }
  }

  async function handleAddType(name: string): Promise<boolean> {
    try {
      const res = await fetch("/api/investment-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Could not add type.");
        return false;
      }

      const data = await res.json();
      if (data.type) {
        setInvestmentTypes((prev) => [...prev, data.type]);
      } else {
        await loadAllData();
      }
      return true;
    } catch (error) {
      console.error(error);
      alert("Failed to add investment type.");
      return false;
    }
  }

  async function handleDeleteType(typeOpt: InvestmentTypeOption) {
    const confirmed = window.confirm(`Delete investment type "${typeOpt.name}"?`);
    if (!confirmed) return;

    try {
      const res = await fetch(
        `/api/investment-types?id=${encodeURIComponent(typeOpt._id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        alert("Failed to delete investment type.");
        return;
      }
      setInvestmentTypes((prev) => prev.filter((t) => t._id !== typeOpt._id));
    } catch (error) {
      console.error(error);
      alert("Failed to delete investment type.");
    }
  }

  const tabs: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "transactions", label: "Transactions", icon: ReceiptText },
    { id: "add", label: "Add New Investment", icon: PlusCircle },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 pb-24 sm:space-y-8 sm:p-6 sm:pb-8 md:p-8">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Investments
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500 sm:mt-2">
            Monitor active returns, manage investment transactions, and log new holdings.
          </p>
        </div>

        {/* 3-PART SECTION SWITCHER */}
        <div className="flex rounded-2xl bg-slate-200/70 p-1.5 sm:inline-flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all sm:flex-initial sm:px-4 sm:text-sm ${
                  isActive
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon
                  size={16}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? "text-indigo-600" : "text-slate-400"}
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BODY */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-20 text-slate-500 shadow-sm ring-1 ring-slate-900/5">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-3 text-sm font-bold">Loading investments...</p>
        </div>
      ) : (
        <>
          {activeTab === "dashboard" && (
            <InvestmentDashboardTab
              investments={investments}
              togglingId={togglingId}
              onToggleStatus={handleToggleStatus}
              onToggleFdInterest={handleToggleFdInterest}
              onToggleEntryDone={handleToggleEntryDone}
              onEdit={(inv) => setEditingInvestment(inv)}
              onReinvest={handleOpenReinvest}
              onCopy={handleOpenCopy}
              onDelete={handleDeleteInvestment}
              onGoToAdd={() => setActiveTab("add")}
            />
          )}

          {activeTab === "transactions" && (
            <InvestmentTransactionsTab
              investments={investments}
              investmentTypes={investmentTypes}
              togglingId={togglingId}
              onToggleStatus={handleToggleStatus}
              onToggleFdInterest={handleToggleFdInterest}
              onEdit={(inv) => setEditingInvestment(inv)}
              onReinvest={handleOpenReinvest}
              onCopy={handleOpenCopy}
              onDelete={handleDeleteInvestment}
              onGoToAdd={() => setActiveTab("add")}
            />
          )}

          {activeTab === "add" && (
            <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
              <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/50 px-6 py-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <TrendingUp size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Add New Investment
                  </h2>
                  <p className="text-xs font-medium text-slate-500">
                    Enter investment name, core details, status, and optional sub-investments or interest entries.
                  </p>
                </div>
              </div>
              <div className="p-6 sm:p-8">
                <InvestmentFormPanel
                  investmentTypes={investmentTypes}
                  saving={saving}
                  onSubmit={handleCreateInvestment}
                  onAddType={handleAddType}
                  onDeleteType={handleDeleteType}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* EDIT INVESTMENT MODAL */}
      {editingInvestment && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setEditingInvestment(null);
            }
          }}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl ring-1 ring-slate-900/5 sm:max-h-[88vh] sm:rounded-3xl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex w-full justify-center bg-white pb-1 pt-4 sm:hidden">
              <div className="h-1.5 w-12 rounded-full bg-slate-200" />
            </div>

            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-6 py-4 sm:bg-slate-50/50 sm:px-8 sm:py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <TrendingUp size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Edit Investment
                  </h2>
                  <p className="text-xs font-medium text-slate-500">
                    Update name, status, Fixed Deposit daily return, sub-investments, or interest entries
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingInvestment(null)}
                className="rounded-full bg-slate-50 p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 sm:bg-transparent"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-6 py-6 sm:p-8">
              <InvestmentFormPanel
                key={editingInvestment._id}
                initialData={editingInvestment}
                investmentTypes={investmentTypes}
                saving={saving}
                onSubmit={handleUpdateInvestment}
                onCancel={() => setEditingInvestment(null)}
                onAddType={handleAddType}
                onDeleteType={handleDeleteType}
              />
            </div>
          </div>
        </div>
      )}

      {/* REINVEST / COPY INVESTMENT MODAL */}
      {draftModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setDraftModal(null);
            }
          }}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl ring-1 ring-slate-900/5 sm:max-h-[88vh] sm:rounded-3xl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex w-full justify-center bg-white pb-1 pt-4 sm:hidden">
              <div className="h-1.5 w-12 rounded-full bg-slate-200" />
            </div>

            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-6 py-4 sm:bg-slate-50/50 sm:px-8 sm:py-5">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${
                    draftModal.mode === "reinvest"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-indigo-50 text-indigo-600"
                  }`}
                >
                  {draftModal.mode === "reinvest" ? (
                    <RefreshCw size={18} strokeWidth={2.5} />
                  ) : (
                    <Copy size={18} strokeWidth={2.5} />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {draftModal.mode === "reinvest"
                      ? "Reinvest Investment"
                      : "Copy Investment"}
                  </h2>
                  <p className="text-xs font-medium text-slate-500">
                    {draftModal.mode === "reinvest"
                      ? "Prefilled with End Amount as Start Amount & End Date as Start Date — edit any field before saving."
                      : "Copied all investment details (new ID) — edit any field before saving."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setDraftModal(null)}
                className="rounded-full bg-slate-50 p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 sm:bg-transparent"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-6 py-6 sm:p-8">
              <InvestmentFormPanel
                key={draftModal.key}
                initialData={draftModal.data}
                submitLabel={
                  draftModal.mode === "reinvest"
                    ? "Create Reinvestment"
                    : "Create Copy"
                }
                investmentTypes={investmentTypes}
                saving={saving}
                onSubmit={handleCreateFromDraftModal}
                onCancel={() => setDraftModal(null)}
                onAddType={handleAddType}
                onDeleteType={handleDeleteType}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
