#!/usr/bin/env bash
# End-to-end API checks against a running Heal Talk with the demo data seeded (used by CI).
# Usage: BASE_URL=http://localhost:3000 bash scripts/e2e.sh
set -euo pipefail

BASE="${BASE_URL:-http://localhost:3000}"
TMP="$(mktemp -d)"
STAMP="$(date +%s)"
pass=0

check() { if [ "$2" = "$3" ]; then echo "ok   $1 ($3)"; pass=$((pass + 1)); else echo "FAIL $1: expected $2, got $3"; cat "$TMP/body" 2>/dev/null; echo; exit 1; fi; }
# req <jar> <method> <path> [json]  -> prints the status; body saved to $TMP/body
req() { curl -s -o "$TMP/body" -w "%{http_code}" -b "$TMP/$1" -c "$TMP/$1" -X "$2" "$BASE$3" -H "Content-Type: application/json" ${4:+-d "$4"}; }
field() { sed -E "s/.*\"$1\":\"([^\"]+)\".*/\1/" "$TMP/body"; }

check "health" 200 "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/healthz")"
check "home page" 200 "$(req anon GET /)"
check "directory page" 200 "$(req anon GET /psychologists)"
grep -q "Elif Arslan" "$TMP/body" || { echo "FAIL directory lists the demo psychologist"; exit 1; }
check "booking needs a session" 401 "$(req anon POST /api/appointments '{}')"

check "demo psychologist sign-in" 200 "$(req psy POST /api/auth/demo '{"role":"psychologist"}')"
PSY_ID=$(field id)
check "dashboard (psychologist)" 200 "$(req psy GET /dashboard)"
check "psychologists can't book" 403 "$(req psy POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"2030-01-01T07:00:00Z\"}")"
check "demo profile is read-only" 403 "$(req psy PUT /api/me/profile '{"title":"x","bio":"long enough bio text here","specialties":["a1"],"languages":["en"],"sessionPrice":1,"yearsExperience":1}')"

check "slots for a verified psychologist" 200 "$(req anon GET "/api/psychologists/$PSY_ID/slots")"
SLOT=$(sed -E 's/.*"slots":\["([^"]+)".*/\1/' "$TMP/body")
[ -n "$SLOT" ] && [ "$SLOT" != "$(cat "$TMP/body")" ] || { echo "FAIL no free slots returned"; exit 1; }

check "register needs a long password" 400 "$(req a POST /api/auth/register "{\"name\":\"Ada\",\"email\":\"ada-$STAMP@example.com\",\"password\":\"short\",\"role\":\"PATIENT\"}")"
check "register patient A" 201 "$(req a POST /api/auth/register "{\"name\":\"Ada\",\"email\":\"ada-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PATIENT\"}")"
check "duplicate email rejected" 409 "$(req x POST /api/auth/register "{\"name\":\"Ada\",\"email\":\"ada-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PATIENT\"}")"
check "psychologist sign-up needs a licence" 400 "$(req x POST /api/auth/register "{\"name\":\"Bo\",\"email\":\"bo-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PSYCHOLOGIST\"}")"
check "register patient B" 201 "$(req b POST /api/auth/register "{\"name\":\"Ben\",\"email\":\"ben-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PATIENT\"}")"

check "time outside opening hours refused" 422 "$(req a POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"2030-01-01T03:17:00Z\"}")"
check "A books a free slot" 201 "$(req a POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"$SLOT\",\"reason\":\"Exam stress\"}")"
APPT=$(field id)
check "B can't take the same slot" 409 "$(req b POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"$SLOT\"}")"
check "the slot is no longer offered" 200 "$(req anon GET "/api/psychologists/$PSY_ID/slots")"
grep -q "\"$SLOT\"" "$TMP/body" && { echo "FAIL booked slot still listed"; exit 1; }
echo "ok   the slot is gone from the list"; pass=$((pass + 1))
check "B can't cancel A's session" 404 "$(req b PATCH "/api/appointments/$APPT" '{"action":"cancel"}')"
check "A can't mark it completed" 422 "$(req a PATCH "/api/appointments/$APPT" '{"action":"complete"}')"
check "video room refuses a session that hasn't started" 200 "$(req a GET "/session/$APPT")"
grep -q "opens 15 minutes before" "$TMP/body" || { echo "FAIL session page should say it opens later"; exit 1; }
echo "ok   session page explains when the room opens"; pass=$((pass + 1))

check "A opens a conversation" 200 "$(req a POST /api/conversations "{\"withUserId\":\"$PSY_ID\"}")"
CONV=$(field id)
check "A sends a message" 201 "$(req a POST "/api/conversations/$CONV/messages" '{"body":"Hello, looking forward to our session."}')"
grep -q '"crisis":null' "$TMP/body" || { echo "FAIL ordinary message flagged"; exit 1; }
check "crisis words show emergency help" 201 "$(req a POST "/api/conversations/$CONV/messages" '{"body":"Some days I want to die."}')"
grep -q '112' "$TMP/body" || { echo "FAIL crisis message missing 112"; exit 1; }
echo "ok   crisis reply includes 112"; pass=$((pass + 1))
check "B can't read A's conversation" 404 "$(req b GET "/api/conversations/$CONV/messages")"
check "the psychologist reads it" 200 "$(req psy GET "/api/conversations/$CONV/messages")"
grep -q "looking forward" "$TMP/body" || { echo "FAIL psychologist didn't get the message"; exit 1; }
check "empty message refused" 400 "$(req a POST "/api/conversations/$CONV/messages" '{"body":"   "}')"

check "mood check-in" 201 "$(req a POST /api/mood '{"mood":4,"note":"Slept well"}')"
check "mood out of range refused" 400 "$(req a POST /api/mood '{"mood":9}')"
check "assistant answers without an API key" 200 "$(req a POST /api/assistant '{"messages":[{"role":"user","content":"I feel anxious"}]}')"

check "A cancels" 200 "$(req a PATCH "/api/appointments/$APPT" '{"action":"cancel"}')"
check "cancelling twice is refused" 422 "$(req a PATCH "/api/appointments/$APPT" '{"action":"cancel"}')"
check "B can now book the freed slot" 201 "$(req b POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"$SLOT\"}")"

check "demo admin sign-in" 200 "$(req adm POST /api/auth/demo '{"role":"admin"}')"
check "admin page" 200 "$(req adm GET /admin)"
check "demo admin is read-only" 403 "$(req adm PATCH "/api/admin/users/$PSY_ID" '{"status":"SUSPENDED"}')"
check "patients can't use admin APIs" 403 "$(req a PATCH "/api/admin/users/$PSY_ID" '{"status":"SUSPENDED"}')"

check "data export" 200 "$(req a GET /api/me/export)"
grep -q "Slept well" "$TMP/body" || { echo "FAIL export missing mood note"; exit 1; }
check "delete account" 200 "$(req a DELETE /api/me)"
check "deleted account can't sign in" 401 "$(req a POST /api/auth/login "{\"email\":\"ada-$STAMP@example.com\",\"password\":\"long-enough-pw\"}")"
check "wrong password" 401 "$(req b POST /api/auth/login "{\"email\":\"ben-$STAMP@example.com\",\"password\":\"wrong-password\"}")"
check "right password" 200 "$(req b POST /api/auth/login "{\"email\":\"ben-$STAMP@example.com\",\"password\":\"long-enough-pw\"}")"
check "logout" 200 "$(req b POST /api/auth/logout)"
check "signed out" 401 "$(req b POST /api/mood '{"mood":3}')"

rm -rf "$TMP"
echo "All $pass end-to-end checks passed."
