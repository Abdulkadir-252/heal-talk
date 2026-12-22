// WebRTC needs STUN to find each other's address, and TURN to relay video when a strict firewall
// blocks a direct connection. TURN is optional: set TURN_URL, TURN_USERNAME and TURN_CREDENTIAL.
export function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  if (process.env.TURN_URL) {
    servers.push({ urls: process.env.TURN_URL.split(","), username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
  }
  return servers;
}
