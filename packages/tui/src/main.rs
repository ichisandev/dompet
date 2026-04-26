#[allow(dead_code)]
mod api;
#[allow(dead_code)]
mod app;
pub mod theme;
mod ui;

use app::*;
use crossterm::{
    event::{self, Event, KeyCode, KeyModifiers},
    terminal::{disable_raw_mode, enable_raw_mode, EnterAlternateScreen, LeaveAlternateScreen},
    execute,
};
use ratatui::prelude::*;
use std::io;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let base = std::env::var("DOMPET_API_URL")
        .ok()
        .or_else(|| app::load_saved_url())
        .unwrap_or_else(|| "http://localhost:3000".into());
    let token = std::env::var("DOMPET_AUTH_TOKEN").ok();
    let api = api::Api::new(&base, token);

    if std::env::args().any(|a| a == "--test") {
        println!("Testing API at {}", base);
        macro_rules! check {
            ($name:expr, $call:expr) => {
                print!("{}... ", $name);
                match $call.await { Ok(_) => println!("OK"), Err(e) => println!("FAIL: {}", e) }
            }
        }
        check!("balances", api.get_balances());
        check!("summary", api.get_summary("", ""));
        check!("recent", api.get_recent(3));
        check!("accounts", api.get_accounts());
        check!("transactions", api.get_transactions(1, "", "", ""));
        check!("categories", api.get_categories());
        check!("budgets", api.get_budgets());
        check!("reconciliations", api.get_reconciliations());
        check!("recurring", api.get_recurring());
        check!("cycle-start-day", api.get_cycle_start_day());
        check!("themes", api.get_themes());
        return Ok(());
    }

    enable_raw_mode()?;
    let mut stdout = io::stdout();
    execute!(stdout, EnterAlternateScreen)?;
    let backend = CrosstermBackend::new(stdout);
    let mut terminal = Terminal::new(backend)?;

    let mut app = App::new(api);
    app.api_url = base;
    app.api_token = std::env::var("DOMPET_AUTH_TOKEN").ok();
    app.load_tab().await;

    loop {
        terminal.draw(|f| ui::draw(f, &app))?;

        if event::poll(std::time::Duration::from_millis(100))? {
            if let Event::Key(key) = event::read()? {
                // Ctrl+C always quits
                if key.modifiers.contains(KeyModifiers::CONTROL) && key.code == KeyCode::Char('c') {
                    break;
                }

                // Search mode in transactions
                if app.searching {
                    match key.code {
                        KeyCode::Esc => { app.searching = false; app.tx_search.clear(); app.tx_page = 1; app.load_transactions().await; }
                        KeyCode::Enter => { app.searching = false; app.tx_page = 1; app.load_transactions().await; }
                        KeyCode::Backspace => { app.tx_search.pop(); }
                        KeyCode::Char(c) => { app.tx_search.push(c); }
                        _ => {}
                    }
                    continue;
                }

                // Form editing mode
                if app.mode == InputMode::Editing {
                    match app.tab {
                        Tab::Transactions if app.tx_form_active => {
                            handle_tx_form_input(&mut app, key.code).await;
                        }
                        Tab::Accounts if app.acc_form_active => {
                            handle_acc_form_input(&mut app, key.code).await;
                        }
                        Tab::Accounts if app.transfer_active => {
                            handle_transfer_form_input(&mut app, key.code).await;
                        }
                        Tab::Manage | Tab::Planning | Tab::Tools => match app.subtab {
                            SubTab::Categories if app.cat_form_active => handle_cat_form_input(&mut app, key.code).await,
                            SubTab::Labels if app.label_form_active => handle_label_form_input(&mut app, key.code).await,
                            SubTab::Budgets if app.budget_form_active => handle_budget_form_input(&mut app, key.code).await,
                            SubTab::Recurring if app.recur_form_active => handle_recur_form_input(&mut app, key.code).await,
                            SubTab::Reconcile if app.recon_form_active => handle_recon_form_input(&mut app, key.code).await,
                            SubTab::Settings if app.editing_url => handle_settings_input(&mut app, key.code).await,
                            _ => { app.mode = InputMode::Normal; }
                        }
                        _ => { app.mode = InputMode::Normal; }
                    }
                    continue;
                }

                // Normal mode
                app.status = None;
                match key.code {
                    KeyCode::Char('q') => break,
                    KeyCode::Tab => { app.tab = app.tab.next(); if let Some(&s) = app.tab.subtabs().first() { app.subtab = s; } app.load_tab().await; }
                    KeyCode::BackTab => { app.tab = app.tab.prev(); if let Some(&s) = app.tab.subtabs().first() { app.subtab = s; } app.load_tab().await; }
                    // 1-6 for top tabs
                    KeyCode::Char(c @ '1'..='6') => {
                        let idx = (c as usize) - ('1' as usize);
                        if idx < Tab::ALL.len() { app.tab = Tab::ALL[idx]; if let Some(&s) = app.tab.subtabs().first() { app.subtab = s; } app.load_tab().await; }
                    }
                    // Left/Right to switch subtabs within a group
                    KeyCode::Left if !app.tab.subtabs().is_empty() => {
                        let subs = app.tab.subtabs();
                        let i = subs.iter().position(|s| *s == app.subtab).unwrap_or(0);
                        if i > 0 { app.subtab = subs[i - 1]; app.load_tab().await; }
                    }
                    KeyCode::Right if !app.tab.subtabs().is_empty() => {
                        let subs = app.tab.subtabs();
                        let i = subs.iter().position(|s| *s == app.subtab).unwrap_or(0);
                        if i + 1 < subs.len() { app.subtab = subs[i + 1]; app.load_tab().await; }
                    }
                    _ => {
                        match app.tab {
                            Tab::Dashboard => handle_dashboard_input(&mut app, key.code).await,
                            Tab::Transactions => handle_tx_input(&mut app, key.code).await,
                            Tab::Accounts => handle_acc_input(&mut app, key.code).await,
                            Tab::Manage | Tab::Planning | Tab::Tools => {
                                match app.subtab {
                                    SubTab::Categories => handle_categories_input(&mut app, key.code).await,
                                    SubTab::Labels => handle_labels_input(&mut app, key.code).await,
                                    SubTab::Payees => handle_payees_input(&mut app, key.code).await,
                                    SubTab::Budgets => handle_budget_input(&mut app, key.code).await,
                                    SubTab::Goals => handle_goals_input(&mut app, key.code).await,
                                    SubTab::Recurring => handle_recurring_input(&mut app, key.code).await,
                                    SubTab::Reconcile => handle_recon_input(&mut app, key.code).await,
                                    SubTab::Settings => handle_settings_input(&mut app, key.code).await,
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    disable_raw_mode()?;
    execute!(terminal.backend_mut(), LeaveAlternateScreen)?;
    Ok(())
}

async fn handle_dashboard_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => { app.dash_section = (app.dash_section + 1).min(4); }
        KeyCode::Char('k') | KeyCode::Up => { if app.dash_section > 0 { app.dash_section -= 1; } }
        KeyCode::Char('r') => app.load_tab().await,
        _ => {}
    }
}

async fn handle_tx_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => {
            if app.tx_selected + 1 < app.transactions.len() { app.tx_selected += 1; }
        }
        KeyCode::Char('k') | KeyCode::Up => {
            if app.tx_selected > 0 { app.tx_selected -= 1; }
        }
        KeyCode::Char('n') => {
            if app.tx_page < app.tx_total_pages { app.tx_page += 1; app.load_transactions().await; }
        }
        KeyCode::Char('p') => {
            if app.tx_page > 1 { app.tx_page -= 1; app.load_transactions().await; }
        }
        KeyCode::Char('a') => app.open_tx_form(false),
        KeyCode::Char('e') => app.open_tx_form(true),
        KeyCode::Char('d') => app.delete_selected_transaction().await,
        KeyCode::Char('/') => { app.searching = true; app.tx_search.clear(); }
        KeyCode::Char('f') => {
            // Cycle type filter: "" -> "Income" -> "Expenses" -> ""
            app.tx_filter_type = match app.tx_filter_type.as_str() {
                "" => "Income".into(),
                "Income" => "Expenses".into(),
                _ => String::new(),
            };
            app.tx_page = 1;
            app.load_transactions().await;
        }
        KeyCode::Char('r') => app.load_transactions().await,
        KeyCode::Char('x') => app.toggle_trash().await,
        KeyCode::Char('u') if app.show_trash => app.restore_selected_trash().await,
        _ => {}
    }
}

async fn handle_tx_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.tx_form_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => app.submit_transaction().await,
        KeyCode::Tab | KeyCode::Down => app.tx_field = app.tx_field.next(),
        KeyCode::BackTab | KeyCode::Up => app.tx_field = app.tx_field.prev(),
        KeyCode::Left => match app.tx_field {
            TxField::Account if app.tx_form_account_idx > 0 => app.tx_form_account_idx -= 1,
            TxField::Category if app.tx_form_category_idx > 0 => app.tx_form_category_idx -= 1,
            TxField::Type => app.tx_form_type_idx = 1 - app.tx_form_type_idx,
            _ => {}
        },
        KeyCode::Right => match app.tx_field {
            TxField::Account if app.tx_form_account_idx + 1 < app.accounts.len() => app.tx_form_account_idx += 1,
            TxField::Category if app.tx_form_category_idx + 1 < app.categories.len() => app.tx_form_category_idx += 1,
            TxField::Type => app.tx_form_type_idx = 1 - app.tx_form_type_idx,
            _ => {}
        },
        KeyCode::Backspace => match app.tx_field {
            TxField::Amount => { app.tx_form_amount.pop(); }
            TxField::Note => { app.tx_form_note.pop(); }
            TxField::Date => { app.tx_form_date.pop(); }
            _ => {}
        },
        KeyCode::Char(c) => match app.tx_field {
            TxField::Amount => { if c.is_ascii_digit() || c == '.' { app.tx_form_amount.push(c); } }
            TxField::Note => app.tx_form_note.push(c),
            TxField::Date => { if c.is_ascii_digit() || c == '-' { app.tx_form_date.push(c); } }
            _ => {}
        },
        _ => {}
    }
}

async fn handle_acc_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => {
            if app.acc_selected + 1 < app.accounts.len() { app.acc_selected += 1; }
        }
        KeyCode::Char('k') | KeyCode::Up => {
            if app.acc_selected > 0 { app.acc_selected -= 1; }
        }
        KeyCode::Char('a') => app.open_acc_form(),
        KeyCode::Char('h') => app.toggle_account_hidden().await,
        KeyCode::Char('d') => app.delete_selected_account().await,
        KeyCode::Char('t') => app.open_transfer(),
        KeyCode::Char('r') => app.load_tab().await,
        _ => {}
    }
}

