pub const DEFAULT_COMBO: &str = "Mod+Shift+Space";

const MODIFIER_NAMES: [&str; 4] = ["mod", "ctrl", "alt", "shift"];
const NAMED_KEYS: [&str; 15] = [
    "Space", "Enter", "Tab", "Backspace", "Delete", "Home", "End", "PageUp", "PageDown", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
    "Insert", "Escape",
];
const PUNCTUATION: &str = ",./\\;'[]-=`";

#[derive(Default)]
struct Modifiers {
    command: bool,
    control: bool,
    alt: bool,
    shift: bool,
}

impl Modifiers {
    fn count(&self) -> usize {
        [self.command, self.control, self.alt, self.shift].iter().filter(|on| **on).count()
    }

    fn without_shift(&self) -> usize {
        self.count() - usize::from(self.shift)
    }
}

fn is_function_key(key: &str) -> bool {
    key.strip_prefix('F').and_then(|digits| digits.parse::<u8>().ok()).is_some_and(|number| (1..=12).contains(&number))
}

fn clean_key(text: &str) -> Option<String> {
    let mut chars = text.chars();
    let first = chars.next()?;
    if chars.next().is_none() {
        if first.is_ascii_alphanumeric() {
            return Some(first.to_ascii_uppercase().to_string());
        }
        return PUNCTUATION.contains(first).then(|| first.to_string());
    }
    if let Some(name) = NAMED_KEYS.iter().find(|name| name.eq_ignore_ascii_case(text)) {
        return Some(name.to_string());
    }
    let upper = text.to_ascii_uppercase();
    is_function_key(&upper).then_some(upper)
}

fn read_modifiers(names: &[&str], mac: bool) -> Result<Modifiers, String> {
    let mut found = Modifiers::default();
    for name in names {
        let lower = name.to_ascii_lowercase();
        if !MODIFIER_NAMES.contains(&lower.as_str()) {
            return Err(format!("\"{name}\" is not a modifier key"));
        }
        match lower.as_str() {
            "mod" if mac => found.command = true,
            "mod" | "ctrl" => found.control = true,
            "alt" => found.alt = true,
            _ => found.shift = true,
        }
    }
    Ok(found)
}

fn is_safe(modifiers: &Modifiers, key: &str) -> bool {
    let command_keys = modifiers.without_shift();
    if command_keys == 0 {
        return false;
    }
    modifiers.count() >= 2 || (command_keys == 1 && (key == "Space" || is_function_key(key)))
}

pub fn to_accelerator(combo: &str, mac: bool) -> Result<String, String> {
    let parts: Vec<&str> = combo.split('+').collect();
    let (key_text, names) = parts.split_last().ok_or("pick a shortcut")?;
    let key = clean_key(key_text).ok_or_else(|| format!("\"{key_text}\" cannot be used as a shortcut key"))?;
    let modifiers = read_modifiers(names, mac)?;
    if !is_safe(&modifiers, &key) {
        return Err("Use at least two modifier keys, or one with Space or an F key, so normal typing is never taken over.".to_string());
    }
    let mut out: Vec<&str> = Vec::new();
    for (on, name) in [(modifiers.control, "Control"), (modifiers.alt, "Alt"), (modifiers.shift, "Shift"), (modifiers.command, "Command")] {
        if on {
            out.push(name);
        }
    }
    out.push(&key);
    Ok(out.join("+"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_default_works_on_both_systems() {
        assert_eq!(to_accelerator(DEFAULT_COMBO, true).unwrap(), "Shift+Command+Space");
        assert_eq!(to_accelerator(DEFAULT_COMBO, false).unwrap(), "Control+Shift+Space");
    }

    #[test]
    fn letters_digits_and_function_keys_are_accepted() {
        assert_eq!(to_accelerator("Mod+Alt+k", true).unwrap(), "Alt+Command+K");
        assert_eq!(to_accelerator("Ctrl+Shift+7", false).unwrap(), "Control+Shift+7");
        assert_eq!(to_accelerator("Mod+f9", false).unwrap(), "Control+F9");
    }

    #[test]
    fn one_modifier_is_fine_only_with_space_or_an_f_key() {
        assert!(to_accelerator("Alt+Space", true).is_ok());
        assert!(to_accelerator("Mod+C", true).is_err());
        assert!(to_accelerator("Mod+Q", false).is_err());
    }

    #[test]
    fn shift_alone_is_never_enough() {
        assert!(to_accelerator("Shift+Space", true).is_err());
        assert!(to_accelerator("Shift+A", true).is_err());
    }

    #[test]
    fn a_bare_key_is_refused() {
        assert!(to_accelerator("Space", true).is_err());
        assert!(to_accelerator("F5", true).is_err());
        assert!(to_accelerator("", true).is_err());
    }

    #[test]
    fn mod_and_ctrl_are_the_same_key_on_windows_and_linux() {
        assert!(to_accelerator("Mod+Ctrl+K", false).is_err());
        assert!(to_accelerator("Mod+Ctrl+K", true).is_ok());
    }

    #[test]
    fn unknown_words_are_refused() {
        assert!(to_accelerator("Mod+Shift+Banana", true).is_err());
        assert!(to_accelerator("Hyper+Shift+K", true).is_err());
        assert!(to_accelerator("Mod+Shift+F13", true).is_err());
    }

    #[test]
    fn named_keys_and_punctuation_are_accepted() {
        assert_eq!(to_accelerator("Mod+Shift+enter", false).unwrap(), "Control+Shift+Enter");
        assert_eq!(to_accelerator("Mod+Alt+,", false).unwrap(), "Control+Alt+,");
    }

    #[test]
    fn every_accepted_shortcut_is_understood_by_the_plugin() {
        let combos = ["Mod+Shift+Space", "Mod+Alt+K", "Ctrl+Shift+7", "Alt+F9", "Mod+Shift+Enter", "Mod+Alt+,", "Mod+Shift+ArrowUp", "Mod+Shift+PageDown", "Mod+Alt+-"];
        for combo in combos {
            let text = to_accelerator(combo, true).unwrap();
            assert!(tauri_plugin_global_shortcut::Shortcut::try_from(text.as_str()).is_ok(), "{combo} -> {text}");
        }
    }
}
