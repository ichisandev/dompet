use ratatui::{
    layout::{Constraint, Direction, Layout, Rect},
    style::{Modifier, Style},
    text::{Line, Span},
    widgets::{Block, Borders, Cell, Gauge, Paragraph, Row, Table, Tabs, Wrap},
    Frame,
};
use crate::app::*;
use crate::theme::Theme;

macro_rules! s {
    ($color:expr) => { Style::default().fg($color) };
    ($color:expr, bold) => { Style::default().fg($color).add_modifier(Modifier::BOLD) };
    (bg $color:expr) => { Style::default().bg($color) };
}

pub fn draw(f: &mut Frame, app: &App) {
    let t = &app.theme;
    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Length(3), Constraint::Min(0), Constraint::Length(1)])
        .split(f.area());

    let titles: Vec<Line> = Tab::ALL.iter()
        .map(|tab| Line::from(format!(" {} ", tab.label())))
        .collect();
    let tabs = Tabs::new(titles)
        .select(Tab::ALL.iter().position(|tab| *tab == app.tab).unwrap())
        .style(s!(t.text_muted))
        .highlight_style(s!(t.primary, bold))
        .block(Block::default().borders(Borders::BOTTOM).border_style(s!(t.text_faint)).title(" Dompet 💰 ").title_style(s!(t.primary, bold)));
    f.render_widget(tabs, chunks[0]);

    // For grouped tabs, split into sidebar + content
    let subtabs = app.tab.subtabs();
    if subtabs.is_empty() {
        // Direct content
        match app.tab {
            Tab::Dashboard => draw_dashboard(f, app, chunks[1], t),
            Tab::Transactions => draw_transactions(f, app, chunks[1], t),
            Tab::Accounts => draw_accounts(f, app, chunks[1], t),
            _ => {}
        }
    } else {
        let hsplit = Layout::default()
            .direction(Direction::Horizontal)
            .constraints([Constraint::Length(16), Constraint::Min(0)])
            .split(chunks[1]);

        // Sidebar
        let sidebar_items: Vec<Line> = subtabs.iter().map(|s| {
            let active = *s == app.subtab;
            Line::from(Span::styled(
                format!("{}{}", if active { "▸ " } else { "  " }, s.label()),
                if active { s!(t.primary, bold) } else { s!(t.text_muted) },
            ))
        }).collect();
        f.render_widget(
            Paragraph::new(sidebar_items).block(Block::default().borders(Borders::RIGHT).border_style(s!(t.text_faint))),
            hsplit[0],
        );

        // Content
        match app.subtab {
            SubTab::Categories => draw_categories(f, app, hsplit[1], t),
            SubTab::Labels => draw_labels(f, app, hsplit[1], t),
            SubTab::Payees => draw_payees(f, app, hsplit[1], t),
            SubTab::Budgets => draw_budgets(f, app, hsplit[1], t),
            SubTab::Goals => draw_goals(f, app, hsplit[1], t),
            SubTab::Recurring => draw_recurring(f, app, hsplit[1], t),
            SubTab::Reconcile => draw_reconcile(f, app, hsplit[1], t),
            SubTab::Settings => draw_settings(f, app, hsplit[1], t),
        }
    }

    let status_text = if let Some(ref e) = app.error {
        Span::styled(format!(" ✗ {} ", e), s!(t.negative))
    } else if app.loading {
        Span::styled(" Loading... ", s!(t.yellow))
    } else if let Some(ref s) = app.status {
        Span::styled(format!(" ✓ {} ", s), Style::default().fg(t.positive))
    } else {
        let help = match app.tab {
            Tab::Dashboard => "j/k:navigate sections  r:refresh  q:quit  1-6:tabs",
            Tab::Transactions => "a:add  e:edit  d:delete  /:search  f:filter  n/p:page  x:trash  u:restore",
            Tab::Accounts => "a:add  h:toggle hidden  d:delete  t:transfer  j/k:scroll",
            Tab::Manage | Tab::Planning | Tab::Tools => {
                match app.subtab {
                    SubTab::Categories => "a:add  e:rename  d:delete  ←/→:switch  j/k:scroll",
                    SubTab::Labels => "a:add  e:rename  d:delete  ←/→:switch  j/k:scroll",
                    SubTab::Payees => "←/→:switch  j/k:scroll",
                    SubTab::Budgets => "a:add  d:delete  ←/→:switch  j/k:scroll",
                    SubTab::Goals => "d:delete  c:+100k  ←/→:switch  j/k:scroll",
                    SubTab::Recurring => "a:add  d:delete  t:toggle  p:process  ←/→:switch",
                    SubTab::Reconcile => "a:new  ←/→:switch  j/k:scroll",
                    SubTab::Settings => "h/l:change  ←/→:switch  j/k:select",
                }
            }
        };
        Span::styled(format!(" {} ", help), s!(t.text_faint))
    };
    f.render_widget(Paragraph::new(Line::from(status_text)), chunks[2]);
}

