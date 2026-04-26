use reqwest::Client;
use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Clone)]
pub struct Api {
    client: Client,
    base: String,
    token: Option<String>,
}

// --- Models ---

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: String,
    pub name: String,
    pub currency: String,
    #[serde(default)]
    pub color: i64,
    #[serde(default)]
    pub hidden: bool,
    #[serde(default)]
    pub asset_type: String,
    #[serde(default)]
    pub initial_balance: f64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Balance {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub color: i64,
    #[serde(default)]
    pub hidden: bool,
    #[serde(default)]
    pub asset_type: String,
    #[serde(default)]
    pub balance: f64,
    pub grams: Option<f64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Category {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub is_custom: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Label {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub color: i64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Transaction {
    pub id: String,
    #[serde(default)]
    pub amount: f64,
    #[serde(default)]
    pub r#type: String,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub date: String,
    #[serde(default)]
    pub payee: String,
    #[serde(default)]
    pub payment_type: String,
    #[serde(default)]
    pub transfer: bool,
    #[serde(default)]
    pub warranty_in_months: i64,
    pub account: Option<Account>,
    pub category: Option<Category>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TransactionPage {
    pub data: Vec<Transaction>,
    pub total: i64,
    pub page: i64,
    pub total_pages: i64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pub income: f64,
    pub expenses: f64,
    pub net: f64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Budget {
    pub id: String,
    pub name: String,
    pub amount: f64,
    #[serde(default)]
    pub threshold: i64,
    #[serde(default)]
    pub category_names: Vec<String>,
    #[serde(default)]
    pub spent: f64,
    #[serde(default)]
    pub percent: i64,
    #[serde(default)]
    pub exceeded: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Reconciliation {
    pub id: String,
    pub expected_balance: f64,
    pub actual_balance: f64,
    pub adjustment_amount: f64,
    pub created_at: String,
    pub account: Option<Account>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExpenseItem {
    pub category: Option<String>,
    pub total: f64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CashflowItem {
    pub period: String,
    pub income: f64,
    pub expenses: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTransaction {
    pub account_id: String,
    pub category_id: String,
    pub amount: f64,
    pub r#type: String,
    pub note: String,
    pub date: String,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub label_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateAccount {
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub asset_type: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub initial_balance: Option<f64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateBudget {
    pub name: String,
    pub amount: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub threshold: Option<i64>,
    pub category_ids: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecurringTx {
    pub id: String,
    #[serde(default)]
    pub amount: f64,
    #[serde(default)]
    pub r#type: String,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub frequency: String,
    #[serde(default)]
    pub day_of_month: i64,
    #[serde(default)]
    pub next_due: String,
    #[serde(default)]
    pub enabled: bool,
    pub account: Option<Account>,
    pub category: Option<Category>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateRecurring {
    pub account_id: String,
    pub category_id: String,
    pub amount: f64,
    pub r#type: String,
    pub note: String,
    pub frequency: String,
    pub day_of_month: i64,
    pub next_due: String,
}

impl Api {
    pub fn new(base: &str, token: Option<String>) -> Self {
        Self {
            client: Client::new(),
            base: base.trim_end_matches('/').to_string(),
            token,
        }
    }

    fn url(&self, path: &str) -> String {
        format!("{}/api{}", self.base, path)
    }

    // Accounts
    pub async fn get_accounts(&self) -> Result<Vec<Account>, String> {
        self.get("/accounts").await
    }
    pub async fn create_account(&self, data: &CreateAccount) -> Result<Value, String> {
        self.post("/accounts", data).await
    }
    pub async fn update_account(&self, id: &str, data: &Value) -> Result<Value, String> {
        self.put(&format!("/accounts/{}", id), data).await
    }
    pub async fn delete_account(&self, id: &str) -> Result<Value, String> {
        self.del(&format!("/accounts/{}", id)).await
    }

    // Categories
    pub async fn get_categories(&self) -> Result<Vec<Category>, String> {
        self.get("/categories").await
    }

    // Labels
    pub async fn get_labels(&self) -> Result<Vec<Label>, String> {
        self.get("/labels").await
    }

    // Transactions
    pub async fn get_transactions(&self, page: i64, search: &str, account_id: &str, tx_type: &str) -> Result<TransactionPage, String> {
        let mut params = vec![
            ("page".into(), page.to_string()),
            ("limit".into(), "50".into()),
            ("sort".into(), "date".into()),
            ("order".into(), "desc".into()),
        ];
        if !search.is_empty() { params.push(("search".into(), search.into())); }
        if !account_id.is_empty() { params.push(("accountId".into(), account_id.into())); }
        if !tx_type.is_empty() { params.push(("type".into(), tx_type.into())); }
        self.get_with_params("/transactions", &params).await
    }
    pub async fn create_transaction(&self, data: &CreateTransaction) -> Result<Value, String> {
        self.post("/transactions", data).await
    }
    pub async fn update_transaction(&self, id: &str, data: &Value) -> Result<Value, String> {
        self.put(&format!("/transactions/{}", id), data).await
    }
    pub async fn delete_transaction(&self, id: &str) -> Result<Value, String> {
        self.del(&format!("/transactions/{}", id)).await
    }

    // Dashboard
    pub async fn get_balances(&self) -> Result<Vec<Balance>, String> {
        self.get("/dashboard/balances").await
    }
    pub async fn get_summary(&self, start: &str, end: &str) -> Result<Summary, String> {
        let mut params = vec![];
        if !start.is_empty() { params.push(("startDate".into(), start.into())); }
        if !end.is_empty() { params.push(("endDate".into(), end.into())); }
        self.get_with_params("/dashboard/summary", &params).await
    }
    pub async fn get_recent(&self, limit: i64) -> Result<Vec<Transaction>, String> {
        self.get_with_params("/dashboard/recent", &[("limit".into(), limit.to_string())]).await
    }
    pub async fn get_expense_structure(&self, start: &str, end: &str) -> Result<Vec<ExpenseItem>, String> {
        let mut params = vec![];
        if !start.is_empty() { params.push(("startDate".into(), start.into())); }
        if !end.is_empty() { params.push(("endDate".into(), end.into())); }
        self.get_with_params("/dashboard/expense-structure", &params).await
    }
    pub async fn get_cashflow(&self, start: &str, end: &str, granularity: &str) -> Result<Vec<CashflowItem>, String> {
        let mut params = vec![("granularity".into(), granularity.into())];
        if !start.is_empty() { params.push(("startDate".into(), start.into())); }
        if !end.is_empty() { params.push(("endDate".into(), end.into())); }
        self.get_with_params("/dashboard/cashflow", &params).await
    }

    // Budgets
    pub async fn get_budgets(&self) -> Result<Vec<Budget>, String> {
        self.get("/budgets").await
    }
    pub async fn create_budget(&self, data: &CreateBudget) -> Result<Value, String> {
        self.post("/budgets", data).await
    }
    pub async fn delete_budget(&self, id: &str) -> Result<Value, String> {
        self.del(&format!("/budgets/{}", id)).await
    }

    // Reconcile
    pub async fn get_reconciliations(&self) -> Result<Vec<Reconciliation>, String> {
        self.get("/reconcile").await
    }
    pub async fn reconcile(&self, account_id: &str, actual_balance: f64) -> Result<Value, String> {
        self.post("/reconcile", &serde_json::json!({"accountId": account_id, "actualBalance": actual_balance})).await
    }

    // Recurring
    pub async fn get_recurring(&self) -> Result<Vec<RecurringTx>, String> {
        self.get("/recurring").await
    }
    pub async fn create_recurring(&self, data: &CreateRecurring) -> Result<Value, String> {
        self.post("/recurring", data).await
    }
    pub async fn delete_recurring(&self, id: &str) -> Result<Value, String> {
        self.del(&format!("/recurring/{}", id)).await
    }
    pub async fn toggle_recurring(&self, id: &str) -> Result<Value, String> {
        self.auth(self.client.patch(self.url(&format!("/recurring/{}/toggle", id)))).send().await
            .map_err(|e| e.to_string())?
            .json().await.map_err(|e| e.to_string())
    }
    pub async fn process_recurring(&self) -> Result<Value, String> {
        self.post("/recurring/process", &serde_json::json!({})).await
    }

    // Transfers
    pub async fn create_transfer(&self, from: &str, to: &str, amount: f64, note: &str) -> Result<Value, String> {
        self.post("/transfers", &serde_json::json!({"fromAccountId": from, "toAccountId": to, "amount": amount, "note": note})).await
    }

    // Trash
    pub async fn get_trash(&self) -> Result<Vec<Transaction>, String> {
        self.get("/transactions/trash").await
    }
    pub async fn restore_transaction(&self, id: &str) -> Result<Value, String> {
        self.auth(self.client.patch(self.url(&format!("/transactions/{}/restore", id)))).send().await
            .map_err(|e| e.to_string())?
            .json().await.map_err(|e| e.to_string())
    }

    // Goals
    pub async fn get_goals(&self) -> Result<Vec<Value>, String> {
        self.get("/goals").await
    }
    pub async fn create_goal(&self, name: &str, target: f64, deadline: &str) -> Result<Value, String> {
        let mut data = serde_json::json!({"name": name, "targetAmount": target});
        if !deadline.is_empty() { data["deadline"] = serde_json::json!(deadline); }
        self.post("/goals", &data).await
    }
    pub async fn contribute_goal(&self, id: &str, amount: f64) -> Result<Value, String> {
        self.post(&format!("/goals/{}/contribute", id), &serde_json::json!({"amount": amount})).await
    }
    pub async fn delete_goal(&self, id: &str) -> Result<Value, String> {
        self.del(&format!("/goals/{}", id)).await
    }

    // Payees
    pub async fn get_payees(&self) -> Result<Vec<Value>, String> {
        self.get("/payees").await
    }

    // Categories (CRUD)
    pub async fn create_category(&self, name: &str) -> Result<Value, String> {
        self.post("/categories", &serde_json::json!({"name": name})).await
    }
    pub async fn update_category(&self, id: &str, name: &str) -> Result<Value, String> {
        self.put(&format!("/categories/{}", id), &serde_json::json!({"name": name})).await
    }
    pub async fn delete_category(&self, id: &str) -> Result<Value, String> {
        self.del(&format!("/categories/{}", id)).await
    }
    pub async fn merge_category(&self, id: &str, target_id: &str) -> Result<Value, String> {
        self.post(&format!("/categories/{}/merge/{}", id, target_id), &serde_json::json!({})).await
    }

    // Labels (CRUD)
    pub async fn create_label(&self, name: &str) -> Result<Value, String> {
        self.post("/labels", &serde_json::json!({"name": name})).await
    }
    pub async fn update_label(&self, id: &str, name: &str) -> Result<Value, String> {
        self.put(&format!("/labels/{}", id), &serde_json::json!({"name": name})).await
    }
    pub async fn delete_label(&self, id: &str) -> Result<Value, String> {
        self.del(&format!("/labels/{}", id)).await
    }

    // Settings
    pub async fn get_cycle_start_day(&self) -> Result<i64, String> {
        let v: Value = self.get("/settings/cycle-start-day").await?;
        Ok(v.get("cycleStartDay").and_then(|v| v.as_i64()).unwrap_or(1))
    }
    pub async fn set_cycle_start_day(&self, day: i64) -> Result<Value, String> {
        self.put("/settings/cycle-start-day", &serde_json::json!({"cycleStartDay": day})).await
    }
    pub async fn get_themes(&self) -> Result<Vec<String>, String> {
        self.get("/settings/themes").await
    }
    pub async fn get_theme(&self) -> Result<Value, String> {
        self.get("/settings/theme").await
    }
    pub async fn set_theme(&self, name: &str) -> Result<Value, String> {
        self.put("/settings/theme", &serde_json::json!({"theme": name})).await
    }

    // --- HTTP helpers ---
    fn auth(&self, rb: reqwest::RequestBuilder) -> reqwest::RequestBuilder {
        match &self.token {
            Some(t) => rb.header("Authorization", format!("Bearer {}", t)),
            None => rb,
        }
    }
    async fn get<T: serde::de::DeserializeOwned>(&self, path: &str) -> Result<T, String> {
        self.get_with_params(path, &[]).await
    }
    async fn get_with_params<T: serde::de::DeserializeOwned>(&self, path: &str, params: &[(String, String)]) -> Result<T, String> {
        self.auth(self.client.get(self.url(path))).query(params).send().await
            .map_err(|e| e.to_string())?
            .json().await.map_err(|e| e.to_string())
    }
    async fn post<T: serde::de::DeserializeOwned>(&self, path: &str, body: &impl Serialize) -> Result<T, String> {
        self.auth(self.client.post(self.url(path))).json(body).send().await
            .map_err(|e| e.to_string())?
            .json().await.map_err(|e| e.to_string())
    }
    async fn put<T: serde::de::DeserializeOwned>(&self, path: &str, body: &impl Serialize) -> Result<T, String> {
        self.auth(self.client.put(self.url(path))).json(body).send().await
            .map_err(|e| e.to_string())?
            .json().await.map_err(|e| e.to_string())
    }
    async fn del<T: serde::de::DeserializeOwned>(&self, path: &str) -> Result<T, String> {
        self.auth(self.client.delete(self.url(path))).send().await
            .map_err(|e| e.to_string())?
            .json().await.map_err(|e| e.to_string())
    }
}
