'use strict';

const STORAGE_KEY = 'calendar.events';
const MAX_TITLE_LENGTH = 100;
const SAVE_ERROR = 'Could not save. Browser storage is full or blocked.';

// ---------- Elements ----------

const grid = document.getElementById('grid');
const monthTitle = document.getElementById('month-title');
const dialog = document.getElementById('event-dialog');
const form = document.getElementById('event-form');
const formError = document.getElementById('form-error');
const dialogTitle = document.getElementById('dialog-title');
const deleteButton = document.getElementById('delete');

// ---------- State ----------

const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth(); // 0-11
let events = loadEvents();
let editingId = null; // id of the event open in the modal, or null when adding

// ---------- Storage ----------

function isStoredEvent(item) {
  return item !== null && typeof item === 'object' &&
    ['id', 'title', 'date', 'startTime', 'endTime', 'description'].every((key) => typeof item[key] === 'string');
}

function loadEvents() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data.filter(isStoredEvent) : [];
  } catch (error) {
    console.warn('Could not read saved events.', error);
    return [];
  }
}

// Updates the in-memory list only if the write succeeds, so the two never differ.
function saveEvents(nextEvents) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEvents));
  } catch (error) {
    console.error('Could not save events.', error);
    return false;
  }
  events = nextEvents;
  return true;
}

// ---------- Dates ----------

// Local YYYY-MM-DD. toISOString() would convert to UTC and could shift the day.
function toDateKey(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// ---------- Rendering ----------

function render() {
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  monthTitle.textContent = firstOfMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const leadingDays = firstOfMonth.getDay(); // 0 = Sunday
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cellCount = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

  const cells = [];
  for (let i = 0; i < cellCount; i++) {
    cells.push(createDayCell(new Date(viewYear, viewMonth, 1 - leadingDays + i)));
  }
  grid.replaceChildren(...cells);
}

function createDayCell(date) {
  const dateKey = toDateKey(date);
  const cell = document.createElement('div');
  cell.className = 'day';
  cell.dataset.date = dateKey;
  cell.classList.toggle('other-month', date.getMonth() !== viewMonth);

  const dayButton = document.createElement('button');
  dayButton.type = 'button';
  dayButton.className = 'day-number';
  dayButton.textContent = date.getDate();
  const label = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  dayButton.setAttribute('aria-label', `Add event on ${label}`);
  if (dateKey === toDateKey(new Date())) {
    cell.classList.add('today');
    dayButton.setAttribute('aria-current', 'date');
  }

  const eventList = document.createElement('div');
  eventList.className = 'events';
  eventList.append(...eventsOn(dateKey).map(createEventButton));

  cell.append(dayButton, eventList);
  return cell;
}

// All-day events have startTime '', which sorts before any HH:MM value.
function eventsOn(dateKey) {
  return events
    .filter((event) => event.date === dateKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.title.localeCompare(b.title));
}

function createEventButton(event) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'event';
  button.dataset.id = event.id;
  button.textContent = event.startTime ? `${event.startTime} ${event.title}` : event.title;
  button.title = button.textContent;
  return button;
}

// ---------- Navigation ----------

function showMonth(year, month) {
  const target = new Date(year, month, 1); // Normalizes month -1 and 12
  viewYear = target.getFullYear();
  viewMonth = target.getMonth();
  render();
}

document.getElementById('prev-month').addEventListener('click', () => showMonth(viewYear, viewMonth - 1));
document.getElementById('next-month').addEventListener('click', () => showMonth(viewYear, viewMonth + 1));
document.getElementById('today').addEventListener('click', () => {
  const today = new Date();
  showMonth(today.getFullYear(), today.getMonth());
});

// ---------- Validation ----------

const VALIDATED_FIELDS = ['title', 'date', 'startTime', 'endTime'];

