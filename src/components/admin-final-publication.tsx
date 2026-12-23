"use client";

import { ExternalLink, LoaderCircle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { StatusPill, Surface } from "@/components/site-ui";
import { pickTeamFinalOutcomeLabel } from "@/lib/competition";
import type { FinalPublicationStatus } from "@/lib/final-results";
import type { Locale } from "@/types/site";

const endpoint = "/api/admin/round-3/final-results";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45";

export function AdminFinalPublication({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const [status, setStatus] = useState<FinalPublicationStatus | null>(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal });
        if (!response.ok) throw new Error();
        const data: FinalPublicationStatus = await response.json();
        if (!signal.aborted) setStatus(data);
      } catch {
        if (!signal.aborted) {
          setStatus(null);
          setLoadFailed(true);
        }
      } finally {
        if (!signal.aborted) setBusy(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [revision]);

  function refresh(error = "") {
    setBusy(true);
    setActionError(error);
    setLoadFailed(false);
    setRevision((current) => current + 1);
  }

  const published = status?.published;
  const finalists = status?.finalists ?? [];
  const placements = finalists.flatMap(({ id, finalOutcome }) =>
    finalOutcome && finalOutcome !== "emerging-team" ? [{ id, outcome: finalOutcome }] : [],
  );
  const canPublish = status?.ready && placements.length === 5;
  const missingPublishedTeam = published?.placements.some(({ id }) => !finalists.some((team) => team.id === id));

  async function changePublication() {
    if (busy || (!published && !canPublish)) return;
    const prompt = published
      ? en
        ? "Unpublish all five results? Visitors will see the pending announcement again. Draft placements will be kept."
        : "Gỡ kết quả của cả 5 đội? Trang kết quả sẽ trở về trạng thái chờ công bố. Thứ hạng đã nhập vẫn được giữ lại."
      : en
        ? "Publish these five placements on the Final Results page for everyone, including signed-out visitors?"
        : "Công bố thứ hạng của 5 đội trên trang Kết quả chung kết cho tất cả mọi người, kể cả khách chưa đăng nhập?";
    if (!window.confirm(prompt)) return;

    setBusy(true);
    setActionError("");
    let error = "";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(published
          ? { action: "unpublish", publishedAt: published.publishedAt }
          : { action: "publish", placements }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 409) {
        error = en
          ? "The standings changed or are incomplete. Review the latest results before trying again."
          : "Thứ hạng đã thay đổi hoặc chưa đầy đủ. Hãy kiểm tra kết quả mới nhất trước khi thử lại.";
      } else if (!response.ok || !result?.ok) {
        error = result?.error || (en ? "Could not update final results." : "Không thể cập nhật kết quả chung kết.");
      }
    } catch {
      error = en
        ? "Connection interrupted. Check the publication status before trying again."
        : "Kết nối bị gián đoạn. Hãy kiểm tra trạng thái công bố trước khi thử lại.";
    }
    refresh(error);
  }

  return (
    <Surface className="space-y-4 px-5 py-5 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-semibold theme-text-strong">
            {en ? "Final standings" : "Kết quả chung kết"}
          </h2>
          {status ? (
            <StatusPill tone={published ? "success" : canPublish ? "info" : "default"}>
              {published
                ? (en ? "Published" : "Đã công bố")
                : canPublish
                  ? (en ? "Ready to publish" : "Sẵn sàng công bố")
                  : (en ? "Draft" : "Bản nháp")}
            </StatusPill>
          ) : null}
        </div>
        <button type="button" onClick={() => refresh()} disabled={busy} className={`theme-button-secondary ${buttonClass}`}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
          {en ? "Refresh" : "Làm mới"}
        </button>
      </div>
      {actionError ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-200">{actionError}</p> : null}
      {loadFailed ? (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-200">
          {en ? "Could not load the publication status. Try refreshing." : "Không thể tải trạng thái công bố. Vui lòng làm mới."}
        </p>
      ) : null}
      {status ? (
        <>
          <p role="status" className="text-sm leading-6 theme-text-muted">
            {published ? (
              <>
                {en ? "Published " : "Đã công bố lúc "}
                <time dateTime={published.publishedAt}>
                  {new Intl.DateTimeFormat(en ? "en-US" : "vi-VN", {
                    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
                  }).format(new Date(published.publishedAt))}
                </time>
                {en
                  ? ". To replace these results, unpublish them first, then review and publish the new placements."
                  : ". Để thay đổi thứ hạng đã công bố, hãy gỡ kết quả, kiểm tra và công bố lại."}
              </>
            ) : finalists.length < 5 ? (
              en ? "Waiting for all five Round 2 finalists." : "Đang chờ danh sách 5 đội vào chung kết từ Vòng 2."
            ) : (
              en
                ? "Assign one champion, one runner-up, one third place and two fourth places. After editing a team, refresh this list."
                : "Chọn 1 Quán quân, 1 Á quân, 1 Quý quân và 2 đội đồng hạng 4. Sau khi chỉnh sửa đội, hãy làm mới danh sách."
            )}
          </p>
          {missingPublishedTeam ? (
            <p role="alert" className="text-sm text-amber-700 dark:text-amber-200">
              {en
                ? "The finalist list has changed. At least one published team is missing from the review below."
                : "Danh sách đội chung kết đã thay đổi. Ít nhất một đội đã công bố không còn trong danh sách dưới đây."}
            </p>
          ) : null}
          {finalists.length ? (
            <ul className="text-sm">
              {finalists.map((team) => {
                const official = published?.placements.find(({ id }) => id === team.id)?.outcome;
                return (
                  <li key={team.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t py-3 theme-border">
                    <div className="min-w-0 flex-1 basis-48 wrap-anywhere font-semibold theme-text-strong">
                      {team.name} <span className="font-normal theme-text-soft">#{team.tag}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                      <span className="theme-text-muted">
                        {published ? (en ? "Draft · " : "Bản nháp · ") : null}
                        {team.finalOutcome ? pickTeamFinalOutcomeLabel(locale, team.finalOutcome) : en ? "Unassigned" : "Chưa xếp hạng"}
                      </span>
                      {published ? (
                        <span className="font-medium theme-text-strong">
                          {en ? "Published · " : "Đã công bố · "}
                          {official ? pickTeamFinalOutcomeLabel(locale, official) : "—"}
                        </span>
                      ) : null}
                      <Link
                        href={`/admin/teams/${team.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold theme-accent hover:underline"
                        aria-label={en ? `Edit ${team.name} in a new tab` : `Chỉnh sửa đội ${team.name} trong thẻ mới`}
                      >
                        {en ? "Edit team" : "Sửa đội"} <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/competition/final-results" className="text-sm font-semibold theme-accent hover:underline">
              {en ? "View public results" : "Xem trang kết quả công khai"}
            </Link>
            <button
              type="button"
              disabled={busy || (!published && !canPublish)}
              onClick={() => void changePublication()}
              className={`${published ? "theme-button-danger" : "theme-button-primary"} ${buttonClass}`}
            >
              {published ? (en ? "Unpublish results" : "Gỡ kết quả") : (en ? "Publish results" : "Công bố kết quả")}
            </button>
          </div>
        </>
      ) : null}
    </Surface>
  );
}