async fn handle_acc_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.acc_form_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => app.submit_account().await,
        KeyCode::Tab | KeyCode::Down => app.acc_field = app.acc_field.next(),
        KeyCode::BackTab | KeyCode::Up => app.acc_field = app.acc_field.prev(),
        KeyCode::Left | KeyCode::Right => {
            if app.acc_field == AccField::AssetType { app.acc_form_asset_type_idx = 1 - app.acc_form_asset_type_idx; }
        }
        KeyCode::Backspace => match app.acc_field {
            AccField::Name => { app.acc_form_name.pop(); }
            AccField::InitialBalance => { app.acc_form_initial_balance.pop(); }
            _ => {}
        },
        KeyCode::Char(c) => match app.acc_field {
            AccField::Name => app.acc_form_name.push(c),
            AccField::InitialBalance => { if c.is_ascii_digit() || c == '.' || c == '-' { app.acc_form_initial_balance.push(c); } }
            _ => {}
        },
        _ => {}
    }
}

async fn handle_transfer_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.transfer_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => app.submit_transfer().await,
        KeyCode::Tab | KeyCode::Down => { app.transfer_field = (app.transfer_field + 1).min(2); }
        KeyCode::BackTab | KeyCode::Up => { if app.transfer_field > 0 { app.transfer_field -= 1; } }
        KeyCode::Left => match app.transfer_field {
            0 => { if app.transfer_from_idx > 0 { app.transfer_from_idx -= 1; } }
            1 => { if app.transfer_to_idx > 0 { app.transfer_to_idx -= 1; } }
            _ => {}
        },
        KeyCode::Right => match app.transfer_field {
            0 => { if app.transfer_from_idx + 1 < app.accounts.len() { app.transfer_from_idx += 1; } }
            1 => { if app.transfer_to_idx + 1 < app.accounts.len() { app.transfer_to_idx += 1; } }
            _ => {}
        },
        KeyCode::Backspace if app.transfer_field == 2 => { app.transfer_amount.pop(); }
        KeyCode::Char(c) if app.transfer_field == 2 => {
            if c.is_ascii_digit() || c == '.' { app.transfer_amount.push(c); }
        }
        _ => {}
    }
}

