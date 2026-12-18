use crate::match_expression;

#[test]
fn plain_words_are_quoted_and_the_last_one_is_a_prefix() {
    assert_eq!(match_expression("meeting notes").unwrap(), "\"meeting\" \"notes\"*");
}

#[test]
fn empty_or_blank_input_gives_nothing() {
    assert_eq!(match_expression(""), None);
    assert_eq!(match_expression("   \t "), None);
    assert_eq!(match_expression("() * \" ।"), None);
}

#[test]
fn quotes_are_doubled_inside_a_term() {
    assert_eq!(match_expression("say\"hi").unwrap(), "\"say\"\"hi\"*");
}

#[test]
fn operators_from_the_user_stay_plain_words() {
    assert_eq!(match_expression("a OR b").unwrap(), "\"a\" \"OR\" \"b\"*");
    assert_eq!(match_expression("NOT x").unwrap(), "\"NOT\" \"x\"*");
    assert_eq!(match_expression("NEAR(a b)").unwrap(), "\"NEAR(a\" \"b)\"*");
    assert_eq!(match_expression("title:x").unwrap(), "\"title:x\"*");
    assert_eq!(match_expression("^start").unwrap(), "\"^start\"*");
}

#[test]
fn bangla_words_are_kept_whole() {
    assert_eq!(match_expression("সোনার বাংলা").unwrap(), "\"সোনার\" \"বাংলা\"*");
}

#[test]
fn very_long_input_is_cut_to_a_few_terms() {
    let long = "word ".repeat(100);
    assert_eq!(match_expression(&long).unwrap().matches("word").count(), 16);
}

#[test]
fn a_huge_single_word_is_cut_short() {
    let huge = "a".repeat(10_000);
    assert!(match_expression(&huge).unwrap().len() < 300);
}
