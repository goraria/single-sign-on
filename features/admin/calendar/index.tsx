"use client";
import { useState } from "react";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  startOfDay,
  endOfDay,
  isToday,
  isSameMonth,
} from "@gorth-com/primitive/cores/date-fns";
import { cn } from "@gorth-com/primitive/cores/cn";
import {
  Asterisk,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "@gorth-com/primitive/cores/lucide";
import { Calendar } from "@gorth-com/primitive/custom/calendar";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
} from "@gorth-com/primitive/custom/field";
import { Input } from "@gorth-com/primitive/custom/input";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogDescription,
} from "@gorth-com/primitive/custom/dialog";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@gorth-com/primitive/custom/popover";
import {
  calendarViews as views,
  calendarOptions as calendars,
} from "@/utils/renderer";
import { eventSchema } from "@/schemas/admin-event";
import { demoEvents } from "./data/events";
import { Button } from "@gorth-com/primitive/custom/button";
import { ButtonGroup } from "@gorth-com/primitive/custom/button-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";

type Entry = {
  title: string;
  start: Date;
  end?: Date;
  allDay?: boolean;
  category: string;
};
function occurs(event: Entry, start: Date, end: Date) {
  return (
    event.start <= end && (event.end ? event.end > start : event.start >= start)
  );
}
export default function CalendarPage() {
  const [view, setView] = useState(views[0].value);
  const [date, setDate] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const [selectedCalendar, setSelectedCalendar] = useState("all");
  const [events, setEvents] = useState<Entry[]>(() =>
    demoEvents.map((e) => ({
      ...e,
      category: e.display
        ? "focus"
        : e.groupId
          ? "team"
          : e.allDay && !e.end
            ? "personal"
            : "work",
    })),
  );
  const month = view === "dayGridMonth",
    week = view === "timeGridWeek";
  const start = month
    ? startOfMonth(date)
    : week
      ? startOfWeek(date)
      : startOfDay(date);
  const end = month
    ? endOfMonth(date)
    : week
      ? endOfWeek(date)
      : endOfDay(date);
  const dates = eachDayOfInterval({
    start: month ? startOfWeek(start) : start,
    end: month ? endOfWeek(end) : end,
  });
  const days = month ? end.getDate() : dates.length;
  const title = week
    ? format(start, "MMM d") + " – " + format(end, "MMM d, yyyy")
    : format(date, month ? "MMMM yyyy" : "MMMM d, yyyy");
  const filtered = events.filter(
    (e) => selectedCalendar === "all" || e.category === selectedCalendar,
  );
  const eventCount = filtered.filter((e) => occurs(e, start, end)).length;
  function shift(n: number) {
    setDate(month ? addMonths(date, n) : addDays(date, week ? 7 * n : n));
  }
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-md border">
      <div className="bg-sidebar text-sidebar-foreground flex flex-col gap-4 border-b p-4 2xl:flex-row 2xl:items-center lg:justify-between">
        <div className="flex min-w-0 shrink-0 flex-col gap-1">
          <div className="text-lg leading-none font-medium">{title}</div>
          <p className="text-muted-foreground text-sm">
            {days} days - {eventCount} events
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedCalendar}
            onValueChange={(value) => {
              if (value !== null) setSelectedCalendar(value);
            }}
            items={calendars}
          >
            <SelectTrigger className="w-full sm:w-44">
              <CalendarIcon />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              <SelectGroup>
                {calendars.map((calendar) => (
                  <SelectItem key={calendar.value} value={calendar.value}>
                    {calendar.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <ButtonGroup>
            <Button
              size="icon"
              variant="outline"
              aria-label="Previous"
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button variant="outline" onClick={() => setDate(new Date())}>
              Today
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="Next"
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </Button>
          </ButtonGroup>
          <Select
            value={view}
            onValueChange={(value) => {
              if (value !== null) setView(value);
            }}
            items={views}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              <SelectGroup>
                {views.map((v) => (
                  <SelectItem key={v.value} value={v.value}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button onClick={() => setOpen(true)}>
            <Plus />
            Add event
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div
          className={cn(
            "grid min-h-full",
            month || week ? "min-w-[700px] grid-cols-7" : "grid-cols-1",
          )}
        >
          {dates.map((day) => (
            <div
              key={day.toISOString()}
              className={cn(
                "flex flex-col gap-1 border-r border-b p-2",
                month && "min-h-24",
                month &&
                  !isSameMonth(day, date) &&
                  "bg-muted/40 text-muted-foreground",
              )}
            >
              <Button
                variant={isToday(day) ? "default" : "ghost"}
                className="self-start"
                onClick={() => {
                  setDate(day);
                  setView("timeGridDay");
                }}
              >
                {format(day, "EEE d")}
              </Button>
              {(month
                ? [null]
                : [null, ...Array.from({ length: 24 }, (_, hour) => hour)]
              ).map((hour) => (
                <div
                  key={hour ?? "day"}
                  className={cn(
                    "flex flex-col gap-1",
                    !month && "min-h-14 border-t",
                  )}
                >
                  {!month ? (
                    <span className="text-xs text-muted-foreground">
                      {hour === null
                        ? "All day"
                        : String(hour).padStart(2, "0") + ":00"}
                    </span>
                  ) : null}
                  {filtered
                    .filter(
                      (e) =>
                        occurs(e, day, endOfDay(day)) &&
                        (month ||
                          (e.allDay
                            ? hour === null
                            : e.start.getHours() === hour)),
                    )
                    .map((event, i) => (
                      <Popover key={i}>
                        <PopoverTrigger
                          render={
                            <Button
                              variant="label"
                              className="w-full justify-start px-2"
                            />
                          }
                        >
                          <span className="truncate">
                            {event.allDay ? "" : format(event.start, "HH:mm ")}
                            {event.title}
                          </span>
                        </PopoverTrigger>
                        <PopoverContent>
                          <strong>{event.title}</strong>
                          <p>
                            {event.allDay
                              ? format(day, "PPP")
                              : format(event.start, "PPp")}
                            {event.end && !event.allDay
                              ? " – " + format(event.end, "p")
                              : null}
                          </p>
                        </PopoverContent>
                      </Popover>
                    ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Add event</DialogTitle>
          <DialogDescription>All-day event for this preview.</DialogDescription>
          {open ? (
            <NewEvent
              date={date}
              save={(title, start) => {
                setEvents([
                  ...events,
                  {
                    title,
                    start,
                    allDay: true,
                    category:
                      selectedCalendar === "all" ? "work" : selectedCalendar,
                  },
                ]);
                setDate(start);
                setOpen(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
function NewEvent({
  date,
  save,
}: {
  date: Date;
  save: (title: string, start: Date) => void;
}) {
  const [open, setOpen] = useState(false);
  const form = useForm({
    defaultValues: { title: "", date },
    validators: { onSubmit: eventSchema },
    onSubmit: ({ value }) => save(value.title.trim(), startOfDay(value.date)),
  });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="grid gap-4">
        <form.Field name="title">
          {(field) => {
            const { isBlurred, isValid, errorMap } = field.state.meta;
            const invalid =
              !isValid && (isBlurred || errorMap.onSubmit !== undefined);
            return (
              <Field data-invalid={invalid}>
                <FieldLabel
                  htmlFor={field.name}
                  className="flex items-start gap-1.5"
                >
                  Title
                  <Asterisk
                    aria-hidden="true"
                    className="size-2.5 text-destructive mt-0.5"
                  />
                </FieldLabel>
                <Input
                  id={field.name}
                  required
                  aria-invalid={invalid}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
                {invalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : null}
              </Field>
            );
          }}
        </form.Field>
        <form.Field name="date">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>Date</FieldLabel>
              <Popover
                open={open}
                onOpenChange={(value) => {
                  setOpen(value);
                  if (!value) field.handleBlur();
                }}
              >
                <PopoverTrigger
                  render={
                    <Button id={field.name} type="button" variant="outline" />
                  }
                >
                  {format(field.state.value, "MM/dd/yyyy")}
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0">
                  <Calendar
                    mode="single"
                    captionLayout="dropdown"
                    defaultMonth={field.state.value}
                    selected={field.state.value}
                    onSelect={(value) => {
                      if (value) {
                        field.handleChange(value);
                        setOpen(false);
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
            </Field>
          )}
        </form.Field>
        <Button type="submit">Add event</Button>
      </FieldGroup>
    </form>
  );
}
