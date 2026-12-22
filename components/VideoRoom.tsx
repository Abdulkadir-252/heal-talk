"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
  // Compare by value: a page refresh hands us an equal but new array, which must not restart the call.
  const iceKey = JSON.stringify(iceServers);

  useEffect(() => {
    const t = setInterval(() => {
      const ms = new Date(endsAt).getTime() - Date.now();
      setLeft(ms > 0 ? `${Math.ceil(ms / 60_000)} min left` : "Session time is over");
    }, 1000);
    return () => clearInterval(t);
  }, [endsAt]);

  useEffect(() => {
    const socket = getSocket();
    let cancelled = false;

    const send = (data: Signal) => socket.emit("session:signal", { appointmentId, data });

    function newPeer() {
      pcRef.current?.close();
      pending.current = [];
      const pc = new RTCPeerConnection({ iceServers: JSON.parse(iceKey) as RTCIceServer[] });
      const stream = streamRef.current!;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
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
    };
  }, [appointmentId, iceKey]); // eslint-disable-line react-hooks/exhaustive-deps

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

  return (
    <div className="space-y-3" data-status={status}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Session with {otherName}</h1>
        <p className="text-muted"><span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${status === "connected" ? "bg-pine" : "bg-lilac"}`} />{status === "connected" ? "Connected" : status === "error" ? "Not connected" : "Not connected yet"}{left && <span className="ml-3">{left}</span>}</p>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="relative overflow-hidden rounded-2xl bg-ink" style={{ aspectRatio: "16 / 9" }}>
        <video ref={remoteRef} autoPlay playsInline className="h-full w-full object-cover" aria-label={`${otherName}'s video`} />
        {status !== "connected" && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-lg text-white/80">{status === "error" ? error : STATUS_TEXT[status]}</p>}
        <video ref={localRef} autoPlay playsInline muted className={`absolute bottom-3 right-3 w-1/4 min-w-28 rounded-lg border-2 border-white/70 bg-black object-cover ${camOn ? "" : "opacity-30"}`} aria-label="Your video" style={{ transform: "scaleX(-1)" }} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {hasMic && <button className="btn-quiet" onClick={() => toggle("audio")} aria-pressed={!micOn}>{micOn ? "Mute microphone" : "Unmute microphone"}</button>}
        {hasCamera && <button className="btn-quiet" onClick={() => toggle("video")} aria-pressed={!camOn}>{camOn ? "Turn camera off" : "Turn camera on"}</button>}
        <button className="btn-danger" onClick={leave}>Leave session</button>
      </div>
      <p className="text-center text-sm text-muted">Video and sound travel directly between your two browsers, encrypted. Heal Talk doesn't record sessions.</p>
    </div>
  );
}