fn blk<'a>(title: &'a str, t: &Theme) -> Block<'a> {
    Block::default().borders(Borders::ALL).border_style(s!(t.text_faint)).title(title).title_style(s!(t.primary, bold))
}

fn sec_title<'a>(title: &'a str, idx: usize, active: usize, t: &Theme) -> Block<'a> {
    let style = if idx == active { s!(t.primary, bold) } else { s!(t.text_faint) };
    let marker = if idx == active { "▸ " } else { "  " };
    Block::default().borders(Borders::ALL).border_style(if idx == active { s!(t.primary) } else { s!(t.text_faint) })
        .title(format!("{}{}", marker, title)).title_style(style)
}

fn draw_dashboard(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    let sec = app.dash_section;
    // Active section expands, others collapse to title-only
    let constraints: Vec<Constraint> = (0..5).map(|i| {
        if i == sec { Constraint::Percentage(50) } else { Constraint::Length(3) }
    }).collect();

    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints(constraints)
        .split(area);

    // 0: Summary
    let total: f64 = app.balances.iter().filter(|b| !b.hidden).map(|b| b.balance).sum();
    let summary = Paragraph::new(Line::from(vec![
        Span::styled(" Bal:", s!(t.text_muted)),
        Span::styled(format_rupiah(total), s!(if total >= 0.0 { t.positive } else { t.negative }, bold)),
        Span::raw("  "),
        Span::styled("+", s!(t.positive)),
        Span::styled(format_rupiah(app.summary.income), s!(t.positive)),
        Span::raw(" "),
        Span::styled("-", s!(t.negative)),
        Span::styled(format_rupiah(app.summary.expenses), s!(t.negative)),
        Span::raw(" "),
        Span::styled("=", s!(t.text_muted)),
        Span::styled(format_rupiah(app.summary.net), s!(if app.summary.net >= 0.0 { t.positive } else { t.negative })),
    ])).block(sec_title(" Summary ", 0, sec, t));
    f.render_widget(summary, chunks[0]);

    // 1: Accounts
    let rows: Vec<Row> = app.balances.iter().map(|b| {
        let bal = if b.hidden { "••••••".into() } else if let Some(g) = b.grams {
            format!("{} ({}g)", format_rupiah(b.balance), g)
        } else { format_rupiah(b.balance) };
        let color = if b.hidden { t.text_faint } else if b.balance >= 0.0 { t.positive } else { t.negative };
        Row::new(vec![
            Cell::from(if b.hidden { format!("{} ×", b.name) } else { b.name.clone() }).style(s!(if b.hidden { t.text_faint } else { t.text })),
            Cell::from(bal).style(s!(color)),
        ])
    }).collect();
    f.render_widget(Table::new(rows, [Constraint::Percentage(50), Constraint::Percentage(50)])
        .block(sec_title(" Accounts ", 1, sec, t)), chunks[1]);

    // 2: Expense structure
    draw_expense_structure(f, app, chunks[2], t, sec == 2);

    // 3: Cashflow
    draw_cashflow(f, app, chunks[3], t, sec == 3);

    // 4: Recent
    let rows: Vec<Row> = app.recent.iter().map(|tx| {
        let color = if tx.amount >= 0.0 { t.positive } else { t.negative };
        let cat = tx.category.as_ref().map(|c| c.name.as_str()).unwrap_or("");
        let note = if tx.note.is_empty() { cat } else { &tx.note };
        Row::new(vec![
            Cell::from(format_date_display(&tx.date)).style(s!(t.text_faint)),
            Cell::from(note.to_string()).style(s!(t.text)),
            Cell::from(format_rupiah(tx.amount)).style(s!(color)),
        ])
    }).collect();
    f.render_widget(Table::new(rows, [Constraint::Length(12), Constraint::Min(10), Constraint::Length(18)])
        .block(sec_title(" Recent ", 4, sec, t)), chunks[4]);
}

