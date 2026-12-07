// Database module (libsql/SQLite)

use libsql::{Builder, Connection, Database, params, Value};
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::OnceCell;

static DB: OnceCell<Database> = OnceCell::const_new();

pub async fn init(db: Database) -> Result<(), String> {
    DB.set(db).ok();
    run_migrations().await
}

async fn run_migrations() -> Result<(), String> {
    let db = DB.get().ok_or("Database not initialized")?;
    let conn = db.connect().map_err(|e| e.to_string())?;

    // Run migrations
    let migrations = [
        include_str!("../../migrations/001_initial.sql"),
        include_str!("../../migrations/002_encryption.sql"),
        include_str!("../../migrations/003_p2p.sql"),
        include_str!("../../migrations/004_ai.sql"),
        include_str!("../../migrations/005_game_profiles.sql"),
    ];

    for migration in migrations {
        for statement in migration.split(';') {
            let stmt = statement.trim();
            if !stmt.is_empty() {
                conn.execute(stmt, ()).await.map_err(|e| e.to_string())?;
            }
        }
    }

    Ok(())
}

pub fn get_connection() -> Result<Connection, String> {
    let db = DB.get().ok_or("Database not initialized")?;
    db.connect().map_err(|e| e.to_string())
}

pub async fn execute(sql: &str, params: &[Value]) -> Result<u64, String> {
    let conn = get_connection()?;
    conn.execute(sql, params).await.map_err(|e| e.to_string())
}

pub async fn query(sql: &str, params: &[Value]) -> Result<Vec<HashMap<String, Value>>, String> {
    let conn = get_connection()?;
    let mut rows = conn.query(sql, params).await.map_err(|e| e.to_string())?;

    let mut results = Vec::new();
    while let Some(row) = rows.next().await.map_err(|e| e.to_string())? {
        let mut map = HashMap::new();
        for (i, col) in row.columns().iter().enumerate() {
            map.insert(col.name().to_string(), row.get_value(i).map_err(|e| e.to_string())?);
        }
        results.push(map);
    }

    Ok(results)
}

pub async fn backup(backup_path: &PathBuf) -> Result<(), String> {
    let db = DB.get().ok_or("Database not initialized")?;
    let conn = db.connect().map_err(|e| e.to_string())?;
    conn.backup(backup_path).await.map_err(|e| e.to_string())
}

use std::collections::HashMap;