async fn handle_budget_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => {
            if app.budget_selected + 1 < app.budgets.len() { app.budget_selected += 1; }
        }
        KeyCode::Char('k') | KeyCode::Up => {
            if app.budget_selected > 0 { app.budget_selected -= 1; }
        }
        KeyCode::Char('a') => app.open_budget_form(),
        KeyCode::Char('d') => app.delete_selected_budget().await,
        KeyCode::Char('r') => app.load_tab().await,
        _ => {}
    }
}

async fn handle_budget_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.budget_form_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => {
            if app.budget_field == BudgetField::Categories {
                // Enter on categories submits the form
                app.submit_budget().await;
            } else {
                app.budget_field = app.budget_field.next();
            }
        }
        KeyCode::Tab | KeyCode::Down => {
            if app.budget_field == BudgetField::Categories {
                if app.budget_form_cat_cursor + 1 < app.categories.len() {
                    app.budget_form_cat_cursor += 1;
                }
            } else {
                app.budget_field = app.budget_field.next();
            }
        }
        KeyCode::BackTab | KeyCode::Up => {
            if app.budget_field == BudgetField::Categories && app.budget_form_cat_cursor > 0 {
                app.budget_form_cat_cursor -= 1;
            } else {
                app.budget_field = app.budget_field.prev();
            }
        }
        KeyCode::Char(' ') if app.budget_field == BudgetField::Categories => {
            let i = app.budget_form_cat_cursor;
            if i < app.budget_form_cat_selected.len() {
                app.budget_form_cat_selected[i] = !app.budget_form_cat_selected[i];
            }
        }
        KeyCode::Backspace => match app.budget_field {
            BudgetField::Name => { app.budget_form_name.pop(); }
            BudgetField::Amount => { app.budget_form_amount.pop(); }
            BudgetField::Threshold => { app.budget_form_threshold.pop(); }
            _ => {}
        },
        KeyCode::Char(c) => match app.budget_field {
            BudgetField::Name => app.budget_form_name.push(c),
            BudgetField::Amount => { if c.is_ascii_digit() || c == '.' { app.budget_form_amount.push(c); } }
            BudgetField::Threshold => { if c.is_ascii_digit() { app.budget_form_threshold.push(c); } }
            _ => {}
        },
        _ => {}
    }
}