fn draw_expense_structure(f: &mut Frame, app: &App, area: Rect, t: &Theme, active: bool) {
    let block = sec_title(" Expenses ", 2, if active { 2 } else { usize::MAX }, t);
    if app.expense_structure.is_empty() || !active {
        f.render_widget(Paragraph::new(if app.expense_structure.is_empty() {
            Span::styled(" No data", s!(t.text_faint))
        } else {
            let top3: Vec<String> = app.expense_structure.iter().take(3)
                .map(|e| format!("{} {}", e.category.as_deref().unwrap_or("?"), format_rupiah(e.total)))
                .collect();
            Span::styled(format!(" {}", top3.join("  ")), s!(t.text_muted))
        }).block(block), area);
        return;
    }

    let inner = block.inner(area);
    f.render_widget(block, area);

    let max_total = app.expense_structure.iter().map(|e| e.total).fold(0.0_f64, f64::max);
    let count = (inner.height as usize).min(app.expense_structure.len());

    let rows = Layout::default()
        .direction(Direction::Vertical)
        .constraints((0..count).map(|_| Constraint::Length(1)).collect::<Vec<_>>())
        .split(inner);

    for (i, e) in app.expense_structure.iter().take(count).enumerate() {
        let cat = e.category.as_deref().unwrap_or("?");
        let bar_space = (inner.width as f64 - 30.0).max(1.0);
        let bar_w = if max_total > 0.0 { (e.total / max_total * bar_space) as usize } else { 0 };
        f.render_widget(Paragraph::new(Line::from(vec![
            Span::styled(format!("{:<16} ", truncate(cat, 15)), s!(t.text)),
            Span::styled("█".repeat(bar_w), s!(t.negative)),
            Span::styled(format!(" {}", format_rupiah(e.total)), s!(t.text_muted)),
        ])), rows[i]);
    }
}

fn draw_cashflow(f: &mut Frame, app: &App, area: Rect, t: &Theme, active: bool) {
    let block = sec_title(" Cash Flow ", 3, if active { 3 } else { usize::MAX }, t);
    if app.cashflow.is_empty() || !active {
        f.render_widget(Paragraph::new(if app.cashflow.is_empty() {
            Span::styled(" No data", s!(t.text_faint))
        } else if let Some(last) = app.cashflow.last() {
            Span::styled(format!(" Latest: +{} -{}", format_rupiah(last.income), format_rupiah(last.expenses)), s!(t.text_muted))
        } else {
            Span::styled(" ", s!(t.text_faint))
        }).block(block), area);
        return;
    }

    let inner = block.inner(area);
    f.render_widget(block, area);

    let max_val = app.cashflow.iter()
        .flat_map(|cf| [cf.income, cf.expenses])
        .fold(0.0_f64, f64::max);

    let max_pairs = inner.height as usize / 2;
    let items: Vec<_> = app.cashflow.iter().rev().take(max_pairs).collect::<Vec<_>>().into_iter().rev().cloned().collect();

    let rows = Layout::default()
        .direction(Direction::Vertical)
        .constraints(items.iter().flat_map(|_| [Constraint::Length(1), Constraint::Length(1)]).collect::<Vec<_>>())
        .split(inner);

    let bar_max = (inner.width as f64 - 25.0).max(1.0);
    for (i, cf) in items.iter().enumerate() {
        let label = if cf.period.len() >= 7 { &cf.period[..7] } else { &cf.period };
        let inc_w = if max_val > 0.0 { (cf.income / max_val * bar_max) as usize } else { 0 };
        let exp_w = if max_val > 0.0 { (cf.expenses / max_val * bar_max) as usize } else { 0 };

        if i * 2 < rows.len() {
            f.render_widget(Paragraph::new(Line::from(vec![
                Span::styled(format!("{} + ", label), s!(t.text_faint)),
                Span::styled("█".repeat(inc_w), s!(t.positive)),
                Span::styled(format!(" {}", format_rupiah(cf.income)), s!(t.text_muted)),
            ])), rows[i * 2]);
        }
        if i * 2 + 1 < rows.len() {
            f.render_widget(Paragraph::new(Line::from(vec![
                Span::styled("         - ", s!(t.text_faint)),
                Span::styled("█".repeat(exp_w), s!(t.negative)),
                Span::styled(format!(" {}", format_rupiah(cf.expenses)), s!(t.text_muted)),
            ])), rows[i * 2 + 1]);
        }
    }
}

fn truncate(s: &str, max: usize) -> String {
    if s.chars().count() <= max { s.to_string() } else { format!("{}…", s.chars().take(max - 1).collect::<String>()) }
}

