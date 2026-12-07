// Database commands

use tauri::{AppHandle, Manager};
use serde::{Deserialize, Serialize};
use libsql::{Connection, Database, params};

#[derive(Debug, Serialize, Deserialize)]
pub struct QueryResult {
    pub rows: Vec<serde_json::Value>,
    pub rows_affected: u64,
    pub last_insert_id: Option<i64>,
}

#[tauri::command]
pub async fn execute_query(
    app: AppHandle,
    sql: String,
    params: Option<Vec<serde_json::Value>>,
) -> Result<QueryResult, String> {
    let db = get_database(&app).await?;

    let conn = db.connect().map_err(|e| e.to_string())?;

    let params = params.unwrap_or_default();
    let param_values: Vec<libsql::Value> = params
        .into_iter()
        .map(|v| match v {
            serde_json::Value::Null => libsql::Value::Null,
            serde_json::Value::Bool(b) => libsql::Value::Integer(b as i64),
            serde_json::Value::Number(n) => {
                if let Some(i) = n.as_i64() {
                    libsql::Value::Integer(i)
                } else if let Some(f) = n.as_f64() {
                    libsql::Value::Real(f)
                } else {
                    libsql::Value::Null
                }
            }
            serde_json::Value::String(s) => libsql::Value::Text(s),
            _ => libsql::Value::Null,
        })
        .collect();

    let mut rows = conn.query(&sql, param_values).await.map_err(|e| e.to_string())?;
    let mut result_rows = Vec::new();

    while let Some(row) = rows.next().await.map_err(|e| e.to_string())? {
        let mut obj = serde_json::Map::new();
        for (i, col) in row.columns().iter().enumerate() {
            let value = match row.get_value(i).map_err(|e| e.to_string())? {
                libsql::Value::Null => serde_json::Value::Null,
                libsql::Value::Integer(i) => serde_json::Value::Number(i.into()),
                libsql::Value::Real(f) => serde_json::Number::from_f64(f).map(serde_json::Value::Number).unwrap_or(serde_json::Value::Null),
                libsql::Value::Text(s) => serde_json::Value::String(s),
                libsql::Value::Blob(b) => serde_json::Value::String(base64::encode(b)),
            };
            obj.insert(col.name().to_string(), value);
        }
        result_rows.push(serde_json::Value::Object(obj));
    }

    Ok(QueryResult {
        rows: result_rows,
        rows_affected: 0,
        last_insert_id: None,
    })
}

#[tauri::command]
pub async fn execute_batch(
    app: AppHandle,
    statements: Vec<String>,
) -> Result<Vec<QueryResult>, String> {
    let db = get_database(&app).await?;
    let conn = db.connect().map_err(|e| e.to_string())?;

    let mut results = Vec::new();
    for sql in statements {
        let rows_affected = conn.execute(&sql, ()).await.map_err(|e| e.to_string())?;
        results.push(QueryResult {
            rows: Vec::new(),
            rows_affected,
            last_insert_id: None,
        });
    }

    Ok(results)
}

#[tauri::command]
pub async fn backup_database(app: AppHandle, path: String) -> Result<(), String> {
    let db = get_database(&app).await?;
    let backup_path = std::path::PathBuf::from(path);

    // Use libsql backup
    let conn = db.connect().map_err(|e| e.to_string())?;
    conn.backup(&backup_path).await.map_err(|e| e.to_string())?;

    Ok(())
}

async fn get_database(app: &AppHandle) -> Result<Database, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?;

    std::fs::create_dir_all(&app_dir).map_err(|e| e.to_string())?;

    let db_path = app_dir.join("phantom.db");
    let db_url = format!("file:{}", db_path.display());

    let builder = libsql::Builder::new_local(db_url);
    let db = builder.build().await.map_err(|e| e.to_string())?;

    Ok(db)
}