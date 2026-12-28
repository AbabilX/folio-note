const PROBLEMS = new Map<unknown, string>([
  ["unavailable", "This copy of Folio Note cannot open shared links."],
  ["bad_link", "This is not a link to a shared note. It looks like https://docs.ababilx.com/ and ten letters."],
  ["not_found", "This link is over or was turned off."],
  ["not_folio", "This link was not made with Folio Note, so it can only be read in the browser."],
  ["newer_format", "This note was made with a newer Folio Note. Update the app and try again."],
  ["damaged", "This note is damaged or holds something Folio Note does not accept. Nothing was saved."],
  ["not_saved", "The note could not be saved on this computer. Nothing was changed."],
  ["offline", "Could not reach AbabilX. Check your internet and try again."],
  ["busy", "Another page is being sent or saved. Try again when it is done."],
  ["too_fast", "That was a lot at once. Wait a minute and try again."],
  ["try_later", "Shared notes are not reachable right now. Try again in a moment."],
]);

/** What to say when a shared note could not be opened. Null when the person stopped it. */
export function openProblem(problem: unknown): string | null {
  if (problem === "cancelled") return null;
  return PROBLEMS.get(problem) ?? "Something went wrong. Try again in a moment.";
}
