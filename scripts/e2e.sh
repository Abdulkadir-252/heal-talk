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
DEMO_SLOT=$(grep -o '"[0-9]\{4\}-[0-9][0-9]-[0-9][0-9]T[^"]*"' "$TMP/body" | tail -1 | tr -d '"')
[ -n "$DEMO_SLOT" ] || { echo "FAIL no free slots returned"; exit 1; }
check "there is no demo admin" 400 "$(req x POST /api/auth/demo '{"role":"admin"}')"

# A psychologist applies, can't sign in until the one admin approves them, then sets up their profile.
ADMIN_EMAIL="${ADMIN_EMAIL:-owner@example.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-ci-only-admin-password}"
check "psychologist applies" 201 "$(req rp POST /api/auth/register "{\"name\":\"Rana Yilmaz\",\"email\":\"rana-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PSYCHOLOGIST\",\"title\":\"Clinical Psychologist\",\"licenseNumber\":\"TR-$STAMP\"}")"
RP_ID=$(field id)
grep -q '"pending":true' "$TMP/body" || { echo "FAIL application should be pending"; exit 1; }
check "an applicant gets no session" 401 "$(req rp GET /api/notifications)"
check "an applicant can't sign in before approval" 403 "$(req rp POST /api/auth/login "{\"email\":\"rana-$STAMP@example.com\",\"password\":\"long-enough-pw\"}")"
grep -q "checked your licence" "$TMP/body" || { echo "FAIL applicant should be told to wait"; exit 1; }
check "nobody can register with the admin's email" 409 "$(req x POST /api/auth/register "{\"name\":\"Fake\",\"email\":\"$ADMIN_EMAIL\",\"password\":\"long-enough-pw\",\"role\":\"PATIENT\"}")"
check "admin wrong password" 401 "$(req adm POST /api/auth/login "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"wrong-password\"}")"
check "admin signs in" 200 "$(req adm POST /api/auth/login "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")"
grep -q '"role":"ADMIN"' "$TMP/body" || { echo "FAIL admin should have the admin role"; exit 1; }
check "the admin is told about the application" 200 "$(req adm GET /api/notifications)"
grep -q "New psychologist application: Rana Yilmaz" "$TMP/body" || { echo "FAIL admin got no application notification"; exit 1; }
check "admin approves the psychologist" 200 "$(req adm PATCH "/api/admin/psychologists/$RP_ID" '{"decision":"APPROVED"}')"
check "the approved psychologist signs in" 200 "$(req rp POST /api/auth/login "{\"email\":\"rana-$STAMP@example.com\",\"password\":\"long-enough-pw\"}")"
check "they're told they were approved" 200 "$(req rp GET /api/notifications)"
grep -q "application is approved" "$TMP/body" || { echo "FAIL psychologist got no approval notification"; exit 1; }
check "not listed before writing a profile" 200 "$(req anon GET /psychologists)"
grep -q "Rana Yilmaz" "$TMP/body" && { echo "FAIL empty profile should not be listed"; exit 1; }
echo "ok   empty profiles stay hidden"; pass=$((pass + 1))
check "psychologist writes a profile" 200 "$(req rp PUT /api/me/profile '{"title":"Clinical Psychologist","bio":"I work with adults facing anxiety and stress, using CBT.","specialties":["Anxiety"],"languages":["English","Turkish"],"sessionPrice":1200,"yearsExperience":7}')"
check "psychologist sets hours" 200 "$(req rp PUT /api/me/availability '{"rules":[{"weekday":0,"startMinute":480,"endMinute":1320},{"weekday":1,"startMinute":480,"endMinute":1320},{"weekday":2,"startMinute":480,"endMinute":1320},{"weekday":3,"startMinute":480,"endMinute":1320},{"weekday":4,"startMinute":480,"endMinute":1320},{"weekday":5,"startMinute":480,"endMinute":1320},{"weekday":6,"startMinute":480,"endMinute":1320}]}')"
check "now listed in the directory" 200 "$(req anon GET /psychologists)"
grep -q "Rana Yilmaz" "$TMP/body" || { echo "FAIL approved psychologist missing from directory"; exit 1; }
DEMO_PSY_ID=$PSY_ID
PSY_ID=$RP_ID
check "slots for the new psychologist" 200 "$(req anon GET "/api/psychologists/$PSY_ID/slots")"
# The latest free slot: far enough ahead that a patient may still cancel it (5-hour rule).
SLOT=$(grep -o '"[0-9]\{4\}-[0-9][0-9]-[0-9][0-9]T[^"]*"' "$TMP/body" | tail -1 | tr -d '"')
[ -n "$SLOT" ] || { echo "FAIL no free slots returned"; exit 1; }

