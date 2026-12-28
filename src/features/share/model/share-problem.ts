const PROBLEMS = new Map<unknown, string>([
  ["unavailable", "This copy of Folio Note cannot share."],
  ["signed_out", "Sign in with AbabilX first."],
  ["sign_in_ended", "Your sign-in has ended. Sign in again to share."],
  ["offline", "Could not reach AbabilX. Check your internet and try again."],
  ["busy", "Another page is being sent or saved. Try again when it is done."],
  ["page_gone", "This page is in the Trash or gone, so it cannot be shared."],
  ["page_too_large", "This page has too much text for a link. Split it into smaller pages."],
  ["page_too_deep", "This page has too many lists or quotes inside each other. Move some of them out and try again."],
  ["not_showable", "This page is too big for a web page to show. Split it into smaller pages."],
  ["files_too_large", "The files are too large. One file can be 25 MB, all of them together 100 MB."],
  ["too_many_files", "A shared page can have 200 files. This one has more."],
  ["file_unreadable", "A file of this page could not be read on this computer."],
  ["not_saved", "The link could not be saved on this computer. Try again."],
  ["invalid_file", "AbabilX did not accept one of the files."],
  ["invalid_document", "AbabilX did not accept this page."],
  ["invalid_days", "That end date has passed already. Choose 15 days, or turn the link off and share again."],
  ["file_missing", "A file did not arrive. Try again."],
  ["storage_full", "Your shared files fill the 1 GB of your account. Turn off a link you no longer need."],
  ["too_large", "This page is too large for a link."],
  ["too_many_shares", "You have 500 links already. Turn off one you no longer need."],
  ["not_found", "This link is over or was turned off. You can make a new one."],
  ["other_account", "This link was made with another AbabilX account. Sign in with that one to change it."],
  ["not_allowed", "Your AbabilX account cannot share right now."],
  ["too_fast", "That was a lot at once. Wait a minute and try again."],
  ["try_later", "Shared notes are not reachable right now. Your link is still on. Try again in a moment."],
  ["server_error", "Something went wrong at AbabilX. Try again in a moment."],
]);

/** What to say when sharing did not work. Null when the person stopped it. */
export function shareProblem(problem: unknown): string | null {
  if (problem === "cancelled") return null;
  return PROBLEMS.get(problem) ?? "That did not work. Try again.";
}