async fn handle_recon_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => {
            if app.recon_selected + 1 < app.reconciliations.len() { app.recon_selected += 1; }
        }
        KeyCode::Char('k') | KeyCode::Up => {
            if app.recon_selected > 0 { app.recon_selected -= 1; }
        }
        KeyCode::Char('a') => app.open_recon_form(),
        KeyCode::Char('r') => app.load_tab().await,
        _ => {}
    }
}

async fn handle_recon_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.recon_form_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => {
            if app.recon_field == 1 { app.submit_reconcile().await; }
            else { app.recon_field = 1; }
        }
        KeyCode::Tab | KeyCode::Down => { app.recon_field = (app.recon_field + 1).min(1); }
        KeyCode::BackTab | KeyCode::Up => { if app.recon_field > 0 { app.recon_field -= 1; } }
        KeyCode::Left if app.recon_field == 0 => {
            if app.recon_account_idx > 0 { app.recon_account_idx -= 1; }
        }
        KeyCode::Right if app.recon_field == 0 => {
            if app.recon_account_idx + 1 < app.accounts.len() { app.recon_account_idx += 1; }
        }
        KeyCode::Backspace if app.recon_field == 1 => { app.recon_actual.pop(); }
        KeyCode::Char(c) if app.recon_field == 1 => {
            if c.is_ascii_digit() || c == '.' || c == '-' { app.recon_actual.push(c); }
        }
        _ => {}
    }
}

