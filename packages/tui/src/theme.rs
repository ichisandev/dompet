use ratatui::style::Color;

#[derive(Clone)]
pub struct Theme {
    pub name: &'static str,
    pub bg: Color,
    pub surface: Color,
    pub text: Color,
    pub text_muted: Color,
    pub text_faint: Color,
    pub primary: Color,
    pub positive: Color,
    pub negative: Color,
    pub yellow: Color,
}

fn hex(s: &str) -> Color {
    let s = s.trim_start_matches('#');
    let r = u8::from_str_radix(&s[0..2], 16).unwrap();
    let g = u8::from_str_radix(&s[2..4], 16).unwrap();
    let b = u8::from_str_radix(&s[4..6], 16).unwrap();
    Color::Rgb(r, g, b)
}

pub const THEME_COUNT: usize = 11;

pub fn all_themes() -> [Theme; THEME_COUNT] {
    [
        Theme { name: "ledger",     bg: hex("#141415"), surface: hex("#19191b"), text: hex("#ededed"), text_muted: hex("#a1a1a6"), text_faint: hex("#85858b"), primary: hex("#d4a054"), positive: hex("#4cc38a"), negative: hex("#e5484d"), yellow: hex("#d4a054") },
        Theme { name: "rosepine",   bg: hex("#191724"), surface: hex("#1f1d2e"), text: hex("#e0def4"), text_muted: hex("#908caa"), text_faint: hex("#6e6a86"), primary: hex("#c4a7e7"), positive: hex("#9ccfd8"), negative: hex("#eb6f92"), yellow: hex("#f6c177") },
        Theme { name: "nord",       bg: hex("#2e3440"), surface: hex("#3b4252"), text: hex("#eceff4"), text_muted: hex("#d8dee9"), text_faint: hex("#4c566a"), primary: hex("#88c0d0"), positive: hex("#a3be8c"), negative: hex("#bf616a"), yellow: hex("#ebcb8b") },
        Theme { name: "catppuccin", bg: hex("#1e1e2e"), surface: hex("#313244"), text: hex("#cdd6f4"), text_muted: hex("#a6adc8"), text_faint: hex("#585b70"), primary: hex("#cba6f7"), positive: hex("#a6e3a1"), negative: hex("#f38ba8"), yellow: hex("#f9e2af") },
        Theme { name: "tokyonight", bg: hex("#1a1b26"), surface: hex("#24283b"), text: hex("#c0caf5"), text_muted: hex("#a9b1d6"), text_faint: hex("#565f89"), primary: hex("#7aa2f7"), positive: hex("#9ece6a"), negative: hex("#f7768e"), yellow: hex("#e0af68") },
        Theme { name: "gruvbox",    bg: hex("#282828"), surface: hex("#3c3836"), text: hex("#ebdbb2"), text_muted: hex("#bdae93"), text_faint: hex("#665c54"), primary: hex("#fabd2f"), positive: hex("#b8bb26"), negative: hex("#fb4934"), yellow: hex("#fe8019") },
        Theme { name: "dracula",    bg: hex("#282a36"), surface: hex("#44475a"), text: hex("#f8f8f2"), text_muted: hex("#bfbfbf"), text_faint: hex("#6272a4"), primary: hex("#bd93f9"), positive: hex("#50fa7b"), negative: hex("#ff5555"), yellow: hex("#ffb86c") },
        Theme { name: "kanagawa",   bg: hex("#1f1f28"), surface: hex("#2a2a37"), text: hex("#dcd7ba"), text_muted: hex("#c8c093"), text_faint: hex("#54546d"), primary: hex("#7e9cd8"), positive: hex("#98bb6c"), negative: hex("#e82424"), yellow: hex("#ffa066") },
        Theme { name: "everforest", bg: hex("#272e33"), surface: hex("#2e383c"), text: hex("#d3c6aa"), text_muted: hex("#a7c080"), text_faint: hex("#859289"), primary: hex("#a7c080"), positive: hex("#a7c080"), negative: hex("#e67e80"), yellow: hex("#dbbc7f") },
        Theme { name: "rosepine-dawn", bg: hex("#faf4ed"), surface: hex("#fffaf3"), text: hex("#575279"), text_muted: hex("#797593"), text_faint: hex("#9893a5"), primary: hex("#907aa9"), positive: hex("#56949f"), negative: hex("#b4637a"), yellow: hex("#ea9d34") },
        Theme { name: "catppuccin-latte", bg: hex("#eff1f5"), surface: hex("#e6e9ef"), text: hex("#4c4f69"), text_muted: hex("#6c6f85"), text_faint: hex("#9ca0b0"), primary: hex("#8839ef"), positive: hex("#40a02b"), negative: hex("#d20f39"), yellow: hex("#df8e1d") },
    ]
}
