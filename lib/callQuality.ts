// Rates a live video call from the browser's WebRTC statistics, for the indicator in the call.
export type Quality = "good" | "fair" | "poor";

/** rttSeconds: current round-trip time; lossRatio: share of packets lost since the last reading (0 to 1). */
export function rateConnection(rttSeconds: number | undefined, lossRatio: number): Quality {
  const rtt = rttSeconds ?? 0;
  if (rtt > 0.4 || lossRatio > 0.08) return "poor";
  if (rtt > 0.2 || lossRatio > 0.02) return "fair";
  return "good";
}