async fn handle_recurring_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => {
            if app.recur_selected + 1 < app.recurring.len() { app.recur_selected += 1; }
        }
        KeyCode::Char('k') | KeyCode::Up => {
            if app.recur_selected > 0 { app.recur_selected -= 1; }
        }
        KeyCode::Char('a') => app.open_recur_form(),
        KeyCode::Char('d') => app.delete_selected_recurring().await,
        KeyCode::Char('t') => app.toggle_selected_recurring().await,
        KeyCode::Char('p') => app.process_recurring().await,
        KeyCode::Char('r') => app.load_tab().await,
        _ => {}
    }
}

async fn handle_recur_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.recur_form_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => app.submit_recurring().await,
        KeyCode::Tab | KeyCode::Down => app.recur_field = app.recur_field.next(),
        KeyCode::BackTab | KeyCode::Up => app.recur_field = app.recur_field.prev(),
        KeyCode::Left => match app.recur_field {
            RecurField::Account if app.recur_form_account_idx > 0 => app.recur_form_account_idx -= 1,
            RecurField::Category if app.recur_form_category_idx > 0 => app.recur_form_category_idx -= 1,
            RecurField::Type => app.recur_form_type_idx = 1 - app.recur_form_type_idx,
            RecurField::Frequency => app.recur_form_freq_idx = (app.recur_form_freq_idx + 2) % 3,
            _ => {}
        },
        KeyCode::Right => match app.recur_field {
            RecurField::Account if app.recur_form_account_idx + 1 < app.accounts.len() => app.recur_form_account_idx += 1,
            RecurField::Category if app.recur_form_category_idx + 1 < app.categories.len() => app.recur_form_category_idx += 1,
            RecurField::Type => app.recur_form_type_idx = 1 - app.recur_form_type_idx,
            RecurField::Frequency => app.recur_form_freq_idx = (app.recur_form_freq_idx + 1) % 3,
            _ => {}
        },
        KeyCode::Backspace => match app.recur_field {
            RecurField::Amount => { app.recur_form_amount.pop(); }
            RecurField::Note => { app.recur_form_note.pop(); }
            RecurField::Day => { app.recur_form_day.pop(); }
            RecurField::NextDue => { app.recur_form_next_due.pop(); }
            _ => {}
        },
        KeyCode::Char(c) => match app.recur_field {
            RecurField::Amount => { if c.is_ascii_digit() || c == '.' { app.recur_form_amount.push(c); } }
            RecurField::Note => app.recur_form_note.push(c),
            RecurField::Day => { if c.is_ascii_digit() { app.recur_form_day.push(c); } }
            RecurField::NextDue => { if c.is_ascii_digit() || c == '-' { app.recur_form_next_due.push(c); } }
            _ => {}
        },
        _ => {}
    }
}

