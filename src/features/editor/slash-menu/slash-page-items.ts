import { Calendar03Icon, CalendarAdd01Icon, DatabaseIcon, FileAddIcon, FileLinkIcon } from "@hugeicons/core-free-icons";
import { VIEW_ICONS } from "../../database/toolbar/view-kind-icon";
import type { SlashItem } from "./slash-items";

export const PAGE_ITEMS: SlashItem[] = [
  { id: "page", title: "Page", hint: "A new page inside this one", icon: FileAddIcon, keywords: ["subpage", "new"] },
  { id: "linkToPage", title: "Link to page", hint: "Point to a page you have", icon: FileLinkIcon, keywords: ["mention", "reference"] },
  { id: "dateToday", title: "Date today", hint: "Write today's date", icon: Calendar03Icon, keywords: ["now", "day"] },
  { id: "pickDate", title: "Pick a date", hint: "Choose a day", icon: CalendarAdd01Icon, keywords: ["day", "due", "deadline"] },
];

export const DATABASE_ITEMS: SlashItem[] = [
  { id: "tableView", title: "Table view", hint: "A new database as a table", icon: VIEW_ICONS.table, keywords: ["database", "tracker"] },
  { id: "boardView", title: "Board view", hint: "Cards in columns", icon: VIEW_ICONS.board, keywords: ["database", "kanban"] },
  { id: "calendarView", title: "Calendar view", hint: "Pages on their days", icon: VIEW_ICONS.calendar, keywords: ["database", "month"] },
  { id: "galleryView", title: "Gallery view", hint: "Cards with pictures", icon: VIEW_ICONS.gallery, keywords: ["database", "cards"] },
  { id: "listView", title: "List view", hint: "A new database as a short list", icon: VIEW_ICONS.list, keywords: ["database"] },
  { id: "linkedDatabase", title: "Linked database", hint: "Show one you already have", icon: DatabaseIcon, keywords: ["existing", "view"] },
];