check "register needs a long password" 400 "$(req a POST /api/auth/register "{\"name\":\"Ada\",\"email\":\"ada-$STAMP@example.com\",\"password\":\"short\",\"role\":\"PATIENT\"}")"
check "register patient A" 201 "$(req a POST /api/auth/register "{\"name\":\"Ada\",\"email\":\"ada-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PATIENT\"}")"
check "duplicate email rejected" 409 "$(req x POST /api/auth/register "{\"name\":\"Ada\",\"email\":\"ada-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PATIENT\"}")"
check "psychologist sign-up needs a licence" 400 "$(req x POST /api/auth/register "{\"name\":\"Bo\",\"email\":\"bo-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PSYCHOLOGIST\"}")"
check "register patient B" 201 "$(req b POST /api/auth/register "{\"name\":\"Ben\",\"email\":\"ben-$STAMP@example.com\",\"password\":\"long-enough-pw\",\"role\":\"PATIENT\"}")"
check "real patients can't book example profiles" 403 "$(req a POST /api/appointments "{\"psychologistId\":\"$DEMO_PSY_ID\",\"startsAt\":\"$DEMO_SLOT\"}")"
check "real patients can't message example profiles" 403 "$(req a POST /api/conversations "{\"withUserId\":\"$DEMO_PSY_ID\"}")"
check "demo patient sign-in" 200 "$(req dp POST /api/auth/demo '{"role":"patient"}')"
check "demo patients can't book real psychologists" 403 "$(req dp POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"$SLOT\"}")"

check "time outside opening hours refused" 422 "$(req a POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"2030-01-01T03:17:00Z\"}")"
check "A books a free slot" 201 "$(req a POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"$SLOT\",\"reason\":\"Exam stress\"}")"
APPT=$(field id)
check "the psychologist is notified of the booking" 200 "$(req rp GET /api/notifications)"
grep -q "New appointment: Ada" "$TMP/body" || { echo "FAIL psychologist got no booking notification"; exit 1; }
grep -q '"unread":0' "$TMP/body" && { echo "FAIL notification should be unread"; exit 1; }
echo "ok   booking notification reached the psychologist"; pass=$((pass + 1))
check "the patient gets a confirmation" 200 "$(req a GET /api/notifications)"
grep -q "Booked: Rana Yilmaz" "$TMP/body" || { echo "FAIL patient got no confirmation"; exit 1; }
check "mark notifications read" 200 "$(req rp POST /api/notifications '{}')"
check "unread count is now zero" 200 "$(req rp GET /api/notifications)"
grep -q '"unread":0' "$TMP/body" || { echo "FAIL unread count not cleared"; exit 1; }
check "notifications need a session" 401 "$(req anon GET /api/notifications)"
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
check "the psychologist reads it" 200 "$(req rp GET "/api/conversations/$CONV/messages")"
grep -q "looking forward" "$TMP/body" || { echo "FAIL psychologist didn't get the message"; exit 1; }
check "empty message refused" 400 "$(req a POST "/api/conversations/$CONV/messages" '{"body":"   "}')"

check "mood check-in" 201 "$(req a POST /api/mood '{"mood":4,"note":"Slept well"}')"
check "mood out of range refused" 400 "$(req a POST /api/mood '{"mood":9}')"
check "assistant answers without an API key" 200 "$(req a POST /api/assistant '{"messages":[{"role":"user","content":"I feel anxious"}]}')"

