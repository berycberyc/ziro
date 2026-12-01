"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { SessionDetail } from "@/lib/sessions";

type Student = { id: string; full_name: string };

// Офлайн тіркелу БАРЛЫҚ сессияға уақытша жабық — қайта ашу үшін false қойыңыз.
// Бір сессияға ғана жабу үшін: test_sessions.offline_closed = true.
export const OFFLINE_CLOSED = false;

export default function BookingForm({
  session,
  students,
  parentId,
  onClose,
  onBooked,
}: {
  session: SessionDetail;
  students: Student[];
  parentId: string;
  onClose: () => void;
  onBooked: () => void;
}) {
  const [studentId, setStudentId] = useState("");
  const [testTypeId, setTestTypeId] = useState("");
  const offlineClosed = OFFLINE_CLOSED || session.offlineClosed;
  const [format, setFormat] = useState<"offline" | "online">(offlineClosed ? "online" : "offline");
  const [offerChecked, setOfferChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [duplicateError, setDuplicateError] = useState(false);
  const [bookedWaitingPayment, setBookedWaitingPayment] = useState(false);
  const [alreadyBookedIds, setAlreadyBookedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    async function checkExisting() {
      const { data } = await supabase
        .from("registrations")
        .select("student_id")
        .eq("test_session_id", session.id)
        .in("student_id", students.map((s) => s.id));
      setAlreadyBookedIds(new Set((data ?? []).map((r) => r.student_id)));
    }
    if (students.length > 0) checkExisting();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(false);
    setDuplicateError(false);

    const { error } = await supabase.from("registrations").insert({
      parent_id: parentId,
      student_id: studentId,
      test_session_id: session.id,
      test_type_id: testTypeId,
      format: offlineClosed ? "online" : format,
      payment_status: "pending",
    });

    setLoading(false);
    if (error) {
      if (error.code === "23505") {
        // unique violation — this student already has a booking for this trial test
        setDuplicateError(true);
      } else {
        setError(true);
      }
      return;
    }
    setBookedWaitingPayment(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6">
        <h2 className="font-display text-lg font-bold text-ink">
          {session.titleKk} / {session.titleRu}
        </h2>

        {bookedWaitingPayment ? (
          <div className="mt-4 flex flex-col gap-4">
            <div className="rounded-xl bg-parent-soft px-4 py-3 text-sm text-parent">
              Брондау сәтті өтті!
            </div>
            <div className="rounded-xl bg-parchment px-4 py-3 text-sm leading-relaxed text-ink/70">
              Төлеу үшін «Брондаулар» бөліміне өтіңіз — сол жерде осы брондаудың Kaspi QR-коды және
              төлейтін сома көрсетіледі. Төлегеннен кейін сол жерден түбіртекті жіберіңіз.
            </div>
            <button
              onClick={onBooked}
              className="focus-ring rounded-full bg-gold px-4 py-2.5 text-sm font-bold text-ink shadow-[0_6px_16px_rgba(198,154,58,0.28)] transition-transform hover:-translate-y-0.5"
            >
              Түсінікті
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink/70">Оқушы</label>
            <select
              required
              className="focus-ring w-full rounded-xl border border-ink/15 px-3 py-2 text-sm"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="">Таңдаңыз</option>
              {students.map((s) => (
                <option key={s.id} value={s.id} disabled={alreadyBookedIds.has(s.id)}>
                  {s.full_name}
                  {alreadyBookedIds.has(s.id) ? " (тіркелген)" : ""}
                </option>
              ))}
            </select>
            {students.length === 0 && (
              <p className="mt-1 text-xs text-ink/50">
                Алдымен &quot;Ученик&quot; бөлімінде баланы қосыңыз.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink/70">Тест түрі</label>
            <select
              required
              className="focus-ring w-full rounded-xl border border-ink/15 px-3 py-2 text-sm"
              value={testTypeId}
              onChange={(e) => setTestTypeId(e.target.value)}
            >
              <option value="">Таңдаңыз</option>
              {session.testTypes.map((tt) => (
                <option key={tt.id} value={tt.id}>
                  {tt.nameKk} / {tt.nameRu} — {tt.price.toLocaleString("ru-RU")} ₸
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink/70">Формат</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormat("offline")}
                disabled={offlineClosed}
                className={`focus-ring flex-1 rounded-xl border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                  format === "offline"
                    ? "border-parent bg-parent-soft text-parent"
                    : "border-ink/15 text-ink/70"
                }`}
              >
                Офлайн{offlineClosed && " (жабық)"}
              </button>
              <button
                type="button"
                onClick={() => setFormat("online")}
                className={`focus-ring flex-1 rounded-xl border px-3 py-2 text-sm font-medium ${
                  format === "online"
                    ? "border-parent bg-parent-soft text-parent"
                    : "border-ink/15 text-ink/70"
                }`}
              >
                Онлайн
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs leading-relaxed text-ink/70">
            <input
              type="checkbox"
              checked={offerChecked}
              onChange={(e) => setOfferChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <span>
              Мен{" "}
              <Link href="/oferta" target="_blank" className="font-semibold text-parent underline">
                жария оферта
              </Link>{" "}
              шарттарын оқыдым және келісемін.
            </span>
          </label>

          {error && <p className="text-sm text-red-600">Қате шықты, қайта көріңіз.</p>}
          {duplicateError && (
            <p className="text-sm text-red-600">
              Бұл оқушы осы байқау тестке бұрын тіркелген. Бір оқушы бір байқау тестке тек бір рет
              тіркеле алады.
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="focus-ring flex-1 rounded-full border border-ink/15 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5"
            >
              Бас тарту
            </button>
            <button
              type="submit"
              disabled={loading || students.length === 0 || !offerChecked}
              className="focus-ring flex-1 rounded-full bg-parent px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              Төлеу
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
