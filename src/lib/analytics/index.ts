/**
 * Provider-neutral analytics.
 *
 * Events carry no personal content: no free text, no answers, no identifiers
 * beyond an optional anonymous session id. Swap the sink by implementing
 * AnalyticsSink and registering it in setSink().
 */

export type AnalyticsEventName =
  | "assessment_started"
  | "assessment_completed"
  | "plan_generated"
  | "activity_started"
  | "activity_completed"
  | "reset_started"
  | "reset_completed"
  | "knowledge_opened"
  | "knowledge_completed"
  | "weekly_review_completed"
  | "account_created";

export type EventProps = Record<string, string | number | boolean>;

export interface AnalyticsSink {
  track(name: AnalyticsEventName, props?: EventProps): void;
}

class ServerBeaconSink implements AnalyticsSink {
  track(name: AnalyticsEventName, props?: EventProps) {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem("unrot.analytics.optout") === "1") return;
    const body = JSON.stringify({ name, props });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
      } else {
        void fetch("/api/analytics", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
      }
    } catch {
      /* analytics must never break the product */
    }
  }
}

let sink: AnalyticsSink = new ServerBeaconSink();

export function setSink(next: AnalyticsSink) {
  sink = next;
}

export function track(name: AnalyticsEventName, props?: EventProps) {
  sink.track(name, props);
}

export function setAnalyticsOptOut(optOut: boolean) {
  if (typeof window === "undefined") return;
  if (optOut) window.localStorage.setItem("unrot.analytics.optout", "1");
  else window.localStorage.removeItem("unrot.analytics.optout");
}

export function isAnalyticsOptedOut(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("unrot.analytics.optout") === "1";
}
