use folio_agent_openrouter::{StreamPiece, StreamReader};

fn feed(lines: &[&str]) -> (Vec<StreamPiece>, StreamReader) {
    let mut reader = StreamReader::default();
    let mut pieces = Vec::new();
    for line in lines {
        pieces.extend(reader.feed_line(line));
    }
    (pieces, reader)
}

#[test]
fn text_arrives_in_pieces_and_comments_are_skipped() {
    let (pieces, reader) = feed(&[
        ": OPENROUTER PROCESSING",
        r#"data: {"choices":[{"delta":{"content":"Hel"}}]}"#,
        "",
        r#"data: {"choices":[{"delta":{"content":"lo"}}]}"#,
        r#"data: {"choices":[{"delta":{},"finish_reason":"stop"}]}"#,
        "data: [DONE]",
    ]);
    assert_eq!(pieces, vec![StreamPiece::Text("Hel".into()), StreamPiece::Text("lo".into()), StreamPiece::Done]);
    let done = reader.finish();
    assert_eq!(done.text, "Hello");
    assert_eq!(done.finish_reason.as_deref(), Some("stop"));
    assert!(done.tool_calls.is_empty());
}

#[test]
fn reasoning_is_kept_apart_from_the_answer() {
    let (pieces, reader) = feed(&[r#"data: {"choices":[{"delta":{"reasoning":"think"}}]}"#]);
    assert_eq!(pieces, vec![StreamPiece::Reasoning("think".into())]);
    assert_eq!(reader.finish().text, "");
}

#[test]
fn tool_calls_are_joined_by_index() {
    let (_, reader) = feed(&[
        r#"data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_a","type":"function","function":{"name":"read_page","arguments":""}}]}}]}"#,
        r#"data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"{\"page_id\":"}}]}}]}"#,
        r#"data: {"choices":[{"delta":{"tool_calls":[{"index":1,"id":"call_b","function":{"name":"list_spaces","arguments":"{}"}}]}}]}"#,
        r#"data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"7}"}}]}}]}"#,
        r#"data: {"choices":[{"delta":{},"finish_reason":"tool_calls"}]}"#,
    ]);
    let done = reader.finish();
    assert_eq!(done.tool_calls.len(), 2);
    assert_eq!(done.tool_calls[0].id, "call_a");
    assert_eq!(done.tool_calls[0].name, "read_page");
    assert_eq!(done.tool_calls[0].arguments, r#"{"page_id":7}"#);
    assert_eq!(done.tool_calls[1].name, "list_spaces");
}

#[test]
fn a_tool_call_without_an_id_gets_one() {
    let (_, reader) = feed(&[r#"data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"name":"grep","arguments":"{}"}}]}}]}"#]);
    let done = reader.finish();
    assert!(!done.tool_calls[0].id.is_empty());
}

#[test]
fn usage_and_cost_are_read() {
    let (_, reader) = feed(&[r#"data: {"choices":[],"usage":{"prompt_tokens":120,"completion_tokens":30,"cost":0.0042}}"#]);
    let usage = reader.finish().usage.unwrap();
    assert_eq!(usage.prompt_tokens, 120);
    assert_eq!(usage.completion_tokens, 30);
    assert_eq!(usage.cost, Some(0.0042));
}

#[test]
fn an_error_inside_the_stream_is_reported() {
    let (_, reader) = feed(&[r#"data: {"error":{"code":502,"message":"Provider returned error"},"choices":[{"delta":{},"finish_reason":"error"}]}"#]);
    let done = reader.finish();
    assert_eq!(done.error.as_deref(), Some("Provider returned error"));
}

#[test]
fn broken_lines_are_ignored() {
    let (pieces, reader) = feed(&["data: {oops", "event: x", "data: 12"]);
    assert!(pieces.is_empty());
    assert_eq!(reader.finish().text, "");
}

#[test]
fn a_reply_that_never_ends_is_noticed() {
    let mut reader = StreamReader::default();
    let piece = format!(r#"data: {{"choices":[{{"delta":{{"content":"{}"}}}}]}}"#, "a".repeat(100_000));
    for _ in 0..30 {
        reader.feed_line(&piece);
    }
    assert!(!reader.too_big());
    for _ in 0..30 {
        reader.feed_line(&piece);
    }
    assert!(reader.too_big());
}
