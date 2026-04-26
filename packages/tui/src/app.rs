use crate::api::*;
use crate::theme::{self, Theme};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Tab {
    Dashboard,
    Transactions,
    Accounts,
    Manage,
    Planning,
    Tools,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SubTab {
    // Manage
    Categories, Labels, Payees,
    // Planning
    Budgets, Goals, Recurring,
    // Tools
    Reconcile, Settings,
}

impl Tab {
    pub const ALL: [Tab; 6] = [
        Tab::Dashboard, Tab::Transactions, Tab::Accounts,
        Tab::Manage, Tab::Planning, Tab::Tools,
    ];
    pub fn label(&self) -> &str {
        match self {
            Tab::Dashboard => "Dashboard",
            Tab::Transactions => "Transactions",
            Tab::Accounts => "Accounts",
            Tab::Manage => "Manage",
            Tab::Planning => "Planning",
            Tab::Tools => "Tools",
        }
    }
    pub fn subtabs(&self) -> &[SubTab] {
        match self {
            Tab::Manage => &[SubTab::Categories, SubTab::Labels, SubTab::Payees],
            Tab::Planning => &[SubTab::Budgets, SubTab::Goals, SubTab::Recurring],
            Tab::Tools => &[SubTab::Reconcile, SubTab::Settings],
            _ => &[],
        }
    }
    pub fn next(&self) -> Tab {
        let i = Tab::ALL.iter().position(|t| t == self).unwrap();
        Tab::ALL[(i + 1) % Tab::ALL.len()]
    }
    pub fn prev(&self) -> Tab {
        let i = Tab::ALL.iter().position(|t| t == self).unwrap();
        Tab::ALL[(i + Tab::ALL.len() - 1) % Tab::ALL.len()]
    }
}

impl SubTab {
    pub fn label(&self) -> &str {
        match self {
            SubTab::Categories => "Categories",
            SubTab::Labels => "Labels",
            SubTab::Payees => "Payees",
            SubTab::Budgets => "Budgets",
            SubTab::Goals => "Goals",
            SubTab::Recurring => "Recurring",
            SubTab::Reconcile => "Reconcile",
            SubTab::Settings => "Settings",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InputMode {
    Normal,
    Editing,
    Selecting,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TxField {
    Account,
    Category,
    Type,
    Amount,
    Note,
    Date,
}

impl TxField {
    pub const ALL: [TxField; 6] = [
        TxField::Account, TxField::Category, TxField::Type,
        TxField::Amount, TxField::Note, TxField::Date,
    ];
    pub fn next(&self) -> TxField {
        let i = TxField::ALL.iter().position(|f| f == self).unwrap();
        TxField::ALL[(i + 1) % TxField::ALL.len()]
    }
    pub fn prev(&self) -> TxField {
        let i = TxField::ALL.iter().position(|f| f == self).unwrap();
        TxField::ALL[(i + TxField::ALL.len() - 1) % TxField::ALL.len()]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AccField { Name, AssetType, InitialBalance }
impl AccField {
    pub const ALL: [AccField; 3] = [AccField::Name, AccField::AssetType, AccField::InitialBalance];
    pub fn next(&self) -> AccField {
        let i = AccField::ALL.iter().position(|f| f == self).unwrap();
        AccField::ALL[(i + 1) % AccField::ALL.len()]
    }
    pub fn prev(&self) -> AccField {
        let i = AccField::ALL.iter().position(|f| f == self).unwrap();
        AccField::ALL[(i + AccField::ALL.len() - 1) % AccField::ALL.len()]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BudgetField { Name, Amount, Threshold, Categories }
impl BudgetField {
    pub const ALL: [BudgetField; 4] = [BudgetField::Name, BudgetField::Amount, BudgetField::Threshold, BudgetField::Categories];
    pub fn next(&self) -> BudgetField {
        let i = BudgetField::ALL.iter().position(|f| f == self).unwrap();
        BudgetField::ALL[(i + 1) % BudgetField::ALL.len()]
    }
    pub fn prev(&self) -> BudgetField {
        let i = BudgetField::ALL.iter().position(|f| f == self).unwrap();
        BudgetField::ALL[(i + BudgetField::ALL.len() - 1) % BudgetField::ALL.len()]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RecurField { Account, Category, Type, Amount, Note, Frequency, Day, NextDue }
impl RecurField {
    pub const ALL: [RecurField; 8] = [
        RecurField::Account, RecurField::Category, RecurField::Type, RecurField::Amount,
        RecurField::Note, RecurField::Frequency, RecurField::Day, RecurField::NextDue,
    ];
    pub fn next(&self) -> RecurField {
        let i = RecurField::ALL.iter().position(|f| f == self).unwrap();
        RecurField::ALL[(i + 1) % RecurField::ALL.len()]
    }
    pub fn prev(&self) -> RecurField {
        let i = RecurField::ALL.iter().position(|f| f == self).unwrap();
        RecurField::ALL[(i + RecurField::ALL.len() - 1) % RecurField::ALL.len()]
    }
}

pub struct App {
    pub api: Api,
    pub tab: Tab,
    pub subtab: SubTab,
    pub mode: InputMode,
    pub error: Option<String>,
    pub status: Option<String>,
    pub loading: bool,

    // Dashboard
    pub balances: Vec<Balance>,
    pub summary: Summary,
    pub recent: Vec<Transaction>,
    pub cycle_start_day: i64,
    pub expense_structure: Vec<ExpenseItem>,
    pub cashflow: Vec<CashflowItem>,
    pub dash_section: usize, // 0=summary, 1=accounts, 2=expense structure, 3=cashflow, 4=recent

    // Transactions
    pub transactions: Vec<Transaction>,
    pub tx_page: i64,
    pub tx_total_pages: i64,
    pub tx_selected: usize,
    pub tx_search: String,
    pub tx_filter_account: String,
    pub tx_filter_type: String,
    pub searching: bool,
    pub show_trash: bool,
    pub trash: Vec<Transaction>,
    pub trash_selected: usize,

    // Transaction form
    pub tx_form_active: bool,
    pub tx_form_editing: Option<String>, // Some(id) = edit, None = new
    pub tx_field: TxField,
    pub tx_form_account_idx: usize,
    pub tx_form_category_idx: usize,
    pub tx_form_type_idx: usize, // 0=Expenses, 1=Income
    pub tx_form_amount: String,
    pub tx_form_note: String,
    pub tx_form_date: String,

    // Accounts
    pub accounts: Vec<Account>,
    pub acc_selected: usize,
    pub acc_form_active: bool,
    pub acc_field: AccField,
    pub acc_form_name: String,
    pub acc_form_asset_type_idx: usize, // 0=cash, 1=gold
    pub acc_form_initial_balance: String,
    pub transfer_active: bool,
    pub transfer_from_idx: usize,
    pub transfer_to_idx: usize,
    pub transfer_amount: String,
    pub transfer_field: usize, // 0=from, 1=to, 2=amount

    // Categories & Labels (cached for forms)
    pub categories: Vec<Category>,
    pub labels: Vec<Label>,
    pub cat_selected: usize,
    pub label_selected: usize,
    pub cat_editing: Option<String>, // None=new, Some(id)=rename
    pub cat_input: String,
    pub cat_form_active: bool,
    pub label_editing: Option<String>,
    pub label_input: String,
    pub label_form_active: bool,

    // Budgets
    pub budgets: Vec<Budget>,
    pub budget_selected: usize,
    pub budget_form_active: bool,
    pub budget_field: BudgetField,
    pub budget_form_name: String,
    pub budget_form_amount: String,
    pub budget_form_threshold: String,
    pub budget_form_cat_selected: Vec<bool>,
    pub budget_form_cat_cursor: usize,

    // Reconcile
    pub reconciliations: Vec<Reconciliation>,
    pub recon_selected: usize,
    pub recon_form_active: bool,
    pub recon_account_idx: usize,
    pub recon_actual: String,
    pub recon_field: usize, // 0=account, 1=actual balance

    // Recurring
    pub recurring: Vec<RecurringTx>,
    pub recur_selected: usize,
    pub recur_form_active: bool,
    pub recur_field: RecurField,
    pub recur_form_account_idx: usize,
    pub recur_form_category_idx: usize,
    pub recur_form_type_idx: usize,
    pub recur_form_amount: String,
    pub recur_form_note: String,
    pub recur_form_freq_idx: usize, // 0=monthly, 1=weekly, 2=yearly
    pub recur_form_day: String,
    pub recur_form_next_due: String,

    // Settings
    pub themes: Vec<String>,
    pub current_theme: String,
    pub settings_field: usize, // 0=cycle day, 1=theme, 2=api url
    pub theme: Theme,
    pub theme_idx: usize,
    pub api_url: String,
    pub api_token: Option<String>,
    pub editing_url: bool,

    // Goals
    pub goals: Vec<serde_json::Value>,
    pub goal_selected: usize,

    // Payees
    pub payees: Vec<serde_json::Value>,
    pub payee_selected: usize,
}

impl App {
    pub fn new(api: Api) -> Self {
        let today = chrono_today();
        Self {
            api, tab: Tab::Dashboard, subtab: SubTab::Categories, mode: InputMode::Normal,
            error: None, status: None, loading: false,
            balances: vec![], summary: Summary { income: 0.0, expenses: 0.0, net: 0.0 },
            recent: vec![], cycle_start_day: 1,
            expense_structure: vec![], cashflow: vec![], dash_section: 0,
            transactions: vec![], tx_page: 1, tx_total_pages: 1, tx_selected: 0,
            tx_search: String::new(), tx_filter_account: String::new(), tx_filter_type: String::new(),
            searching: false, show_trash: false, trash: vec![], trash_selected: 0,
            tx_form_active: false, tx_form_editing: None, tx_field: TxField::Account,
            tx_form_account_idx: 0, tx_form_category_idx: 0, tx_form_type_idx: 0,
            tx_form_amount: String::new(), tx_form_note: String::new(), tx_form_date: today,
            accounts: vec![], acc_selected: 0,
            acc_form_active: false, acc_field: AccField::Name,
            acc_form_name: String::new(), acc_form_asset_type_idx: 0, acc_form_initial_balance: String::new(),
            transfer_active: false, transfer_from_idx: 0, transfer_to_idx: 1, transfer_amount: String::new(), transfer_field: 0,
            categories: vec![], labels: vec![],
            cat_selected: 0, label_selected: 0,
            cat_editing: None, cat_input: String::new(), cat_form_active: false,
            label_editing: None, label_input: String::new(), label_form_active: false,
            budgets: vec![], budget_selected: 0,
            budget_form_active: false, budget_field: BudgetField::Name,
            budget_form_name: String::new(), budget_form_amount: String::new(),
            budget_form_threshold: "80".into(), budget_form_cat_selected: vec![], budget_form_cat_cursor: 0,
            reconciliations: vec![], recon_selected: 0,
            recon_form_active: false, recon_account_idx: 0, recon_actual: String::new(), recon_field: 0,
            recurring: vec![], recur_selected: 0,
            recur_form_active: false, recur_field: RecurField::Account,
            recur_form_account_idx: 0, recur_form_category_idx: 0, recur_form_type_idx: 0,
            recur_form_amount: String::new(), recur_form_note: String::new(),
            recur_form_freq_idx: 0, recur_form_day: "1".into(), recur_form_next_due: chrono_today(),
            themes: vec![], current_theme: String::new(), settings_field: 0,
            theme: theme::all_themes()[0].clone(), theme_idx: 0,
            api_url: String::new(), api_token: None,
            editing_url: false,
            goals: vec![], goal_selected: 0,
            payees: vec![], payee_selected: 0,
        }
    }

    pub async fn load_tab(&mut self) {
        self.error = None;
        self.loading = true;
        match self.tab {
            Tab::Dashboard => self.load_dashboard().await,
            Tab::Transactions => self.load_transactions().await,
            Tab::Accounts => self.load_accounts().await,
            Tab::Manage | Tab::Planning | Tab::Tools => {
                match self.subtab {
                    SubTab::Budgets => self.load_budgets().await,
                    SubTab::Goals => self.load_goals().await,
                    SubTab::Recurring => self.load_recurring().await,
                    SubTab::Reconcile => self.load_reconcile().await,
                    SubTab::Categories | SubTab::Labels | SubTab::Payees => self.load_manage().await,
                    SubTab::Settings => self.load_settings().await,
                }
            }
        }
        self.loading = false;
    }

    async fn load_dashboard(&mut self) {
        // Sync theme from server on first load
        if self.current_theme.is_empty() {
            if let Ok(v) = self.api.get_theme().await {
                let name = v.get("theme").and_then(|v| v.as_str()).unwrap_or("rosepine");
                let themes = theme::all_themes();
                if let Some(idx) = themes.iter().position(|t| t.name == name) {
                    self.set_theme_idx(idx);
                }
            }
        }
        if let Ok(d) = self.api.get_cycle_start_day().await {
            self.cycle_start_day = d;
        }
        let (start, end) = cycle_period(self.cycle_start_day);
        let (b, s, r, es, cf) = tokio::join!(
            self.api.get_balances(),
            self.api.get_summary(&start, &end),
            self.api.get_recent(10),
            self.api.get_expense_structure(&start, &end),
            self.api.get_cashflow("", "", "monthly"),
        );
        match b { Ok(v) => self.balances = v, Err(e) => self.error = Some(e) }
        match s { Ok(v) => self.summary = v, Err(e) => self.error = Some(e) }
        match r { Ok(v) => self.recent = v, Err(e) => self.error = Some(e) }
        match es { Ok(v) => self.expense_structure = v, Err(e) => self.error = Some(e) }
        match cf { Ok(v) => self.cashflow = v, Err(e) => self.error = Some(e) }
    }

    pub async fn load_transactions(&mut self) {
        // Ensure categories/accounts cached for forms
        if self.categories.is_empty() {
            if let Ok(c) = self.api.get_categories().await { self.categories = c; }
        }
        if self.accounts.is_empty() {
            if let Ok(a) = self.api.get_accounts().await { self.accounts = a; }
        }
        match self.api.get_transactions(self.tx_page, &self.tx_search, &self.tx_filter_account, &self.tx_filter_type).await {
            Ok(p) => {
                self.transactions = p.data;
                self.tx_total_pages = p.total_pages;
                self.tx_selected = 0;
            }
            Err(e) => self.error = Some(e),
        }
    }

    async fn load_accounts(&mut self) {
        match tokio::join!(self.api.get_accounts(), self.api.get_balances()) {
            (Ok(a), Ok(b)) => { self.accounts = a; self.balances = b; }
            (Ok(a), Err(_)) => { self.accounts = a; }
            (Err(e), _) => self.error = Some(e),
        }
    }

    async fn load_budgets(&mut self) {
        if self.categories.is_empty() {
            if let Ok(c) = self.api.get_categories().await { self.categories = c; }
        }
        match self.api.get_budgets().await {
            Ok(b) => self.budgets = b,
            Err(e) => self.error = Some(e),
        }
    }

    async fn load_reconcile(&mut self) {
        if self.accounts.is_empty() {
            if let Ok(a) = self.api.get_accounts().await { self.accounts = a; }
        }
        match self.api.get_reconciliations().await {
            Ok(r) => self.reconciliations = r,
            Err(e) => self.error = Some(e),
        }
    }

    pub async fn load_goals(&mut self) {
        match self.api.get_goals().await {
            Ok(g) => { self.goals = g; self.goal_selected = 0; }
            Err(e) => self.error = Some(e),
        }
    }

    async fn load_manage(&mut self) {
        if self.categories.is_empty() {
            if let Ok(c) = self.api.get_categories().await { self.categories = c; }
        }
        if self.labels.is_empty() {
            if let Ok(l) = self.api.get_labels().await { self.labels = l; }
        }
        match self.api.get_payees().await {
            Ok(p) => { self.payees = p; self.payee_selected = 0; }
            Err(_) => {}
        }
    }

    async fn load_recurring(&mut self) {
        if self.accounts.is_empty() {
            if let Ok(a) = self.api.get_accounts().await { self.accounts = a; }
        }
        if self.categories.is_empty() {
            if let Ok(c) = self.api.get_categories().await { self.categories = c; }
        }
        match self.api.get_recurring().await {
            Ok(r) => self.recurring = r,
            Err(e) => self.error = Some(e),
        }
    }

    async fn load_settings(&mut self) {
        if let Ok(d) = self.api.get_cycle_start_day().await { self.cycle_start_day = d; }
        if let Ok(v) = self.api.get_theme().await {
            let name = v.get("theme").and_then(|v| v.as_str()).unwrap_or("rosepine");
            self.current_theme = name.to_string();
            let themes = theme::all_themes();
            if let Some(idx) = themes.iter().position(|t| t.name == name) {
                self.set_theme_idx(idx);
            }
        }
    }

    // --- Actions ---

    pub async fn submit_transaction(&mut self) {
        if self.accounts.is_empty() || self.categories.is_empty() { return; }
        let acc = &self.accounts[self.tx_form_account_idx.min(self.accounts.len() - 1)];
        let cat = &self.categories[self.tx_form_category_idx.min(self.categories.len() - 1)];
        let tx_type = if self.tx_form_type_idx == 0 { "Expenses" } else { "Income" };
        let amount: f64 = self.tx_form_amount.parse().unwrap_or(0.0);
        let amount = if tx_type == "Expenses" { -amount.abs() } else { amount.abs() };

        if let Some(ref id) = self.tx_form_editing {
            let data = serde_json::json!({
                "accountId": acc.id, "categoryId": cat.id, "amount": amount,
                "type": tx_type, "note": self.tx_form_note, "date": self.tx_form_date,
            });
            match self.api.update_transaction(id, &data).await {
                Ok(_) => self.status = Some("Transaction updated".into()),
                Err(e) => { self.error = Some(e); return; }
            }
        } else {
            let data = CreateTransaction {
                account_id: acc.id.clone(), category_id: cat.id.clone(),
                amount, r#type: tx_type.into(), note: self.tx_form_note.clone(),
                date: self.tx_form_date.clone(), label_ids: vec![],
            };
            match self.api.create_transaction(&data).await {
                Ok(v) => {
                    let mut msg = "Transaction created".to_string();
                    if let Some(alerts) = v.get("budgetAlerts") {
                        if let Some(arr) = alerts.as_array() {
                            for a in arr {
                                let name = a.get("name").and_then(|v| v.as_str()).unwrap_or("?");
                                let pct = a.get("percent").and_then(|v| v.as_i64()).unwrap_or(0);
                                msg.push_str(&format!(" ⚠ Budget '{}' at {}%", name, pct));
                            }
                        }
                    }
                    self.status = Some(msg);
                }
                Err(e) => { self.error = Some(e); return; }
            }
        }
        self.tx_form_active = false;
        self.mode = InputMode::Normal;
        self.load_transactions().await;
    }

    pub async fn delete_selected_transaction(&mut self) {
        if let Some(tx) = self.transactions.get(self.tx_selected) {
            let id = tx.id.clone();
            match self.api.delete_transaction(&id).await {
                Ok(_) => { self.status = Some("Transaction deleted".into()); self.load_transactions().await; }
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub async fn toggle_trash(&mut self) {
        self.show_trash = !self.show_trash;
        if self.show_trash {
            match self.api.get_trash().await {
                Ok(t) => { self.trash = t; self.trash_selected = 0; }
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub async fn restore_selected_trash(&mut self) {
        if let Some(tx) = self.trash.get(self.trash_selected) {
            let id = tx.id.clone();
            match self.api.restore_transaction(&id).await {
                Ok(_) => { self.status = Some("Restored".into()); self.toggle_trash().await; self.load_transactions().await; }
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub async fn submit_account(&mut self) {
        let data = CreateAccount {
            name: self.acc_form_name.clone(),
            asset_type: Some(if self.acc_form_asset_type_idx == 0 { "cash" } else { "gold" }.into()),
            initial_balance: self.acc_form_initial_balance.parse().ok(),
        };
        match self.api.create_account(&data).await {
            Ok(_) => { self.status = Some("Account created".into()); self.acc_form_active = false; self.mode = InputMode::Normal; self.load_accounts().await; }
            Err(e) => self.error = Some(e),
        }
    }

    pub async fn toggle_account_hidden(&mut self) {
        if let Some(acc) = self.accounts.get(self.acc_selected) {
            let id = acc.id.clone();
            let hidden = !acc.hidden;
            match self.api.update_account(&id, &serde_json::json!({"hidden": hidden})).await {
                Ok(_) => self.load_accounts().await,
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub async fn delete_selected_account(&mut self) {
        if let Some(acc) = self.accounts.get(self.acc_selected) {
            let id = acc.id.clone();
            match self.api.delete_account(&id).await {
                Ok(_) => { self.status = Some("Account deleted".into()); self.load_accounts().await; }
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub fn open_transfer(&mut self) {
        self.transfer_active = true;
        self.mode = InputMode::Editing;
        self.transfer_from_idx = 0;
        self.transfer_to_idx = if self.accounts.len() > 1 { 1 } else { 0 };
        self.transfer_amount.clear();
        self.transfer_field = 0;
    }

    pub async fn submit_transfer(&mut self) {
        if self.accounts.len() < 2 { return; }
        let from = &self.accounts[self.transfer_from_idx.min(self.accounts.len() - 1)];
        let to = &self.accounts[self.transfer_to_idx.min(self.accounts.len() - 1)];
        if from.id == to.id { self.error = Some("Cannot transfer to same account".into()); return; }
        let amount: f64 = self.transfer_amount.parse().unwrap_or(0.0);
        if amount <= 0.0 { self.error = Some("Amount must be positive".into()); return; }
        match self.api.create_transfer(&from.id, &to.id, amount, "Transfer").await {
            Ok(_) => { self.status = Some("Transfer completed".into()); self.transfer_active = false; self.mode = InputMode::Normal; self.load_accounts().await; }
            Err(e) => self.error = Some(e),
        }
    }

    pub async fn submit_budget(&mut self) {
        let cat_ids: Vec<String> = self.budget_form_cat_selected.iter().enumerate()
            .filter(|(_, &s)| s)
            .filter_map(|(i, _)| self.categories.get(i).map(|c| c.id.clone()))
            .collect();
        if cat_ids.is_empty() { self.error = Some("Select at least one category".into()); return; }
        let data = CreateBudget {
            name: self.budget_form_name.clone(),
            amount: self.budget_form_amount.parse().unwrap_or(0.0),
            threshold: self.budget_form_threshold.parse().ok(),
            category_ids: cat_ids,
        };
        match self.api.create_budget(&data).await {
            Ok(_) => { self.status = Some("Budget created".into()); self.budget_form_active = false; self.mode = InputMode::Normal; self.load_budgets().await; }
            Err(e) => self.error = Some(e),
        }
    }

    pub async fn delete_selected_budget(&mut self) {
        if let Some(b) = self.budgets.get(self.budget_selected) {
            let id = b.id.clone();
            match self.api.delete_budget(&id).await {
                Ok(_) => { self.status = Some("Budget deleted".into()); self.load_budgets().await; }
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub async fn submit_reconcile(&mut self) {
        if self.accounts.is_empty() { return; }
        let acc = &self.accounts[self.recon_account_idx.min(self.accounts.len() - 1)];
        let actual: f64 = self.recon_actual.parse().unwrap_or(0.0);
        match self.api.reconcile(&acc.id, actual).await {
            Ok(_) => {
                self.status = Some("Reconciliation created".into());
                self.recon_form_active = false;
                self.mode = InputMode::Normal;
                self.load_reconcile().await;
            }
            Err(e) => self.error = Some(e),
        }
    }

    pub async fn submit_recurring(&mut self) {
        if self.accounts.is_empty() || self.categories.is_empty() { return; }
        let acc = &self.accounts[self.recur_form_account_idx.min(self.accounts.len() - 1)];
        let cat = &self.categories[self.recur_form_category_idx.min(self.categories.len() - 1)];
        let tx_type = if self.recur_form_type_idx == 0 { "Expenses" } else { "Income" };
        let amount: f64 = self.recur_form_amount.parse().unwrap_or(0.0);
        let amount = if tx_type == "Expenses" { -amount.abs() } else { amount.abs() };
        let freq = ["monthly", "weekly", "yearly"][self.recur_form_freq_idx];
        let data = CreateRecurring {
            account_id: acc.id.clone(), category_id: cat.id.clone(),
            amount, r#type: tx_type.into(), note: self.recur_form_note.clone(),
            frequency: freq.into(), day_of_month: self.recur_form_day.parse().unwrap_or(1),
            next_due: self.recur_form_next_due.clone(),
        };
        match self.api.create_recurring(&data).await {
            Ok(_) => { self.status = Some("Recurring transaction created".into()); self.recur_form_active = false; self.mode = InputMode::Normal; self.load_recurring().await; }
            Err(e) => self.error = Some(e),
        }
    }

    pub async fn delete_selected_recurring(&mut self) {
        if let Some(r) = self.recurring.get(self.recur_selected) {
            let id = r.id.clone();
            match self.api.delete_recurring(&id).await {
                Ok(_) => { self.status = Some("Deleted".into()); self.load_recurring().await; }
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub async fn toggle_selected_recurring(&mut self) {
        if let Some(r) = self.recurring.get(self.recur_selected) {
            let id = r.id.clone();
            match self.api.toggle_recurring(&id).await {
                Ok(_) => self.load_recurring().await,
                Err(e) => self.error = Some(e),
            }
        }
    }

    pub async fn process_recurring(&mut self) {
        match self.api.process_recurring().await {
            Ok(v) => {
                let n = v.get("processed").and_then(|v| v.as_i64()).unwrap_or(0);
                self.status = Some(format!("Processed {} recurring transaction(s)", n));
                self.load_recurring().await;
            }
            Err(e) => self.error = Some(e),
        }
    }

    pub fn open_recur_form(&mut self) {
        self.recur_form_active = true;
        self.mode = InputMode::Editing;
        self.recur_field = RecurField::Account;
        self.recur_form_account_idx = 0;
        self.recur_form_category_idx = 0;
        self.recur_form_type_idx = 0;
        self.recur_form_amount.clear();
        self.recur_form_note.clear();
        self.recur_form_freq_idx = 0;
        self.recur_form_day = "1".into();
        self.recur_form_next_due = chrono_today();
    }

    pub fn open_tx_form(&mut self, editing: bool) {
        self.tx_form_active = true;
        self.mode = InputMode::Editing;
        self.tx_field = TxField::Account;
        if editing {
            if let Some(tx) = self.transactions.get(self.tx_selected) {
                self.tx_form_editing = Some(tx.id.clone());
                self.tx_form_account_idx = self.accounts.iter().position(|a| tx.account.as_ref().map(|ta| ta.id == a.id).unwrap_or(false)).unwrap_or(0);
                self.tx_form_category_idx = self.categories.iter().position(|c| tx.category.as_ref().map(|tc| tc.id == c.id).unwrap_or(false)).unwrap_or(0);
                self.tx_form_type_idx = if tx.r#type == "Income" { 1 } else { 0 };
                self.tx_form_amount = format!("{}", tx.amount.abs());
                self.tx_form_note = tx.note.clone();
                self.tx_form_date = format_date_input(&tx.date);
            }
        } else {
            self.tx_form_editing = None;
            self.tx_form_amount.clear();
            self.tx_form_note.clear();
            self.tx_form_date = chrono_today();
        }
    }

    pub fn open_acc_form(&mut self) {
        self.acc_form_active = true;
        self.mode = InputMode::Editing;
        self.acc_field = AccField::Name;
        self.acc_form_name.clear();
        self.acc_form_asset_type_idx = 0;
        self.acc_form_initial_balance.clear();
    }

    pub fn open_budget_form(&mut self) {
        self.budget_form_active = true;
        self.mode = InputMode::Editing;
        self.budget_field = BudgetField::Name;
        self.budget_form_name.clear();
        self.budget_form_amount.clear();
        self.budget_form_threshold = "80".into();
        self.budget_form_cat_selected = vec![false; self.categories.len()];
        self.budget_form_cat_cursor = 0;
    }

    pub fn set_theme_idx(&mut self, idx: usize) {
        let themes = theme::all_themes();
        self.theme_idx = idx % themes.len();
        self.theme = themes[self.theme_idx].clone();
        self.current_theme = self.theme.name.to_string();
    }

    pub fn open_recon_form(&mut self) {
        self.recon_form_active = true;
        self.mode = InputMode::Editing;
        self.recon_account_idx = 0;
        self.recon_actual.clear();
        self.recon_field = 0;
    }
}

// --- Helpers ---

pub fn load_saved_url() -> Option<String> {
    let path = dirs_config().join("api_url");
    std::fs::read_to_string(path).ok().filter(|s| !s.trim().is_empty())
}

pub fn save_url(url: &str) {
    let dir = dirs_config();
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::fs::write(dir.join("api_url"), url);
}

fn dirs_config() -> std::path::PathBuf {
    dirs_home().join(".config").join("dompet-tui")
}

fn dirs_home() -> std::path::PathBuf {
    std::env::var("HOME").map(std::path::PathBuf::from).unwrap_or_else(|_| std::path::PathBuf::from("."))
}

pub fn format_rupiah(amount: f64) -> String {
    let neg = amount < 0.0;
    let abs = amount.abs().round() as i64;
    let s = abs.to_string();
    let mut result = String::new();
    for (i, c) in s.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 { result.push('.'); }
        result.push(c);
    }
    let formatted: String = result.chars().rev().collect();
    format!("{}Rp{}", if neg { "-" } else { "" }, formatted)
}

pub fn format_date_display(date_str: &str) -> String {
    // Input: ISO string like "2026-04-26T..." -> "26/04/2026"
    if date_str.len() >= 10 {
        let parts: Vec<&str> = date_str[..10].split('-').collect();
        if parts.len() == 3 {
            return format!("{}/{}/{}", parts[2], parts[1], parts[0]);
        }
    }
    date_str.to_string()
}

fn format_date_input(date_str: &str) -> String {
    if date_str.len() >= 10 { date_str[..10].to_string() } else { chrono_today() }
}

fn chrono_today() -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).unwrap().as_secs();
    let days = (now / 86400) as i64;
    // Simple date calc from unix days
    let (y, m, d) = days_to_ymd(days);
    format!("{:04}-{:02}-{:02}", y, m, d)
}

fn days_to_ymd(days: i64) -> (i64, i64, i64) {
    // Algorithm from http://howardhinnant.github.io/date_algorithms.html
    let z = days + 719468;
    let era = (if z >= 0 { z } else { z - 146096 }) / 146097;
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    (y, m, d)
}

pub fn cycle_period(day: i64) -> (String, String) {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).unwrap().as_secs();
    let total_days = (now / 86400) as i64;
    let (y, m, d) = days_to_ymd(total_days);

    let (sy, sm) = if d >= day { (y, m) } else if m == 1 { (y - 1, 12) } else { (y, m - 1) };
    let (ey, em) = if sm == 12 { (sy + 1, 1) } else { (sy, sm + 1) };

    let start = format!("{:04}-{:02}-{:02}", sy, sm, day);
    let end_day = day - 1;
    let end = if end_day < 1 {
        // day=1 means end is last day of prev month, but cycle is 1st-to-1st so just use today
        let now_str = format!("{:04}-{:02}-{:02}", y, m, d);
        now_str
    } else {
        format!("{:04}-{:02}-{:02}", ey, em, end_day)
    };
    (start, end)
}
