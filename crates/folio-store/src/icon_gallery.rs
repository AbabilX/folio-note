pub const ICON_NAMES: &[&str] = &[
    "Note01", "Notebook", "Book01", "BookOpen01", "Bookmark01", "File01", "DocumentCode", "PencilEdit01",
    "Folder01", "Folder02", "FolderLibrary", "Archive", "Inbox",
    "Code", "SourceCode", "CommandLine", "ComputerTerminal01", "Database01", "Bug01", "Github", "Laptop", "Robot01",
    "Star", "Heart", "Rocket01", "Idea01", "Sparkles", "Fire", "Zap", "Flag01", "Target01", "Award01", "Trophy",
    "Pin", "Tag01", "Link01",
    "Calendar01", "CheckList", "TaskDone01", "CheckmarkCircle01", "Clock01", "Kanban", "DashboardSquare01",
    "ChartLineData01", "PieChart",
    "Home01", "Briefcase01", "Mortarboard01", "Globe02", "Location01", "Airplane01", "Car01", "ShoppingCart01",
    "Wallet01", "Coffee01", "Gift",
    "MusicNote01", "Camera01", "Image01", "Headphones", "Palette", "GameController01", "Puzzle",
    "Leaf01", "Plant01", "Tree01", "Sun01", "Moon01", "Atom01", "Brain",
    "User", "UserGroup", "Mail01", "Message01", "Megaphone01",
    "Settings01", "Wrench01", "Dumbbell01",
];

pub const ICON_COLORS: &[&str] = &[
    "gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "brown",
];

pub const PREFIX: &str = "hi:";

pub fn is_gallery_icon(value: &str) -> bool {
    let Some(rest) = value.strip_prefix(PREFIX) else {
        return false;
    };
    match rest.split_once(':') {
        Some((name, color)) => ICON_NAMES.contains(&name) && ICON_COLORS.contains(&color),
        None => false,
    }
}
