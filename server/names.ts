/** Names that must not stand on a public board. Add a word here and it is refused. */

/** Refused only as a whole word, because good names contain them: Gandhi, Nazia, chutney, peacock. */
const WORDS = new Set('ass shit sex rape cock dick cunt slut fag nazi anal cum tits porn chut gand gaand lund lauda loda lode randi rand bc mc bsdk mkc bkl lavde'.split(' '));
/** Refused anywhere in the name. */
const PARTS = 'fuck bullshit bitch bastard nigger nigga faggot whore penis vagina pussy asshole hitler madarchod maderchod behenchod bhenchod benchod bhosdi bhosadi chutiya chutia gandu jhant harami haraami'.split(' ');
const once = (t: string) => t.replace(/(.)\1+/gu, '$1');
const plain = (t: string) => t.toLowerCase().replace(/[013457]/g, (n) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[n]!);

export function allowed(name: string) {
  const t = plain(name), joined = once(t.replace(/[^\p{L}]/gu, ''));
  return !t.split(/[^\p{L}\p{M}]+/u).some((w) => WORDS.has(w)) && !WORDS.has(t.replace(/ /g, '')) && !PARTS.some((p) => joined.includes(once(p)));
}
