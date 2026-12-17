# Calendar App (Month View): Plan

**Status:** complete. All criteria checked in Chrome and Edge on 2026-12-17.

## Approach

Plain HTML, CSS and JavaScript, with no framework, dependencies or build step. Open `index.html` in a browser to run it.

| File | Purpose |
| --- | --- |
| `index.html` | Page structure: header, grid container, event modal |
| `styles.css` | Layout, modal and responsive styles |
| `app.js` | State, storage, rendering, modal and validation |

**Event format**, stored as a JSON array under the localStorage key `calendar.events`:

```json
{
  "id": "unique-string",
  "title": "Dentist",
  "date": "2026-12-17",
  "startTime": "09:00",
  "endTime": "10:00",
  "description": "Optional notes"
}
```

**Assumptions**

- Weeks start on Sunday.
- Each event falls on a single day.
- Times are optional. An event with no times is an all-day event.
- Dates are handled as local `YYYY-MM-DD` strings, so time zones cannot shift an event to another day.

**Out of scope:** recurring events, multi-day events, week/day views, drag and drop, reminders, accounts and sync.

## Tasks

### [x] 1. Page skeleton

Create `index.html` with the header, weekday row and empty grid, and link the CSS and JS files.

Acceptance criteria:
- [x] The page opens directly from disk with no console errors.
- [x] The header has Previous, Next and Today buttons, a month/year title and an Add event button.

### [x] 2. Month grid and navigation

Render the current month in `app.js` and lay it out as a 7-column grid in `styles.css`.

Acceptance criteria:
- [x] Every date sits under the correct weekday, including in leap years (check February 2028).
- [x] Days from adjacent months fill the first and last weeks and look muted.
- [x] Today is highlighted.
- [x] Previous and Next cross year boundaries correctly (December to January and back).
- [x] Today returns to the current month.

### [x] 3. localStorage persistence

Add functions to load and save the events array as JSON.

Acceptance criteria:
- [x] Events are still there after a page reload.
- [x] Missing or corrupt stored data gives an empty calendar, not a crash.
- [x] If a save fails (storage full or blocked), the user sees an error message.

### [x] 4. Add event modal

Build the modal with title, date, start time, end time and description fields, using the native `<dialog>` element.

Acceptance criteria:
- [x] Add event opens an empty form with a default date; clicking a day opens it with that day's date.
- [x] Saving closes the modal and shows the event on the correct day.
- [x] Cancel and Esc close the modal without saving.
- [x] The modal works by keyboard alone, and every field has a label.

### [x] 5. Validation

Check the form on save and show messages next to the fields.

Acceptance criteria:
- [x] Title is required (spaces alone do not count) and limited to 100 characters.
- [x] A valid date is required.
- [x] An end time requires a start time and must be later than it.
- [x] Invalid input is not saved, the message names the problem, and typed values are kept.

### [x] 6. Show events in the grid

Display each day's events inside its cell.

Acceptance criteria:
- [x] All-day events come first, then timed events in start-time order.
- [x] Long titles are cut off with an ellipsis and do not stretch the grid.
- [x] Every event on a busy day can be reached (the day's list scrolls).
- [x] Event text is displayed as plain text, so HTML typed into a title does not run.

### [x] 7. Edit and delete events

Reuse the modal for existing events and add a Delete button.

Acceptance criteria:
- [x] Clicking an event opens the modal filled with its details.
- [x] Saving updates that event without creating a duplicate; changing the date moves it.
- [x] Delete appears only when editing and asks for confirmation first.
- [x] Edits and deletions are still in effect after a reload.

### [x] 8. Responsive layout

Adapt the layout for phones, tablets and desktops.

Acceptance criteria:
- [x] No horizontal page scrolling at 360px, 768px and 1280px wide.
- [x] At 360px, events can still be opened and the modal fits the screen.

### [x] 9. Final check and review

Test the finished app against this file and write the review.

Acceptance criteria:
- [x] Every criterion above is checked in a browser, and any that could not be checked is listed.
- [x] The Review section below summarizes the changes.

## Review

**What was built**

- `index.html`: header with month navigation, the grid container and one modal used for both adding and editing.
- `styles.css`: 7-column grid, modal, and a phone layout for widths up to 600px.
- `app.js`: date handling, localStorage loading and saving, rendering, validation, and add/edit/delete.

**Behaviour worth knowing**

- After a save or delete, the calendar moves to that event's month and focuses its day.
- Add event defaults to today, or to the 1st when another month is on screen.
- Dates from 1900 to 9999 are accepted.
- Unreadable stored data, or individual malformed events, are ignored. The next save overwrites them.

**How it was checked**

Automated checks in headless Chrome and Edge covered the acceptance criteria and all passed. The grid was checked for every month from 1900 to 2100. Screenshots of the desktop grid, phone grid and phone modal were reviewed by eye.

**Not checked**

- Firefox and Safari.
- Physical phones (phone and tablet sizes were emulated).
- Screen readers.

**Known limits**

- Two tabs open at once do not sync. Saving in one can overwrite changes made in the other, so reload before switching.
- On a 360px screen, cells are narrow: a timed event shows little more than its time until it is opened.