fn draw_transactions(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.tx_form_active { return draw_form(f, app, area, t, FormKind::Transaction); }

    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints(if app.show_trash {
            vec![Constraint::Length(1), Constraint::Percentage(60), Constraint::Percentage(40), Constraint::Length(1)]
        } else {
            vec![Constraint::Length(1), Constraint::Min(0), Constraint::Length(0), Constraint::Length(1)]
        })
        .split(area);

    let mut filter_spans = vec![Span::styled(" ", Style::default())];
    if !app.tx_search.is_empty() {
        filter_spans.push(Span::styled(format!("search:'{}' ", app.tx_search), s!(t.yellow)));
    }
    if !app.tx_filter_type.is_empty() {
        filter_spans.push(Span::styled(format!("type:{} ", app.tx_filter_type), s!(t.yellow)));
    }
    if app.searching {
        filter_spans.push(Span::styled(format!("/{}", app.tx_search), s!(t.primary)));
    }
    f.render_widget(Paragraph::new(Line::from(filter_spans)), chunks[0]);

    let header = Row::new(vec!["Date", "Account", "Category", "Note", "Amount"])
        .style(s!(t.primary, bold));
    let rows: Vec<Row> = app.transactions.iter().enumerate().map(|(i, tx)| {
        let color = if tx.amount >= 0.0 { t.positive } else { t.negative };
        let sel = if i == app.tx_selected { s!(bg t.surface) } else { Style::default() };
        Row::new(vec![
            Cell::from(format_date_display(&tx.date)),
            Cell::from(tx.account.as_ref().map(|a| a.name.as_str()).unwrap_or("").to_string()),
            Cell::from(tx.category.as_ref().map(|c| c.name.as_str()).unwrap_or("").to_string()),
            Cell::from(tx.note.clone()),
            Cell::from(format_rupiah(tx.amount)).style(s!(color)),
        ]).style(sel)
    }).collect();
    let table = Table::new(rows, [
        Constraint::Length(12), Constraint::Length(16), Constraint::Length(20),
        Constraint::Min(10), Constraint::Length(18),
    ]).header(header).block(blk(" Transactions ", t));
    f.render_widget(table, chunks[1]);

    // Trash view
    if app.show_trash {
        let trash_rows: Vec<Row> = app.trash.iter().enumerate().map(|(i, tx)| {
            let sel = if i == app.trash_selected { s!(bg t.surface) } else { Style::default() };
            Row::new(vec![
                Cell::from(format_date_display(&tx.date)),
                Cell::from(tx.note.clone()),
                Cell::from(format_rupiah(tx.amount)).style(s!(if tx.amount >= 0.0 { t.positive } else { t.negative })),
            ]).style(sel)
        }).collect();
        let trash_table = Table::new(trash_rows, [Constraint::Length(12), Constraint::Min(10), Constraint::Length(18)])
            .block(blk(" Trash (u:restore) ", t));
        f.render_widget(trash_table, chunks[2]);
    }

    f.render_widget(Paragraph::new(Span::styled(
        format!(" Page {}/{} ", app.tx_page, app.tx_total_pages), s!(t.text_faint)
    )), chunks[3]);
}

fn draw_accounts(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.acc_form_active { return draw_form(f, app, area, t, FormKind::Account); }
    if app.transfer_active { return draw_form(f, app, area, t, FormKind::Transfer); }

    let header = Row::new(vec!["Name", "Type", "Balance", "Hidden"]).style(s!(t.primary, bold));
    let rows: Vec<Row> = app.accounts.iter().enumerate().map(|(i, a)| {
        let sel = if i == app.acc_selected { s!(bg t.surface) } else { Style::default() };
        let bal = app.balances.iter().find(|b| b.name == a.name);
        let balance = bal.map(|b| b.balance).unwrap_or(a.initial_balance);
        let bal_str = if let Some(b) = bal.filter(|b| b.grams.is_some()) {
            format!("{} ({}g)", format_rupiah(balance), b.grams.unwrap())
        } else { format_rupiah(balance) };
        let color = if balance >= 0.0 { t.positive } else { t.negative };
        Row::new(vec![
            Cell::from(a.name.clone()).style(s!(t.text)),
            Cell::from(a.asset_type.clone()).style(s!(t.text_muted)),
            Cell::from(bal_str).style(s!(color)),
            Cell::from(if a.hidden { "✓" } else { "" }).style(s!(t.text_faint)),
        ]).style(sel)
    }).collect();
    let table = Table::new(rows, [
        Constraint::Min(20), Constraint::Length(8), Constraint::Length(18), Constraint::Length(8),
    ]).header(header).block(blk(" Accounts ", t));
    f.render_widget(table, area);
}

fn draw_budgets(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.budget_form_active { return draw_form(f, app, area, t, FormKind::Budget); }

    if app.budgets.is_empty() {
        f.render_widget(Paragraph::new(Span::styled(" No budgets. Press 'a' to add one.", s!(t.text_faint))), area);
        return;
    }

    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints(app.budgets.iter().map(|_| Constraint::Length(4)).chain(std::iter::once(Constraint::Min(0))).collect::<Vec<_>>())
        .split(area);

    for (i, b) in app.budgets.iter().enumerate() {
        if i >= chunks.len() - 1 { break; }
        let sel = i == app.budget_selected;
        let pct = (b.percent as u16).min(100);
        let bar_color = if b.percent >= 100 { t.negative } else if b.exceeded { t.yellow } else { t.positive };

        let rows = Layout::default()
            .direction(Direction::Vertical)
            .constraints([Constraint::Length(2), Constraint::Length(1)])
            .split(chunks[i]);

        f.render_widget(Paragraph::new(vec![
            Line::from(vec![
                Span::styled(if sel { "▸ " } else { "  " }, s!(t.primary)),
                Span::styled(&b.name, s!(t.text, bold)),
                Span::styled(format!("  {} ", b.category_names.join(", ")), s!(t.text_faint)),
            ]),
            Line::from(vec![
                Span::raw("  "),
                Span::styled(format!("{} / {} ", format_rupiah(b.spent), format_rupiah(b.amount)), s!(t.text_muted)),
                Span::styled(format!("{}%", b.percent), s!(bar_color, bold)),
            ]),
        ]), rows[0]);

        f.render_widget(Gauge::default().gauge_style(s!(bar_color)).percent(pct).label(""), rows[1]);
    }
}