// Returns { fieldName: message } for each invalid field.
function validate(values) {
  const errors = {};
  const { date, startTime, endTime } = form.elements;

  if (!values.title) {
    errors.title = 'Enter a title.';
  } else if (values.title.length > MAX_TITLE_LENGTH) {
    errors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  }

  // A partly typed date or time reads as '' but sets badInput.
  if (!values.date || !date.validity.valid) {
    errors.date = 'Enter a valid date from 1900 to 9999.';
  }
  if (startTime.validity.badInput) {
    errors.startTime = 'Complete the start time or clear it.';
  }
  if (endTime.validity.badInput) {
    errors.endTime = 'Complete the end time or clear it.';
  } else if (values.endTime && !errors.startTime) {
    if (!values.startTime) {
      errors.startTime = 'Enter a start time, or clear the end time.';
    } else if (values.endTime <= values.startTime) { // HH:MM strings sort by time
      errors.endTime = 'End time must be after the start time.';
    }
  }
  return errors;
}

function showErrors(errors) {
  for (const name of VALIDATED_FIELDS) {
    document.getElementById(`${name}-error`).textContent = errors[name] || '';
    form.elements[name].setAttribute('aria-invalid', String(name in errors));
  }
  const firstInvalid = VALIDATED_FIELDS.find((name) => name in errors);
  if (firstInvalid) form.elements[firstInvalid].focus();
}

// ---------- Event modal ----------

// Pass an event to edit it, or only a date to add one.
function openDialog(dateKey, event = null) {
  form.reset();
  showErrors({});
  formError.textContent = '';
  form.elements.date.value = dateKey;
  if (event) {
    for (const name of ['title', 'startTime', 'endTime', 'description']) {
      form.elements[name].value = event[name];
    }
  }
  editingId = event ? event.id : null;
  dialogTitle.textContent = event ? 'Edit event' : 'Add event';
  deleteButton.hidden = !event;
  dialog.showModal();
}

// Today if it is in the month on screen, otherwise the first of that month.
function defaultDateKey() {
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === viewYear && today.getMonth() === viewMonth;
  return toDateKey(isCurrentMonth ? today : new Date(viewYear, viewMonth, 1));
}

function readForm() {
  const { title, date, startTime, endTime, description } = form.elements;
  return {
    title: title.value.trim(),
    date: date.value,
    startTime: startTime.value,
    endTime: endTime.value,
    description: description.value.trim(),
  };
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function showDate(dateKey) {
  const [year, month] = dateKey.split('-').map(Number);
  showMonth(year, month - 1);
  grid.querySelector(`[data-date="${dateKey}"] .day-number`).focus();
}

document.getElementById('add-event').addEventListener('click', () => openDialog(defaultDateKey()));
document.getElementById('cancel').addEventListener('click', () => dialog.close());

grid.addEventListener('click', (clickEvent) => {
  const cell = clickEvent.target.closest('.day');
  if (!cell) return;
  const eventButton = clickEvent.target.closest('.event');
  const event = eventButton && events.find((item) => item.id === eventButton.dataset.id);
  openDialog(cell.dataset.date, event);
});

form.addEventListener('submit', (submitEvent) => {
  submitEvent.preventDefault();
  const values = readForm();
  const errors = validate(values);
  showErrors(errors);
  if (Object.keys(errors).length > 0) return;

  const otherEvents = events.filter((item) => item.id !== editingId);
  if (!saveEvents([...otherEvents, { id: editingId || createId(), ...values }])) {
    formError.textContent = SAVE_ERROR;
    return;
  }
  dialog.close();
  showDate(values.date);
});

deleteButton.addEventListener('click', () => {
  const event = events.find((item) => item.id === editingId);
  if (!event || !confirm(`Delete "${event.title}"?`)) return;

  if (!saveEvents(events.filter((item) => item.id !== editingId))) {
    formError.textContent = SAVE_ERROR;
    return;
  }
  dialog.close();
  showDate(event.date);
});

// ---------- Start ----------

render();