async fn handle_categories_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => { if app.cat_selected + 1 < app.categories.len() { app.cat_selected += 1; } }
        KeyCode::Char('k') | KeyCode::Up => { if app.cat_selected > 0 { app.cat_selected -= 1; } }
        KeyCode::Char('a') => { app.cat_form_active = true; app.cat_editing = None; app.cat_input.clear(); app.mode = InputMode::Editing; }
        KeyCode::Char('e') => {
            if let Some(c) = app.categories.get(app.cat_selected) {
                app.cat_form_active = true; app.cat_editing = Some(c.id.clone()); app.cat_input = c.name.clone(); app.mode = InputMode::Editing;
            }
        }
        KeyCode::Char('d') => {
            if let Some(c) = app.categories.get(app.cat_selected) {
                let id = c.id.clone();
                match app.api.delete_category(&id).await {
                    Ok(_) => { app.status = Some("Deleted".into()); app.categories.clear(); app.load_tab().await; }
                    Err(e) => app.error = Some(e),
                }
            }
        }
        KeyCode::Char('r') => { app.categories.clear(); app.load_tab().await; }
        _ => {}
    }
}

async fn handle_cat_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.cat_form_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => {
            if !app.cat_input.trim().is_empty() {
                let result = if let Some(ref id) = app.cat_editing {
                    app.api.update_category(id, app.cat_input.trim()).await
                } else {
                    app.api.create_category(app.cat_input.trim()).await
                };
                match result {
                    Ok(_) => { app.status = Some("Saved".into()); app.categories.clear(); app.load_tab().await; }
                    Err(e) => app.error = Some(e),
                }
            }
            app.cat_form_active = false; app.mode = InputMode::Normal;
        }
        KeyCode::Backspace => { app.cat_input.pop(); }
        KeyCode::Char(c) => app.cat_input.push(c),
        _ => {}
    }
}

async fn handle_labels_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => { if app.label_selected + 1 < app.labels.len() { app.label_selected += 1; } }
        KeyCode::Char('k') | KeyCode::Up => { if app.label_selected > 0 { app.label_selected -= 1; } }
        KeyCode::Char('a') => { app.label_form_active = true; app.label_editing = None; app.label_input.clear(); app.mode = InputMode::Editing; }
        KeyCode::Char('e') => {
            if let Some(l) = app.labels.get(app.label_selected) {
                app.label_form_active = true; app.label_editing = Some(l.id.clone()); app.label_input = l.name.clone(); app.mode = InputMode::Editing;
            }
        }
        KeyCode::Char('d') => {
            if let Some(l) = app.labels.get(app.label_selected) {
                let id = l.id.clone();
                match app.api.delete_label(&id).await {
                    Ok(_) => { app.status = Some("Deleted".into()); app.labels.clear(); app.load_tab().await; }
                    Err(e) => app.error = Some(e),
                }
            }
        }
        KeyCode::Char('r') => { app.labels.clear(); app.load_tab().await; }
        _ => {}
    }
}

async fn handle_label_form_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Esc => { app.label_form_active = false; app.mode = InputMode::Normal; }
        KeyCode::Enter => {
            if !app.label_input.trim().is_empty() {
                let result = if let Some(ref id) = app.label_editing {
                    app.api.update_label(id, app.label_input.trim()).await
                } else {
                    app.api.create_label(app.label_input.trim()).await
                };
                match result {
                    Ok(_) => { app.status = Some("Saved".into()); app.labels.clear(); app.load_tab().await; }
                    Err(e) => app.error = Some(e),
                }
            }
            app.label_form_active = false; app.mode = InputMode::Normal;
        }
        KeyCode::Backspace => { app.label_input.pop(); }
        KeyCode::Char(c) => app.label_input.push(c),
        _ => {}
    }
}

