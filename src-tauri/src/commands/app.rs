use tauri::AppHandle;

use crate::{dto::app::AppMetadata, error::AppError, services::app_metadata::app_metadata};

#[tauri::command]
#[specta::specta]
pub fn get_app_metadata(app: AppHandle) -> Result<AppMetadata, AppError> {
    let package = app.package_info();
    Ok(app_metadata(&package.name, &package.version.to_string()))
}