fn draw_categories(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.cat_form_active {
        let title = if app.cat_editing.is_some() { " Rename Category " } else { " New Category " };
        let inner = blk(title, t).inner(area);
        f.render_widget(blk(title, t), area);
        let fields = Layout::default().direction(Direction::Vertical)
            .constraints([Constraint::Length(2), Constraint::Length(1)]).split(inner);
        render_field(f, fields[0], "Name", &format!("{}▏", app.cat_input), true, t);
        render_help(f, fields[1], "Enter:save  Esc:cancel", t);
        return;
    }
    let header = Row::new(vec!["Name", "Custom"]).style(s!(t.primary, bold));
    let rows: Vec<Row> = app.categories.iter().enumerate().map(|(i, c)| {
        let sel = if i == app.cat_selected { s!(bg t.surface) } else { Style::default() };
        Row::new(vec![
            Cell::from(c.name.clone()).style(s!(t.text)),
            Cell::from(if c.is_custom { "✓" } else { "" }).style(s!(t.text_faint)),
        ]).style(sel)
    }).collect();
    f.render_widget(Table::new(rows, [Constraint::Min(20), Constraint::Length(8)])
        .header(header).block(blk(" Categories ", t)), area);
}

fn draw_labels(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.label_form_active {
        let title = if app.label_editing.is_some() { " Rename Label " } else { " New Label " };
        let inner = blk(title, t).inner(area);
        f.render_widget(blk(title, t), area);
        let fields = Layout::default().direction(Direction::Vertical)
            .constraints([Constraint::Length(2), Constraint::Length(1)]).split(inner);
        render_field(f, fields[0], "Name", &format!("{}▏", app.label_input), true, t);
        render_help(f, fields[1], "Enter:save  Esc:cancel", t);
        return;
    }
    let header = Row::new(vec!["Name"]).style(s!(t.primary, bold));
    let rows: Vec<Row> = app.labels.iter().enumerate().map(|(i, l)| {
        let sel = if i == app.label_selected { s!(bg t.surface) } else { Style::default() };
        Row::new(vec![Cell::from(l.name.clone()).style(s!(t.text))]).style(sel)
    }).collect();
    f.render_widget(Table::new(rows, [Constraint::Min(20)])
        .header(header).block(blk(" Labels ", t)), area);
}

fn draw_payees(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    let header = Row::new(vec!["Payee", "Transactions", "Total"]).style(s!(t.primary, bold));
    let rows: Vec<Row> = app.payees.iter().enumerate().map(|(i, p)| {
        let sel = if i == app.payee_selected { s!(bg t.surface) } else { Style::default() };
        let name = p.get("name").and_then(|v| v.as_str()).unwrap_or("?");
        let count = p.get("count").and_then(|v| v.as_i64()).unwrap_or(0);
        let total = p.get("total").and_then(|v| v.as_f64()).unwrap_or(0.0);
        let color = if total >= 0.0 { t.positive } else { t.negative };
        Row::new(vec![
            Cell::from(name.to_string()).style(s!(t.text)),
            Cell::from(count.to_string()).style(s!(t.text_faint)),
            Cell::from(format_rupiah(total)).style(s!(color)),
        ]).style(sel)
    }).collect();
    f.render_widget(Table::new(rows, [Constraint::Min(20), Constraint::Length(14), Constraint::Length(18)])
        .header(header).block(blk(" Payees ", t)), area);
}

fn draw_goals(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.goals.is_empty() {
        f.render_widget(Paragraph::new(Span::styled(" No goals. Create them on the web.", s!(t.text_faint)))
            .block(blk(" Savings Goals ", t)), area);
        return;
    }
    let chunks = Layout::default().direction(Direction::Vertical)
        .constraints(app.goals.iter().map(|_| Constraint::Length(4)).chain(std::iter::once(Constraint::Min(0))).collect::<Vec<_>>())
        .split(area);

    for (i, g) in app.goals.iter().enumerate() {
        if i >= chunks.len() - 1 { break; }
        let sel = i == app.goal_selected;
        let name = g.get("name").and_then(|v| v.as_str()).unwrap_or("?");
        let saved = g.get("savedAmount").and_then(|v| v.as_f64()).unwrap_or(0.0);
        let target = g.get("targetAmount").and_then(|v| v.as_f64()).unwrap_or(1.0);
        let pct = ((saved / target) * 100.0).min(100.0) as u16;
        let days = g.get("daysLeft").and_then(|v| v.as_i64());
        let color = if pct >= 100 { t.positive } else { t.primary };

        let rows = Layout::default().direction(Direction::Vertical)
            .constraints([Constraint::Length(2), Constraint::Length(1)]).split(chunks[i]);

        f.render_widget(Paragraph::new(vec![
            Line::from(vec![
                Span::styled(if sel { "▸ " } else { "  " }, s!(t.primary)),
                Span::styled(name, s!(t.text, bold)),
                Span::styled(format!("  {} / {} ", format_rupiah(saved), format_rupiah(target)), s!(t.text_muted)),
                Span::styled(format!("{}%", pct), s!(color, bold)),
                if let Some(d) = days { Span::styled(format!("  {}d left", d), s!(t.text_faint)) } else { Span::raw("") },
            ]),
        ]), rows[0]);

        f.render_widget(Gauge::default().gauge_style(s!(color)).percent(pct).label(""), rows[1]);
    }
}

