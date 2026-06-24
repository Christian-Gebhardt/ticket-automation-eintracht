# Eintracht Frankfurt Ticket Automation

Automates monitoring and reserving tickets from the Eintracht Frankfurt ticket shop.

## Features

The script:

- Logs into the Eintracht account using Playwright
- Extracts the OAuth access token from the login flow
- Polls the ticket availability API
- Reserves newly available seats automatically
- Checks whether reserved seats are adjacent (same block, same row, seat number ±1)
- Releases reservations if no neighboring seats are found
- Stops when neighboring seats are successfully reserved

## Requirements

- Node.js 18+
- npm
- Playwright

## Installation

```bash
npm install
npx playwright install chromium
```

## Environment Variables

Create a `.env` file in the project root:

```env
# Eintracht login credentials
EINTRACHT_EMAIL=your-email@example.com
EINTRACHT_PASSWORD=your-password

# Event to monitor
EVENT_ID=67fd26a7af510fc102016af3

# User ID used by the ticketing API
USER_ID=a050e8ab-47ca-46a1-a5b2-be7838a439e3
```

## Finding the EVENT_ID

Open the ticket page and inspect the network requests in your browser.

Look for requests similar to:

```text
https://ticketing-api.eintrachttech.de/index.php/api/v1/frontend/purchasing/event/<EVENT_ID>/availablePlaces
```

The value in the URL is your `EVENT_ID`.

## Finding the USER_ID

After logging in, inspect requests to:

```text
availablePlaces
```

The request URL contains:

```text
userId=<USER_ID>
```

Alternatively, inspect the JWT access token and look for:

```json
{
  "sub": "<USER_ID>"
}
```

The `sub` claim corresponds to your user ID.

## Running

```bash
node ticket-automation.js
```
