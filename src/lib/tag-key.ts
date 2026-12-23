const BANGLA_FORMS: [string, string][] = [
  ["\u09C7\u09BE", "\u09CB"],
  ["\u09C7\u09D7", "\u09CC"],
  ["\u09DC", "\u09A1\u09BC"],
  ["\u09DD", "\u09A2\u09BC"],
  ["\u09DF", "\u09AF\u09BC"],
];

export function tagKey(tag: string): string {
  return BANGLA_FORMS.reduce((text, [from, to]) => text.split(from).join(to), tag.toLowerCase());
}