fn draw_recurring(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.recur_form_active { return draw_form(f, app, area, t, FormKind::Recurring); }

    if app.recurring.is_empty() {
        f.render_widget(Paragraph::new(Span::styled(" No recurring transactions. Press 'a' to add.", s!(t.text_faint)))
            .block(blk(" Recurring ", t)), area);
        return;
    }

    let header = Row::new(vec!["Status", "Note", "Account", "Frequency", "Next Due", "Amount"])
        .style(s!(t.primary, bold));
    let rows: Vec<Row> = app.recurring.iter().enumerate().map(|(i, r)| {
        let sel = if i == app.recur_selected { s!(bg t.surface) } else { Style::default() };
        let color = if r.amount >= 0.0 { t.positive } else { t.negative };
        let status = if r.enabled { "●" } else { "○" };
        let status_color = if r.enabled { t.positive } else { t.text_faint };
        Row::new(vec![
            Cell::from(status).style(s!(status_color)),
            Cell::from(if r.note.is_empty() { r.category.as_ref().map(|c| c.name.as_str()).unwrap_or("").to_string() } else { r.note.clone() }),
            Cell::from(r.account.as_ref().map(|a| a.name.as_str()).unwrap_or("").to_string()),
            Cell::from(format!("{} (day {})", r.frequency, r.day_of_month)),
            Cell::from(format_date_display(&r.next_due)),
            Cell::from(format_rupiah(r.amount)).style(s!(color)),
        ]).style(sel)
    }).collect();
    let table = Table::new(rows, [
        Constraint::Length(3), Constraint::Min(12), Constraint::Length(14),
        Constraint::Length(16), Constraint::Length(12), Constraint::Length(18),
    ]).header(header).block(blk(" Recurring ", t));
    f.render_widget(table, area);
}

fn draw_reconcile(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    if app.recon_form_active { return draw_form(f, app, area, t, FormKind::Reconcile); }

    let header = Row::new(vec!["Date", "Account", "Expected", "Actual", "Adjustment"]).style(s!(t.primary, bold));
    let rows: Vec<Row> = app.reconciliations.iter().enumerate().map(|(i, r)| {
        let sel = if i == app.recon_selected { s!(bg t.surface) } else { Style::default() };
        let adj_color = if r.adjustment_amount >= 0.0 { t.positive } else { t.negative };
        Row::new(vec![
            Cell::from(format_date_display(&r.created_at)),
            Cell::from(r.account.as_ref().map(|a| a.name.as_str()).unwrap_or("").to_string()),
            Cell::from(format_rupiah(r.expected_balance)),
            Cell::from(format_rupiah(r.actual_balance)),
            Cell::from(format_rupiah(r.adjustment_amount)).style(s!(adj_color)),
        ]).style(sel)
    }).collect();
    let table = Table::new(rows, [
        Constraint::Length(12), Constraint::Length(16), Constraint::Length(18),
        Constraint::Length(18), Constraint::Length(18),
    ]).header(header).block(blk(" Reconciliation History ", t));
    f.render_widget(table, area);
}

fn draw_settings(f: &mut Frame, app: &App, area: Rect, t: &Theme) {
    let inner = blk(" Settings ", t).inner(area);
    f.render_widget(blk(" Settings ", t), area);

    let fields = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Length(2), Constraint::Length(2), Constraint::Length(2), Constraint::Min(0)])
        .split(inner);

    let url_display = if app.editing_url {
        format!("{}▏", app.api_url)
    } else {
        format!("{} (Enter to edit)", app.api_url)
    };

    let items: Vec<(&str, String, bool)> = vec![
        ("Cycle Start Day", format!("◀ {} ▶", app.cycle_start_day), false),
        ("Theme", format!("◀ {} ▶", app.current_theme), false),
        ("API URL", url_display, app.editing_url),
    ];

    for (i, (label, value, editing)) in items.iter().enumerate() {
        let active = i == app.settings_field;
        let style = if *editing { s!(t.text) } else if active { s!(t.primary) } else { s!(t.text_muted) };
        let cursor = if active { "▸ " } else { "  " };
        f.render_widget(Paragraph::new(Line::from(vec![
            Span::styled(cursor, style),
            Span::styled(format!("{}: ", label), style),
            Span::styled(value, if *editing { s!(t.primary) } else { s!(t.text) }),
        ])), fields[i]);
    }

    f.render_widget(Paragraph::new(Span::styled(
        "  Auth: set DOMPET_AUTH_TOKEN env var",
        s!(t.text_faint),
    )), fields[3]);
}

