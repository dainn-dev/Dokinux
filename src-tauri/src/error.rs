use serde::Serialize;
use specta::Type;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct AppError {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub details: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub remediation: Option<String>,
    pub retryable: bool,
}

impl AppError {
    pub fn new(code: impl Into<String>, message: impl Into<String>, retryable: bool) -> Self {
        Self {
            code: code.into(),
            message: message.into(),
            details: None,
            remediation: None,
            retryable,
        }
    }

    pub fn with_safe_details(mut self, details: impl Into<String>) -> Self {
        self.details = Some(details.into());
        self
    }

    pub fn with_remediation(mut self, remediation: impl Into<String>) -> Self {
        self.remediation = Some(remediation.into());
        self
    }

    pub fn ambiguous_environment() -> Self {
        Self::new(
            "ambiguous_environment",
            "Both Docker host and context are configured; choose an eligible local endpoint explicitly.",
            false,
        )
        .with_remediation("Select a local Unix socket or context in Dokinux before connecting.")
    }

    pub fn unsupported_endpoint() -> Self {
        Self::new(
            "unsupported_endpoint",
            "This endpoint transport is not supported by Dokinux v0.1.",
            false,
        )
        .with_remediation("Choose a local Unix-socket Docker context or endpoint.")
    }

    pub fn stream_protocol_error(details: impl Into<String>) -> Self {
        Self::new(
            "stream_protocol_error",
            "A stream ended because its data did not match the expected protocol.",
            true,
        )
        .with_safe_details(details)
        .with_remediation("Close the view and retry the operation.")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn serializes_stable_camel_case_shape_and_omits_missing_optional_fields() {
        let error = AppError::new("disconnected", "The engine is disconnected.", true);

        assert_eq!(
            serde_json::to_value(error).expect("AppError must serialize"),
            json!({
                "code": "disconnected",
                "message": "The engine is disconnected.",
                "retryable": true
            })
        );
    }

    #[test]
    fn serializes_safe_details_and_remediation() {
        let error = AppError::stream_protocol_error("Received a noncontiguous data sequence.");

        assert_eq!(
            serde_json::to_value(error).expect("AppError must serialize"),
            json!({
                "code": "stream_protocol_error",
                "message": "A stream ended because its data did not match the expected protocol.",
                "details": "Received a noncontiguous data sequence.",
                "remediation": "Close the view and retry the operation.",
                "retryable": true
            })
        );
    }

    #[test]
    fn public_examples_do_not_expose_internal_causes_or_paths() {
        let internal_cause = r#"permission denied at C:\Users\private\daemon.sock"#;
        let examples = [
            AppError::ambiguous_environment(),
            AppError::unsupported_endpoint(),
            AppError::stream_protocol_error("Received an unknown frame kind."),
        ];
        let serialized = serde_json::to_string(&examples).expect("examples must serialize");

        assert!(!serialized.contains(internal_cause));
        assert!(!serialized.contains("C:\\Users"));
        assert!(!serialized.contains("daemon.sock"));
        assert!(serialized.contains("ambiguous_environment"));
        assert!(serialized.contains("unsupported_endpoint"));
        assert!(serialized.contains("stream_protocol_error"));
    }
}