check "A cancels" 200 "$(req a PATCH "/api/appointments/$APPT" '{"action":"cancel"}')"
check "the psychologist is told about the cancellation" 200 "$(req rp GET /api/notifications)"
grep -q "Ada cancelled the session" "$TMP/body" || { echo "FAIL no cancellation notification"; exit 1; }
check "cancelling twice is refused" 422 "$(req a PATCH "/api/appointments/$APPT" '{"action":"cancel"}')"
check "B can now book the freed slot" 201 "$(req b POST /api/appointments "{\"psychologistId\":\"$PSY_ID\",\"startsAt\":\"$SLOT\"}")"

check "admin page" 200 "$(req adm GET /admin)"
check "admin sees all appointments" 200 "$(req adm GET "/admin/appointments?status=ALL&when=all")"
grep -q "Ben" "$TMP/body" || { echo "FAIL admin appointment list is missing a booking"; exit 1; }
check "admin search by patient" 200 "$(req adm GET "/admin/appointments?status=CANCELLED&when=all&q=ada-$STAMP")"
grep -q "Cancelled" "$TMP/body" || { echo "FAIL admin search found nothing"; exit 1; }
check "patients can't open the admin list" 307 "$(req b GET /admin/appointments)"
check "admin can suspend an account" 200 "$(req adm PATCH "/api/admin/users/$PSY_ID" '{"status":"SUSPENDED"}')"
check "a suspended psychologist is signed out at once" 401 "$(req rp GET /api/notifications)"
check "admin reactivates it" 200 "$(req adm PATCH "/api/admin/users/$PSY_ID" '{"status":"ACTIVE"}')"
check "patients can't use admin APIs" 403 "$(req a PATCH "/api/admin/users/$PSY_ID" '{"status":"SUSPENDED"}')"

check "profile update" 200 "$(req b PUT /api/me/account '{"name":"Ben Kaya","phone":"+90 555 111 22 33","language":"Turkish"}')"
check "profile phone must be a phone number" 400 "$(req b PUT /api/me/account '{"name":"Ben","phone":"<script>"}')"
check "demo profiles are read-only" 403 "$(req psy PUT /api/me/account '{"name":"Someone Else"}')"

check "site guide welcomes visitors without an account" 200 "$(req anon POST /api/guide '{"messages":[{"role":"user","content":"How do I book a session?"}]}')"
grep -q "Find a psychologist" "$TMP/body" || { echo "FAIL guide didn't explain booking"; exit 1; }
check "site guide explains the cancellation rule" 200 "$(req anon POST /api/guide '{"messages":[{"role":"user","content":"Can I cancel?"}]}')"
grep -q "5 hours" "$TMP/body" || { echo "FAIL guide didn't give the 5-hour rule"; exit 1; }
check "site guide shows emergency help" 200 "$(req anon POST /api/guide '{"messages":[{"role":"user","content":"I WANT TO KILL MYSELF"}]}')"
grep -q "112" "$TMP/body" || { echo "FAIL guide crisis reply missing 112"; exit 1; }
echo "ok   guide crisis reply includes 112"; pass=$((pass + 1))
check "site guide rejects an empty question" 400 "$(req anon POST /api/guide '{"messages":[]}')"

check "data export" 200 "$(req a GET /api/me/export)"
grep -q "Slept well" "$TMP/body" || { echo "FAIL export missing mood note"; exit 1; }
grep -q "New appointment\|Booked:" "$TMP/body" || { echo "FAIL export missing notifications"; exit 1; }
check "delete account" 200 "$(req a DELETE /api/me)"
check "deleted account can't sign in" 401 "$(req a POST /api/auth/login "{\"email\":\"ada-$STAMP@example.com\",\"password\":\"long-enough-pw\"}")"
check "wrong password" 401 "$(req b POST /api/auth/login "{\"email\":\"ben-$STAMP@example.com\",\"password\":\"wrong-password\"}")"
check "right password" 200 "$(req b POST /api/auth/login "{\"email\":\"ben-$STAMP@example.com\",\"password\":\"long-enough-pw\"}")"
check "logout" 200 "$(req b POST /api/auth/logout)"
check "signed out" 401 "$(req b POST /api/mood '{"mood":3}')"

rm -rf "$TMP"
echo "All $pass end-to-end checks passed."