async fn handle_payees_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => { if app.payee_selected + 1 < app.payees.len() { app.payee_selected += 1; } }
        KeyCode::Char('k') | KeyCode::Up => { if app.payee_selected > 0 { app.payee_selected -= 1; } }
        KeyCode::Char('r') => app.load_tab().await,
        _ => {}
    }
}

async fn handle_goals_input(app: &mut App, key: KeyCode) {
    match key {
        KeyCode::Char('j') | KeyCode::Down => { if app.goal_selected + 1 < app.goals.len() { app.goal_selected += 1; } }
        KeyCode::Char('k') | KeyCode::Up => { if app.goal_selected > 0 { app.goal_selected -= 1; } }
        KeyCode::Char('d') => {
            if let Some(g) = app.goals.get(app.goal_selected) {
                if let Some(id) = g.get("id").and_then(|v| v.as_str()) {
                    let id = id.to_string();
                    match app.api.delete_goal(&id).await {
                        Ok(_) => { app.status = Some("Deleted".into()); app.load_goals().await; }
                        Err(e) => app.error = Some(e),
                    }
                }
            }
        }
        KeyCode::Char('c') => {
            // Quick contribute
            if let Some(g) = app.goals.get(app.goal_selected) {
                if let Some(id) = g.get("id").and_then(|v| v.as_str()) {
                    let id = id.to_string();
                    match app.api.contribute_goal(&id, 100000.0).await {
                        Ok(_) => { app.status = Some("+100k contributed".into()); app.load_goals().await; }
                        Err(e) => app.error = Some(e),
                    }
                }
            }
        }
        KeyCode::Char('r') => app.load_goals().await,
        _ => {}
    }
}

async fn handle_settings_input(app: &mut App, key: KeyCode) {
    // URL editing mode
    if app.editing_url {
        match key {
            KeyCode::Esc => { app.editing_url = false; app.mode = InputMode::Normal; }
            KeyCode::Enter => {
                app::save_url(&app.api_url);
                app.editing_url = false;
                app.mode = InputMode::Normal;
                app.status = Some("API URL saved. Restart TUI to connect.".into());
            }
            KeyCode::Backspace => { app.api_url.pop(); }
            KeyCode::Char(c) => { app.api_url.push(c); }
            _ => {}
        }
        return;
    }

    match key {
        KeyCode::Char('j') | KeyCode::Down => { app.settings_field = (app.settings_field + 1).min(2); }
        KeyCode::Char('k') | KeyCode::Up => { if app.settings_field > 0 { app.settings_field -= 1; } }
        KeyCode::Enter if app.settings_field == 2 => { app.editing_url = true; app.mode = InputMode::Editing; }
        KeyCode::Char('h') | KeyCode::Left => {
            if app.settings_field == 0 {
                let new_day = if app.cycle_start_day > 1 { app.cycle_start_day - 1 } else { 28 };
                match app.api.set_cycle_start_day(new_day).await {
                    Ok(_) => app.cycle_start_day = new_day,
                    Err(e) => app.error = Some(e),
                }
            } else if app.settings_field == 1 {
                let count = theme::THEME_COUNT;
                let new_idx = if app.theme_idx > 0 { app.theme_idx - 1 } else { count - 1 };
                app.set_theme_idx(new_idx);
                let _ = app.api.set_theme(&app.current_theme).await;
            }
        }
        KeyCode::Char('l') | KeyCode::Right => {
            if app.settings_field == 0 {
                let new_day = if app.cycle_start_day < 28 { app.cycle_start_day + 1 } else { 1 };
                match app.api.set_cycle_start_day(new_day).await {
                    Ok(_) => app.cycle_start_day = new_day,
                    Err(e) => app.error = Some(e),
                }
            } else if app.settings_field == 1 {
                let new_idx = (app.theme_idx + 1) % theme::THEME_COUNT;
                app.set_theme_idx(new_idx);
                let _ = app.api.set_theme(&app.current_theme).await;
            }
        }
        _ => {}
    }
}
