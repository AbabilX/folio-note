pub const HIDDEN_ARG: &str = "--hidden";

pub fn launched_hidden(args: &[String]) -> bool {
    args.iter().skip(1).any(|arg| arg == HIDDEN_ARG)
}

pub fn should_hide_on_close(background_on: bool, quitting: bool) -> bool {
    background_on && !quitting
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DockPolicy {
    Regular,
    Accessory,
}

pub fn dock_policy(main_visible: bool, background_on: bool) -> DockPolicy {
    if main_visible || !background_on {
        DockPolicy::Regular
    } else {
        DockPolicy::Accessory
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(list: &[&str]) -> Vec<String> {
        list.iter().map(|arg| arg.to_string()).collect()
    }

    #[test]
    fn hidden_flag_is_found_after_the_program_name() {
        assert!(launched_hidden(&args(&["folio-note", "--hidden"])));
    }

    #[test]
    fn a_normal_launch_is_not_hidden() {
        assert!(!launched_hidden(&args(&["folio-note"])));
        assert!(!launched_hidden(&args(&[])));
    }

    #[test]
    fn the_program_name_alone_never_counts() {
        assert!(!launched_hidden(&args(&["--hidden"])));
    }

    #[test]
    fn similar_words_do_not_count() {
        assert!(!launched_hidden(&args(&["folio-note", "--hidden=no", "hidden"])));
    }

    #[test]
    fn closing_hides_when_background_is_on() {
        assert!(should_hide_on_close(true, false));
    }

    #[test]
    fn closing_really_closes_when_background_is_off() {
        assert!(!should_hide_on_close(false, false));
    }

    #[test]
    fn quitting_is_never_blocked() {
        assert!(!should_hide_on_close(true, true));
        assert!(!should_hide_on_close(false, true));
    }

    #[test]
    fn a_shown_main_window_keeps_the_dock_icon() {
        assert_eq!(dock_policy(true, true), DockPolicy::Regular);
        assert_eq!(dock_policy(true, false), DockPolicy::Regular);
    }

    #[test]
    fn a_hidden_main_window_in_background_mode_drops_the_dock_icon() {
        assert_eq!(dock_policy(false, true), DockPolicy::Accessory);
    }

    #[test]
    fn without_background_mode_the_dock_icon_stays() {
        assert_eq!(dock_policy(false, false), DockPolicy::Regular);
    }
}
