use crate::dto::app::AppMetadata;

pub fn app_metadata(name: &str, version: &str) -> AppMetadata {
    AppMetadata {
        name: name.to_owned(),
        version: version.to_owned(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn creates_owned_metadata_dto() {
        let metadata = app_metadata("Dokinux", "0.1.0");

        assert_eq!(
            metadata,
            AppMetadata {
                name: "Dokinux".to_owned(),
                version: "0.1.0".to_owned(),
            }
        );
    }
}
