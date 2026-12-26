use super::name_key;

const MAX_QUERY_CHARS: usize = 200;
const MAX_WORDS: usize = 16;
const MIN_BASE_LETTERS: usize = 2;
const ENDING_PASSES: usize = 2;
const EDGE_MARKS: [char; 13] = ['?', '!', '.', ',', ';', ':', '"', '\'', '(', ')', '[', ']', '।'];

const COMMON_WORDS: &str = "a an the is are was were be been am do does did how what when where who why which much many \
of in on at to for and or it its this that these those my me i we you our your with from about there \
কত কি কী কোথায় কোথায় কখন কে কেন কোন কোনো কিভাবে কীভাবে হল হলো ছিল আছে ছিলো এবং ও আর টা আমার আমাদের এই সেই যে তা না";

const ENDINGS: [&str; 22] = [
    "গুলোর", "গুলির", "গুলো", "গুলি", "য়ের", "য়ের", "দের", "টির", "টার", "ের", "এর", "টা", "টি", "কে", "তে", "রা", "য়", "য়", "র", "ে", "ও", "ই",
];

pub(super) struct Word {
    pub forms: Vec<String>,
}

pub(super) fn clean_query(text: &str) -> String {
    let printable = text.chars().take(MAX_QUERY_CHARS).map(|c| if c.is_control() { ' ' } else { c });
    printable.collect::<String>().trim().to_string()
}

fn is_base_letter(c: char) -> bool {
    matches!(c, '\u{0985}'..='\u{09B9}' | '\u{09CE}' | '\u{09DC}'..='\u{09E1}' | '\u{09F0}' | '\u{09F1}')
}

fn without_ending(word: &str) -> Option<&str> {
    ENDINGS
        .iter()
        .filter_map(|ending| word.strip_suffix(ending))
        .find(|stem| stem.chars().filter(|c| is_base_letter(*c)).count() >= MIN_BASE_LETTERS)
}

fn stem(word: &str) -> &str {
    (0..ENDING_PASSES).fold(word, |current, _| without_ending(current).unwrap_or(current))
}

fn is_common(word: &str) -> bool {
    let wanted = name_key(word);
    COMMON_WORDS.split_whitespace().any(|common| name_key(common) == wanted)
}

fn word_of(term: &str) -> Word {
    let mut forms = vec![term.to_string()];
    if stem(term) != term {
        forms.push(stem(term).to_string());
    }
    Word { forms }
}

pub(super) fn terms(text: &str) -> Vec<&str> {
    let trimmed = text.split_whitespace().map(|term| term.trim_matches(EDGE_MARKS));
    trimmed.filter(|term| term.chars().any(char::is_alphanumeric)).take(MAX_WORDS).collect()
}

pub(super) fn query_words(text: &str) -> Vec<Word> {
    let all = terms(text);
    let telling: Vec<&str> = all.iter().copied().filter(|term| !is_common(term)).collect();
    let chosen = if telling.is_empty() { all } else { telling };
    chosen.into_iter().map(word_of).collect()
}

fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || matches!(c, '\u{0980}'..='\u{09FF}' | '\u{200C}' | '\u{200D}')
}

pub(super) fn starts_a_word(haystack: &str, needle: &str) -> bool {
    !needle.is_empty()
        && haystack.match_indices(needle).any(|(start, _)| !haystack[..start].chars().next_back().is_some_and(is_word_char))
}

pub(super) fn has_whole_word(haystack: &str, needle: &str) -> bool {
    !needle.is_empty()
        && haystack.match_indices(needle).any(|(start, _)| {
            let before = haystack[..start].chars().next_back();
            let after = haystack[start + needle.len()..].chars().next();
            !before.is_some_and(is_word_char) && !after.is_some_and(is_word_char)
        })
}

#[cfg(test)]
mod tests {
    use super::{has_whole_word, query_words, starts_a_word, stem};

    #[test]
    fn bangla_endings_come_off_but_two_letters_stay() {
        assert_eq!(stem("খরচের"), "খরচ");
        assert_eq!(stem("বইগুলো"), "বই");
        assert_eq!(stem("বই"), "বই");
    }

    #[test]
    fn common_words_drop_unless_nothing_else_is_left() {
        assert_eq!(query_words("how much was the cost?").len(), 1);
        assert_eq!(query_words("the was").len(), 2);
    }

    #[test]
    fn a_word_start_is_not_the_middle_of_a_word() {
        assert!(starts_a_word("big oscar car", "car"));
        assert!(!starts_a_word("oscar", "car"));
    }

    #[test]
    fn a_whole_word_ends_where_the_word_ends() {
        assert!(has_whole_word("order 120, order 12.", "12"));
        assert!(!has_whole_word("order 120", "12") && !has_whole_word("বাজারের", "বাজার"));
        assert!(!has_whole_word("order", ""));
    }
}