// --- Unified form renderer ---

enum FormKind { Transaction, Account, Budget, Reconcile, Recurring, Transfer }

fn draw_form(f: &mut Frame, app: &App, area: Rect, t: &Theme, kind: FormKind) {
    match kind {
        FormKind::Transaction => {
            let title = if app.tx_form_editing.is_some() { " Edit Transaction " } else { " New Transaction " };
            let inner = blk(title, t).inner(area);
            f.render_widget(blk(title, t), area);
            let fields = Layout::default().direction(Direction::Vertical)
                .constraints([Constraint::Length(2); 7]).split(inner);

            let acc_name = app.accounts.get(app.tx_form_account_idx).map(|a| a.name.as_str()).unwrap_or("(none)");
            let cat_name = app.categories.get(app.tx_form_category_idx).map(|c| c.name.as_str()).unwrap_or("(none)");
            let type_name = if app.tx_form_type_idx == 0 { "Expenses" } else { "Income" };
            let items: Vec<(&str, String, TxField)> = vec![
                ("Account", format!("◀ {} ▶", acc_name), TxField::Account),
                ("Category", format!("◀ {} ▶", cat_name), TxField::Category),
                ("Type", format!("◀ {} ▶", type_name), TxField::Type),
                ("Amount", app.tx_form_amount.clone(), TxField::Amount),
                ("Note", app.tx_form_note.clone(), TxField::Note),
                ("Date", app.tx_form_date.clone(), TxField::Date),
            ];
            for (i, (label, value, field)) in items.iter().enumerate() {
                let active = app.tx_field == *field;
                render_field(f, fields[i], label, value, active, t);
            }
            render_help(f, fields[6], "Tab/↑↓:navigate  ←/→:select  Enter:submit  Esc:cancel", t);
        }
        FormKind::Account => {
            let inner = blk(" New Account ", t).inner(area);
            f.render_widget(blk(" New Account ", t), area);
            let fields = Layout::default().direction(Direction::Vertical)
                .constraints([Constraint::Length(2); 4]).split(inner);
            let type_name = if app.acc_form_asset_type_idx == 0 { "cash" } else { "gold" };
            let items: Vec<(&str, String, AccField)> = vec![
                ("Name", app.acc_form_name.clone(), AccField::Name),
                ("Type", format!("◀ {} ▶", type_name), AccField::AssetType),
                ("Initial Balance", app.acc_form_initial_balance.clone(), AccField::InitialBalance),
            ];
            for (i, (label, value, field)) in items.iter().enumerate() {
                let active = app.acc_field == *field;
                render_field(f, fields[i], label, value, active, t);
            }
            render_help(f, fields[3], "Tab/↑↓:navigate  ←/→:select  Enter:submit  Esc:cancel", t);
        }
        FormKind::Budget => {
            let inner = blk(" New Budget ", t).inner(area);
            f.render_widget(blk(" New Budget ", t), area);
            let fields = Layout::default().direction(Direction::Vertical)
                .constraints([Constraint::Length(2), Constraint::Length(2), Constraint::Length(2), Constraint::Min(0), Constraint::Length(1)])
                .split(inner);
            let text_items: Vec<(&str, &str, BudgetField)> = vec![
                ("Name", &app.budget_form_name, BudgetField::Name),
                ("Amount", &app.budget_form_amount, BudgetField::Amount),
                ("Threshold %", &app.budget_form_threshold, BudgetField::Threshold),
            ];
            for (i, (label, value, field)) in text_items.iter().enumerate() {
                let active = app.budget_field == *field;
                render_field(f, fields[i], label, value, active, t);
            }
            let cat_active = app.budget_field == BudgetField::Categories;
            let mut cat_lines: Vec<Line> = vec![Line::from(Span::styled(
                if cat_active { "▸ Categories (Space to toggle):" } else { "  Categories:" },
                if cat_active { s!(t.primary) } else { s!(t.text_muted) },
            ))];
            for (i, cat) in app.categories.iter().enumerate() {
                let selected = app.budget_form_cat_selected.get(i).copied().unwrap_or(false);
                let cursor = if cat_active && i == app.budget_form_cat_cursor { "▸ " } else { "  " };
                let check = if selected { "[✓] " } else { "[ ] " };
                cat_lines.push(Line::from(vec![
                    Span::raw("    "),
                    Span::styled(cursor, s!(t.primary)),
                    Span::styled(check, s!(if selected { t.positive } else { t.text_faint })),
                    Span::styled(&cat.name, s!(t.text)),
                ]));
            }
            f.render_widget(Paragraph::new(cat_lines).wrap(Wrap { trim: false }), fields[3]);
            render_help(f, fields[4], "Tab/↑↓:navigate  Space:toggle  Enter:submit  Esc:cancel", t);
        }
        FormKind::Reconcile => {
            let inner = blk(" New Reconciliation ", t).inner(area);
            f.render_widget(blk(" New Reconciliation ", t), area);
            let fields = Layout::default().direction(Direction::Vertical)
                .constraints([Constraint::Length(2), Constraint::Length(2), Constraint::Length(1)])
                .split(inner);
            let acc_name = app.accounts.get(app.recon_account_idx).map(|a| a.name.as_str()).unwrap_or("(none)");
            render_field(f, fields[0], "Account", &format!("◀ {} ▶", acc_name), app.recon_field == 0, t);
            render_field(f, fields[1], "Actual Balance", &app.recon_actual, app.recon_field == 1, t);
            render_help(f, fields[2], "Tab/↑↓:navigate  ←/→:select  Enter:submit  Esc:cancel", t);
        }
        FormKind::Recurring => {
            let inner = blk(" New Recurring Transaction ", t).inner(area);
            f.render_widget(blk(" New Recurring Transaction ", t), area);
            let fields = Layout::default().direction(Direction::Vertical)
                .constraints([Constraint::Length(2); 9]).split(inner);
            let acc_name = app.accounts.get(app.recur_form_account_idx).map(|a| a.name.as_str()).unwrap_or("(none)");
            let cat_name = app.categories.get(app.recur_form_category_idx).map(|c| c.name.as_str()).unwrap_or("(none)");
            let type_name = if app.recur_form_type_idx == 0 { "Expenses" } else { "Income" };
            let freq = ["monthly", "weekly", "yearly"][app.recur_form_freq_idx];
            let items: Vec<(&str, String, RecurField)> = vec![
                ("Account", format!("◀ {} ▶", acc_name), RecurField::Account),
                ("Category", format!("◀ {} ▶", cat_name), RecurField::Category),
                ("Type", format!("◀ {} ▶", type_name), RecurField::Type),
                ("Amount", app.recur_form_amount.clone(), RecurField::Amount),
                ("Note", app.recur_form_note.clone(), RecurField::Note),
                ("Frequency", format!("◀ {} ▶", freq), RecurField::Frequency),
                ("Day of Month", app.recur_form_day.clone(), RecurField::Day),
                ("Next Due", app.recur_form_next_due.clone(), RecurField::NextDue),
            ];
            for (i, (label, value, field)) in items.iter().enumerate() {
                render_field(f, fields[i], label, value, app.recur_field == *field, t);
            }
            render_help(f, fields[8], "Tab/↑↓:navigate  ←/→:select  Enter:submit  Esc:cancel", t);
        }
        FormKind::Transfer => {
            let inner = blk(" Transfer Between Accounts ", t).inner(area);
            f.render_widget(blk(" Transfer Between Accounts ", t), area);
            let fields = Layout::default().direction(Direction::Vertical)
                .constraints([Constraint::Length(2), Constraint::Length(2), Constraint::Length(2), Constraint::Length(1)])
                .split(inner);
            let from_name = app.accounts.get(app.transfer_from_idx).map(|a| a.name.as_str()).unwrap_or("(none)");
            let to_name = app.accounts.get(app.transfer_to_idx).map(|a| a.name.as_str()).unwrap_or("(none)");
            render_field(f, fields[0], "From", &format!("◀ {} ▶", from_name), app.transfer_field == 0, t);
            render_field(f, fields[1], "To", &format!("◀ {} ▶", to_name), app.transfer_field == 1, t);
            render_field(f, fields[2], "Amount", &app.transfer_amount, app.transfer_field == 2, t);
            render_help(f, fields[3], "Tab/↑↓:navigate  ←/→:select  Enter:submit  Esc:cancel", t);
        }
    }
}

fn render_field(f: &mut Frame, area: Rect, label: &str, value: &str, active: bool, t: &Theme) {
    let style = if active { s!(t.primary) } else { s!(t.text_muted) };
    let cursor = if active { "▸ " } else { "  " };
    f.render_widget(Paragraph::new(Line::from(vec![
        Span::styled(cursor, style),
        Span::styled(format!("{}: ", label), style),
        Span::styled(value, s!(t.text)),
    ])), area);
}

fn render_help(f: &mut Frame, area: Rect, text: &str, t: &Theme) {
    f.render_widget(Paragraph::new(Span::styled(format!("  {}", text), s!(t.text_faint))), area);
}
