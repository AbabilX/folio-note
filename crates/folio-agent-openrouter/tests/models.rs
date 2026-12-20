use folio_agent_openrouter::{default_model, parse_models};

const LIST: &str = r#"{"data":[
 {"id":"openai/gpt-5","name":"OpenAI: GPT-5","context_length":400000,
  "architecture":{"input_modalities":["text","image"]},
  "pricing":{"prompt":"0.00000125","completion":"0.00001"},
  "supported_parameters":["tools","tool_choice","max_tokens"]},
 {"id":"some/no-tools","name":"No tools","context_length":8000,"supported_parameters":["max_tokens"]},
 {"id":"anthropic/claude-sonnet-4.5","name":"Anthropic: Claude Sonnet 4.5","context_length":1000000,
  "architecture":{"input_modalities":["text"]},
  "pricing":{"prompt":"0.000003","completion":"0.000015"},
  "supported_parameters":["tools"]},
 {"name":"missing id","supported_parameters":["tools"]}
]}"#;

#[test]
fn only_models_that_can_call_tools_are_listed() {
    let models = parse_models(LIST).unwrap();
    let ids: Vec<&str> = models.iter().map(|model| model.id.as_str()).collect();
    assert_eq!(ids, ["openai/gpt-5", "anthropic/claude-sonnet-4.5"]);
}

#[test]
fn model_details_are_read() {
    let models = parse_models(LIST).unwrap();
    let gpt = &models[0];
    assert_eq!(gpt.name, "OpenAI: GPT-5");
    assert_eq!(gpt.context_length, Some(400000));
    assert!(gpt.images);
    assert_eq!(gpt.prompt_per_million, Some(1.25));
    assert_eq!(gpt.completion_per_million, Some(10.0));
    assert!(!models[1].images);
}

#[test]
fn a_page_that_is_not_a_model_list_is_an_error() {
    assert!(parse_models("<html>").is_err());
    assert!(parse_models(r#"{"error":"x"}"#).is_err());
}

#[test]
fn the_default_prefers_a_claude_sonnet_then_the_first_tool_model() {
    let models = parse_models(LIST).unwrap();
    assert_eq!(default_model(&models).as_deref(), Some("anthropic/claude-sonnet-4.5"));
    assert_eq!(default_model(&models[..1]).as_deref(), Some("openai/gpt-5"));
    assert_eq!(default_model(&[]), None);
}

#[test]
fn the_model_menu_stays_short_and_always_holds_the_current_model() {
    use folio_agent_openrouter::model_option;
    let mut models = parse_models(LIST).unwrap();
    let template = models[0].clone();
    for index in 0..100 {
        models.push(folio_agent_openrouter::ModelInfo { id: format!("x/{index}"), ..template.clone() });
    }
    let option = model_option(&models, "x/99");
    assert_eq!(option.values.len(), 41);
    assert_eq!(option.values[0].id, "x/99");
    assert_eq!(option.current, "x/99");
    let option = model_option(&models, "openai/gpt-5");
    assert_eq!(option.values.len(), 40);
}
