"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type Quality, rateConnection } from "@/lib/callQuality.ts";
import { getSocket } from "@/lib/socket-client.ts";

type Signal = { type: "offer" | "answer"; sdp: string } | { type: "candidate"; candidate: RTCIceCandidateInit };
type Status = "starting" | "waiting" | "connecting" | "connected" | "reconnecting" | "left" | "error";

const STATUS_TEXT: Record<Status, string> = {
  starting: "Starting your camera…",
  waiting: "Waiting for the other person to join…",
  connecting: "Connecting…",
  connected: "Connected",
  reconnecting: "Connection lost. Trying to reconnect…",
  left: "You left the session.",
  error: "",
};

/**
 * Peer-to-peer video over WebRTC. Video and audio go directly between the two browsers (encrypted with
 * DTLS-SRTP); the server only relays the short setup messages over Socket.io and never sees the media.
 */
export function VideoRoom({ appointmentId, otherName, endsAt, iceServers }: { appointmentId: string; otherName: string; endsAt: string; iceServers: RTCIceServer[] }) {
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pending = useRef<RTCIceCandidateInit[]>([]);
  const [status, setStatus] = useState<Status>("starting");
  const [error, setError] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [hasCamera, setHasCamera] = useState(true);
  const [hasMic, setHasMic] = useState(true);
  const [left, setLeft] = useState("");
  const [nearEnd, setNearEnd] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [full, setFull] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<MediaStreamTrack | null>(null);
  const canShare = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;
  // Compare by value: a page refresh hands us an equal but new array, which must not restart the call.
  const iceKey = JSON.stringify(iceServers);

  useEffect(() => {
    const t = setInterval(() => {
      const ms = new Date(endsAt).getTime() - Date.now();
      setLeft(ms > 0 ? `${Math.ceil(ms / 60_000)} min left` : "Session time is over");
      setNearEnd(ms <= 5 * 60_000);
    }, 1000);
    return () => clearInterval(t);
  }, [endsAt]);

  // Connection quality from the browser's own WebRTC statistics: round-trip time and lost packets.
  useEffect(() => {
    if (status !== "connected") { setQuality(null); return; }
    let prev = { lost: 0, received: 0 };
    const t = setInterval(async () => {
      const pc = pcRef.current;
      if (!pc) return;
      let rtt: number | undefined;
      let lost = 0, received = 0;
      (await pc.getStats()).forEach((r) => {
        if (r.type === "candidate-pair" && r.nominated && typeof r.currentRoundTripTime === "number") rtt = r.currentRoundTripTime;
        if (r.type === "inbound-rtp") { lost += r.packetsLost ?? 0; received += r.packetsReceived ?? 0; }
      });
      const dl = lost - prev.lost, dr = received - prev.received;
      prev = { lost, received };
      setQuality(rateConnection(rtt, dr + dl > 0 ? dl / (dr + dl) : 0));
    }, 3000);
    return () => clearInterval(t);
  }, [status]);

  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const socket = getSocket();
    let cancelled = false;

    const send = (data: Signal) => socket.emit("session:signal", { appointmentId, data });

    function newPeer() {
      pcRef.current?.close();
      pending.current = [];
      const pc = new RTCPeerConnection({ iceServers: JSON.parse(iceKey) as RTCIceServer[] });
      const stream = streamRef.current!;
      // While the screen is shared, a reconnect keeps sending the screen instead of the camera.
      stream.getTracks().forEach((t) => pc.addTrack(t.kind === "video" && screenRef.current ? screenRef.current : t, stream));
      // Without a camera or microphone we still want to see and hear the other person.
      if (!stream.getVideoTracks().length) pc.addTransceiver("video", { direction: "recvonly" });
      if (!stream.getAudioTracks().length) pc.addTransceiver("audio", { direction: "recvonly" });
      pc.onicecandidate = (e) => e.candidate && send({ type: "candidate", candidate: e.candidate.toJSON() });
      pc.ontrack = (e) => { if (remoteRef.current) remoteRef.current.srcObject = e.streams[0]; };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") setStatus("connected");
        if (pc.connectionState === "disconnected") setStatus("reconnecting");
        if (pc.connectionState === "failed") pc.restartIce();
      };
      pcRef.current = pc;
      return pc;
    }

    async function onSignal(data: Signal) {
      let pc = pcRef.current ?? newPeer();
      if (data.type === "offer") {
        if (pc.signalingState !== "stable") pc = newPeer();
        await pc.setRemoteDescription({ type: "offer", sdp: data.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        send({ type: "answer", sdp: pc.localDescription!.sdp });
      } else if (data.type === "answer") {
        await pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
      } else if (data.type === "candidate") {
        if (pc.remoteDescription) await pc.addIceCandidate(data.candidate).catch(() => {});
        else pending.current.push(data.candidate);
        return;
      }
      setStatus((s) => (s === "connected" ? s : "connecting"));
      for (const c of pending.current.splice(0)) await pc.addIceCandidate(c).catch(() => {});
    }

    async function start() {
      try {
        streamRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        try {
          streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
          setHasCamera(false);
          setCamOn(false);
        } catch {
          streamRef.current = new MediaStream();
          setHasCamera(false);
          setCamOn(false);
          setMicOn(false);
          setHasMic(false);
          setError("We couldn't use your camera or microphone. Check your browser's permissions; you can still see and hear the other person.");
        }
      }
      if (cancelled) return;
      if (localRef.current) localRef.current.srcObject = streamRef.current;
      socket.emit("session:join", appointmentId, async (res: { ok: boolean; error?: string; initiator?: boolean }) => {
        if (!res.ok) { setStatus("error"); setError(res.error ?? "Couldn't join."); return; }
        const pc = newPeer();
        if (res.initiator) {
          setStatus("connecting");
          await pc.setLocalDescription(await pc.createOffer());
          send({ type: "offer", sdp: pc.localDescription!.sdp });
        } else setStatus("waiting");
      });
    }

    const onPeerLeft = () => {
      newPeer();
      if (remoteRef.current) remoteRef.current.srcObject = null;
      setStatus("waiting");
    };
    socket.on("session:signal", onSignal);
    socket.on("session:peer-left", onPeerLeft);
    start();

    return () => {
      cancelled = true;
      socket.emit("session:leave");
      socket.off("session:signal", onSignal);
      socket.off("session:peer-left", onPeerLeft);
      pcRef.current?.close();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      screenRef.current?.stop();
    };
  }, [appointmentId, iceKey]); // eslint-disable-line react-hooks/exhaustive-deps

  function videoSender() {
    return pcRef.current?.getSenders().find((s) => s.track?.kind === "video") ?? null;
  }

  async function stopSharing() {
    const cam = streamRef.current?.getVideoTracks()[0] ?? null;
    screenRef.current?.stop();
    screenRef.current = null;
    await videoSender()?.replaceTrack(cam);
    if (localRef.current) localRef.current.srcObject = streamRef.current;
    setSharing(false);
  }

  async function shareScreen() {
    if (sharing) return stopSharing();
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const track = display.getVideoTracks()[0];
      track.onended = () => { void stopSharing(); }; // the browser's own "Stop sharing" button
      screenRef.current = track;
      await videoSender()?.replaceTrack(track);
      if (localRef.current) localRef.current.srcObject = display;
      setSharing(true);
    } catch {
      // The person closed the picker: nothing to do.
    }
  }

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen?.();
  }

  function toggle(kind: "audio" | "video") {
    const tracks = kind === "audio" ? streamRef.current?.getAudioTracks() : streamRef.current?.getVideoTracks();
    const next = kind === "audio" ? !micOn : !camOn;
    tracks?.forEach((t) => (t.enabled = next));
    if (kind === "audio") setMicOn(next); else setCamOn(next);
  }

  function leave() {
    getSocket().emit("session:leave");
    pcRef.current?.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    screenRef.current?.stop();
    if (document.fullscreenElement) void document.exitFullscreen();
    setStatus("left");
  }

  if (status === "left") {
    return (
      <div className="panel mx-auto max-w-lg text-center">
        <h1 className="mb-2 text-2xl font-bold">You left the session</h1>
        <p className="mb-4 text-muted">You can rejoin until 10 minutes after the scheduled end.</p>
        <div className="flex justify-center gap-2"><button className="btn" onClick={() => location.reload()}>Rejoin</button><Link className="btn-quiet" href="/dashboard">Go home</Link></div>
      </div>
    );
  }

  const q = quality ? QUALITY[quality] : null;
  return (
    <div className="space-y-3" data-status={status}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Session with {otherName}</h1>
        <p className="flex flex-wrap items-center gap-3 text-muted">
          <span><span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${status === "connected" ? "bg-pine" : "bg-lilac"}`} />{status === "connected" ? "Connected" : status === "error" ? "Not connected" : "Not connected yet"}</span>
          {q && <span title="Measured from the call's delay and lost packets" data-quality={quality}><Bars level={q.bars} /> {q.label}</span>}
          {left && <span className={nearEnd ? "rounded-full bg-alert-soft px-2 font-bold text-alert" : ""}>{left}</span>}
        </p>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div ref={stageRef} className={`relative overflow-hidden bg-ink ${full ? "" : "rounded-2xl"}`} style={full ? undefined : { aspectRatio: "16 / 9" }}>
        <video ref={remoteRef} autoPlay playsInline className={`h-full w-full ${full ? "object-contain" : "object-cover"}`} aria-label={`${otherName}'s video`} />
        {status !== "connected" && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-lg text-white/80">{status === "error" ? error : STATUS_TEXT[status]}</p>}
        <video ref={localRef} autoPlay playsInline muted className={`absolute right-3 top-3 w-1/4 min-w-28 rounded-lg border-2 border-white/70 bg-black object-cover ${camOn || sharing ? "" : "opacity-30"}`} aria-label={sharing ? "Your shared screen" : "Your video"} style={sharing ? undefined : { transform: "scaleX(-1)" }} />
        {sharing && <p className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-sm text-white">You're sharing your screen</p>}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-2 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10" role="toolbar" aria-label="Call controls">
          {hasMic && <CallButton on={micOn} onClick={() => toggle("audio")} label={micOn ? "Mute microphone" : "Unmute microphone"} icon={micOn ? "mic" : "mic-off"} />}
          {hasCamera && <CallButton on={camOn} onClick={() => toggle("video")} label={camOn ? "Turn camera off" : "Turn camera on"} icon={camOn ? "cam" : "cam-off"} />}
          {hasCamera && canShare && <CallButton on={!sharing} onClick={shareScreen} label={sharing ? "Stop sharing" : "Share screen"} icon="screen" />}
          <CallButton on onClick={toggleFull} label={full ? "Exit full screen" : "Full screen"} icon={full ? "shrink" : "expand"} />
          <button type="button" onClick={leave} className="flex h-12 items-center gap-2 rounded-full bg-alert px-5 font-bold text-white hover:opacity-90">
            <Icon name="leave" /> Leave session
          </button>
        </div>
      </div>
      <p className="text-center text-sm text-muted">Video and sound travel directly between your two browsers, encrypted. Heal Talk doesn't record sessions.</p>
    </div>
  );
}

const QUALITY: Record<Quality, { label: string; bars: number }> = {
  good: { label: "Good connection", bars: 3 },
  fair: { label: "Fair connection", bars: 2 },
  poor: { label: "Weak connection", bars: 1 },
};

function Bars({ level }: { level: number }) {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" className="inline-block align-[-1px]" aria-hidden="true">
      {[0, 1, 2].map((i) => <rect key={i} x={i * 6} y={8 - i * 4} width="4" height={4 + i * 4} rx="1" fill="currentColor" opacity={i < level ? 1 : 0.25} />)}
    </svg>
  );
}

const PATHS: Record<string, string> = {
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  "mic-off": "M3 3l18 18M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3",
  cam: "M3 7h12v10H3zM15 10l6-3v10l-6-3",
  "cam-off": "M3 3l18 18M15 10l6-3v10l-6-3M3 7h4m4 0h4v6M3 7v10h12",
  screen: "M3 4h18v12H3zM8 20h8M12 16v4",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  shrink: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  leave: "M10 17l5-5-5-5M15 12H3M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5",
};

function Icon({ name }: { name: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** A round call control: white when on, dark when switched off, with its action as the accessible name. */
function CallButton({ on, onClick, label, icon }: { on: boolean; onClick: () => void; label: string; icon: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={!on}
      className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${on ? "bg-white/90 text-ink hover:bg-white" : "bg-ink/80 text-white ring-1 ring-white/40 hover:bg-ink"}`}>
      <Icon name={icon} />
    </button>
  );
}
